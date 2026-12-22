// মাস — Cloudflare Worker API (API-only)
// ফ্রন্টএন্ড GitHub Pages-এ হোস্ট হয় (https://dawah-x.github.io/Month/);
// এই Worker শুধু /api/* হ্যান্ডল করে — CORS (GitHub Pages origin-এর জন্য)
// + Bearer টোকেন অথ (পাসওয়ার্ড থেকে তৈরি) + D1 ডেটাবেস।

const ALLOWED_ORIGINS = new Set([
  "https://dawah-x.github.io",
  "http://localhost:8787",
  "http://127.0.0.1:8787",
  "http://localhost:8080",
  "http://127.0.0.1:8080",
]);

async function sha256hex(str) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(String(str)));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

function expectedPassword(env) {
  return env.SITE_PASSWORD || "family";
}

async function expectedToken(env) {
  return sha256hex(expectedPassword(env) + "::month::salt");
}

function ctEqual(a, b) {
  if (a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}

async function isAuthed(request, env) {
  const h = request.headers.get("Authorization") || "";
  const token = h.startsWith("Bearer ") ? h.slice(7).trim() : "";
  if (!token) return false;
  return ctEqual(token, await expectedToken(env));
}

function corsHeaders(request) {
  const origin = request.headers.get("Origin") || "";
  if (!ALLOWED_ORIGINS.has(origin)) return {};
  return {
    "Access-Control-Allow-Origin": origin,
    "Vary": "Origin",
  };
}

function json(request, data, init = {}) {
  return new Response(JSON.stringify(data), {
    headers: { "Content-Type": "application/json", ...corsHeaders(request), ...(init.headers || {}) },
    ...init,
  });
}

function validateTransaction(body) {
  const errors = [];
  const type = body?.type;
  const amount = Number(body?.amount);
  const txn_date = body?.txn_date;

  if (type !== "income" && type !== "expense") errors.push("type অবৈধ");
  if (
    body?.amount === undefined ||
    body?.amount === null ||
    isNaN(amount) ||
    amount <= 0
  )
    errors.push("amount অবৈধ");
  if (!txn_date || !/^\d{4}-\d{2}-\d{2}$/.test(txn_date)) errors.push("txn_date অবৈধ");

  return {
    errors,
    value: {
      type,
      amount,
      section: (body?.section || "").trim() || null,
      category: (body?.category || "").trim() || null,
      note: (body?.note || "").trim() || null,
      txn_date,
    },
  };
}

async function handleTransactions(request, env, url) {
  const db = env.DB;

  if (request.method === "GET") {
    const from = url.searchParams.get("from");
    const to = url.searchParams.get("to");
    const type = url.searchParams.get("type");
    const section = url.searchParams.get("section");

    let sql = "SELECT * FROM transactions WHERE 1=1";
    const params = [];
    if (from) { sql += " AND txn_date >= ?"; params.push(from); }
    if (to) { sql += " AND txn_date <= ?"; params.push(to); }
    if (type) { sql += " AND type = ?"; params.push(type); }
    if (section) { sql += " AND section = ?"; params.push(section); }
    sql += " ORDER BY txn_date DESC, id DESC";

    const { results } = await db.prepare(sql).bind(...params).all();
    return json(request, results);
  }

  if (request.method === "POST") {
    let body;
    try { body = await request.json(); }
    catch { return json(request, { error: "অবৈধ JSON" }, { status: 400 }); }
    const { errors, value } = validateTransaction(body);
    if (errors.length) return json(request, { error: errors.join(", ") }, { status: 400 });

    const info = await db
      .prepare(
        "INSERT INTO transactions (type, amount, section, category, note, txn_date) VALUES (?, ?, ?, ?, ?, ?)"
      )
      .bind(value.type, value.amount, value.section, value.category, value.note, value.txn_date)
      .run();

    return json(request, { id: info.meta.last_row_id, ...value }, { status: 201 });
  }

  return json(request, { error: "Method not allowed" }, { status: 405 });
}

async function handleTransactionById(request, env, id) {
  const db = env.DB;
  const nid = Number(id);
  if (isNaN(nid)) return json(request, { error: "অবৈধ id" }, { status: 400 });

  if (request.method === "DELETE") {
    const info = await db.prepare("DELETE FROM transactions WHERE id = ?").bind(nid).run();
    if (info.meta.changes === 0) return json(request, { error: "রেকর্ড পাওয়া যায়নি" }, { status: 404 });
    return json(request, { success: true });
  }

  if (request.method === "PUT" || request.method === "PATCH") {
    let body;
    try { body = await request.json(); }
    catch { return json(request, { error: "অবৈধ JSON" }, { status: 400 }); }
    const { errors, value } = validateTransaction(body);
    if (errors.length) return json(request, { error: errors.join(", ") }, { status: 400 });

    const info = await db
      .prepare(
        "UPDATE transactions SET type=?, amount=?, section=?, category=?, note=?, txn_date=? WHERE id=?"
      )
      .bind(value.type, value.amount, value.section, value.category, value.note, value.txn_date, nid)
      .run();
    if (info.meta.changes === 0) return json(request, { error: "রেকর্ড পাওয়া যায়নি" }, { status: 404 });
    return json(request, { id: nid, ...value });
  }

  return json(request, { error: "Method not allowed" }, { status: 405 });
}

async function handleSummary(request, env, url) {
  const db = env.DB;
  // Date-range filtering: from/to (YYYY-MM-DD) take precedence;
  // month=YYYY-MM is kept for backward compatibility.
  let from = url.searchParams.get("from") || "";
  let to = url.searchParams.get("to") || "";
  const month = url.searchParams.get("month");
  if (month && !from && !to) { from = month + "-01"; to = month + "-31"; }

  const conds = [];
  const params = [];
  if (from) { conds.push("txn_date >= ?"); params.push(from); }
  if (to) { conds.push("txn_date <= ?"); params.push(to); }
  const where = conds.length ? "WHERE " + conds.join(" AND ") : "";
  const andWhere = conds.length ? " AND " + conds.join(" AND ") : "";

  const totals = await db
    .prepare(
      `SELECT
         COALESCE(SUM(CASE WHEN type='income'  THEN amount ELSE 0 END), 0) AS income,
         COALESCE(SUM(CASE WHEN type='expense' THEN amount ELSE 0 END), 0) AS expense,
         COUNT(*) AS count
       FROM transactions ${where}`
    )
    .bind(...params)
    .first();

  const days = await db
    .prepare(
      `SELECT txn_date,
              COALESCE(SUM(CASE WHEN type='income'  THEN amount ELSE 0 END), 0) AS income,
              COALESCE(SUM(CASE WHEN type='expense' THEN amount ELSE 0 END), 0) AS expense
       FROM transactions ${where}
       GROUP BY txn_date ORDER BY txn_date DESC`
    )
    .bind(...params)
    .all();

  const bySection = await db
    .prepare(
      `SELECT COALESCE(section,'অন্যান্য') AS section, SUM(amount) AS total
       FROM transactions WHERE type='expense'${andWhere}
       GROUP BY section ORDER BY total DESC`
    )
    .bind(...params)
    .all();

  const incomeByCat = await db
    .prepare(
      `SELECT COALESCE(category,'অন্যান্য') AS category, SUM(amount) AS total
       FROM transactions WHERE type='income'${andWhere}
       GROUP BY category ORDER BY total DESC`
    )
    .bind(...params)
    .all();

  const income = Number(totals.income || 0);
  const expense = Number(totals.expense || 0);

  return json(request, {
    income,
    expense,
    balance: income - expense,
    savingsRate: income > 0 ? Math.round(((income - expense) / income) * 100) : 0,
    count: Number(totals.count || 0),
    byDay: (days.results || []).map((d) => ({
      txn_date: d.txn_date,
      income: Number(d.income || 0),
      expense: Number(d.expense || 0),
    })),
    bySection: (bySection.results || []).map((d) => ({
      section: d.section,
      total: Number(d.total || 0),
    })),
    incomeByCategory: (incomeByCat.results || []).map((d) => ({
      category: d.category,
      total: Number(d.total || 0),
    })),
  });
}

async function handleTrend(request, env, url) {
  const db = env.DB;
  const months = Math.min(Number(url.searchParams.get("months")) || 6, 12);
  const rows = await db
    .prepare(
      `SELECT substr(txn_date,1,7) AS month,
              COALESCE(SUM(CASE WHEN type='income'  THEN amount ELSE 0 END), 0) AS income,
              COALESCE(SUM(CASE WHEN type='expense' THEN amount ELSE 0 END), 0) AS expense
       FROM transactions GROUP BY month ORDER BY month DESC LIMIT ?`
    )
    .bind(months)
    .all();
  return json(
    request,
    (rows.results || [])
      .reverse()
      .map((r) => ({
        month: r.month,
        income: Number(r.income || 0),
        expense: Number(r.expense || 0),
        balance: Number(r.income || 0) - Number(r.expense || 0),
      }))
  );
}

async function handleSettings(request, env) {
  const db = env.DB;
  // Lazy-create so no manual migration is required in production.
  await db
    .prepare("CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT NOT NULL)")
    .run();

  if (request.method === "GET") {
    const { results } = await db.prepare("SELECT key, value FROM settings").all();
    const out = {};
    (results || []).forEach((r) => { out[r.key] = r.value; });
    return json(request, out);
  }

  if (request.method === "PUT" || request.method === "POST") {
    let body;
    try { body = await request.json(); }
    catch { return json(request, { error: "অবৈধ JSON" }, { status: 400 }); }
    const entries = Object.entries(body || {});
    if (entries.length) {
      const stmt = db.prepare(
        "INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value"
      );
      await db.batch(entries.map(([k, v]) => stmt.bind(k, String(v))));
    }
    return json(request, { ok: true });
  }

  return json(request, { error: "Method not allowed" }, { status: 405 });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const path = url.pathname;
    const method = request.method;
    const isApi = path.startsWith("/api/");

    // ---- CORS preflight ----
    if (method === "OPTIONS") {
      const headers = { ...corsHeaders(request) };
      if (headers["Access-Control-Allow-Origin"]) {
        headers["Access-Control-Allow-Methods"] = "GET, POST, PUT, DELETE, OPTIONS";
        headers["Access-Control-Allow-Headers"] = "Content-Type, Authorization";
        headers["Access-Control-Max-Age"] = "86400";
      }
      return new Response(null, { status: 204, headers });
    }

    // ---- login (public) ----
    if (path === "/api/login" && method === "POST") {
      let password = "";
      try { ({ password } = await request.json()); } catch {}
      const ok = (await sha256hex(password ?? "")) === (await sha256hex(expectedPassword(env)));
      if (ok) {
        return json(request, { ok: true, token: await expectedToken(env) });
      }
      return json(request, { error: "ভুল পাসওয়ার্ড" }, { status: 401 });
    }

    // ---- session check (public, always 200) ----
    if (path === "/api/me") {
      return json(request, { authed: await isAuthed(request, env) });
    }
    if (path === "/api/logout" && method === "POST") {
      return json(request, { ok: true });
    }

    // ---- auth gate for all other API routes ----
    if (isApi) {
      if (!(await isAuthed(request, env))) {
        return json(request, { error: "unauthorized" }, { status: 401 });
      }
      if (path === "/api/transactions" || path === "/api/transactions/")
        return handleTransactions(request, env, url);
      const m = path.match(/^\/api\/transactions\/(\d+)\/?$/);
      if (m) return handleTransactionById(request, env, m[1]);
      if (path === "/api/summary" || path === "/api/summary/")
        return handleSummary(request, env, url);
      if (path === "/api/trend" || path === "/api/trend/")
        return handleTrend(request, env, url);
      if (path === "/api/settings" || path === "/api/settings/")
        return handleSettings(request, env);
      return json(request, { error: "Not found" }, { status: 404 });
    }

    // ---- non-API: API-only worker info ----
    if (path === "/" || path === "") {
      return json(request, {
        ok: true,
        service: "month-api",
        frontend: "https://dawah-x.github.io/Month/",
      });
    }
    return json(request, { error: "Not found" }, { status: 404 });
  },
};
