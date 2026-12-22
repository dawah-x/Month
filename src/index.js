// মাস — Cloudflare Worker: static frontend + D1 API + password gate
// সব রুট একই অরিজিনে সার্ভ হয়, তাই পাসওয়ার্ড গেট সিকিউর থাকে।

// Paths reachable WITHOUT auth (the login page + PWA shell assets).
// NOTE: "/" is intentionally excluded so unauthenticated visitors are
// redirected to the login page instead of receiving the app HTML.
const PUBLIC_PATHS = new Set([
  "/login", "/login.html", "/manifest.json", "/sw.js", "/icon.svg",
  "/favicon.svg", "/icon-192.png", "/icon-512.png", "/icon-maskable-512.png",
  "/apple-touch-icon.png", "/api/login", "/api/me",
]);

function json(data, init = {}) {
  return new Response(JSON.stringify(data), {
    headers: { "Content-Type": "application/json", ...(init.headers || {}) },
    ...init,
  });
}

async function sha256hex(str) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(str));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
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
    return json(results);
  }

  if (request.method === "POST") {
    let body;
    try { body = await request.json(); }
    catch { return json({ error: "অবৈধ JSON" }, { status: 400 }); }
    const { errors, value } = validateTransaction(body);
    if (errors.length) return json({ error: errors.join(", ") }, { status: 400 });

    const info = await db
      .prepare(
        "INSERT INTO transactions (type, amount, section, category, note, txn_date) VALUES (?, ?, ?, ?, ?, ?)"
      )
      .bind(value.type, value.amount, value.section, value.category, value.note, value.txn_date)
      .run();

    return json({ id: info.meta.last_row_id, ...value }, { status: 201 });
  }

  return json({ error: "Method not allowed" }, { status: 405 });
}

async function handleTransactionById(request, env, id) {
  const db = env.DB;
  const nid = Number(id);
  if (isNaN(nid)) return json({ error: "অবৈধ id" }, { status: 400 });

  if (request.method === "DELETE") {
    const info = await db.prepare("DELETE FROM transactions WHERE id = ?").bind(nid).run();
    if (info.meta.changes === 0) return json({ error: "রেকর্ড পাওয়া যায়নি" }, { status: 404 });
    return json({ success: true });
  }

  if (request.method === "PUT" || request.method === "PATCH") {
    let body;
    try { body = await request.json(); }
    catch { return json({ error: "অবৈধ JSON" }, { status: 400 }); }
    const { errors, value } = validateTransaction(body);
    if (errors.length) return json({ error: errors.join(", ") }, { status: 400 });

    const info = await db
      .prepare(
        "UPDATE transactions SET type=?, amount=?, section=?, category=?, note=?, txn_date=? WHERE id=?"
      )
      .bind(value.type, value.amount, value.section, value.category, value.note, value.txn_date, nid)
      .run();
    if (info.meta.changes === 0) return json({ error: "রেকর্ড পাওয়া যায়নি" }, { status: 404 });
    return json({ id: nid, ...value });
  }

  return json({ error: "Method not allowed" }, { status: 405 });
}

async function handleSummary(request, env, url) {
  const db = env.DB;
  const month = url.searchParams.get("month");
  const dateFilter = month ? "WHERE txn_date LIKE ?" : "";
  const mp = month ? [month + "%"] : [];

  const totals = await db
    .prepare(
      `SELECT
         COALESCE(SUM(CASE WHEN type='income'  THEN amount ELSE 0 END), 0) AS income,
         COALESCE(SUM(CASE WHEN type='expense' THEN amount ELSE 0 END), 0) AS expense,
         COUNT(*) AS count
       FROM transactions ${dateFilter}`
    )
    .bind(...mp)
    .first();

  const days = await db
    .prepare(
      `SELECT txn_date,
              COALESCE(SUM(CASE WHEN type='income'  THEN amount ELSE 0 END), 0) AS income,
              COALESCE(SUM(CASE WHEN type='expense' THEN amount ELSE 0 END), 0) AS expense
       FROM transactions ${dateFilter}
       GROUP BY txn_date ORDER BY txn_date DESC`
    )
    .bind(...mp)
    .all();

  const bySection = await db
    .prepare(
      `SELECT COALESCE(section,'অন্যান্য') AS section, SUM(amount) AS total
       FROM transactions WHERE type='expense' ${month ? "AND txn_date LIKE ?" : ""}
       GROUP BY section ORDER BY total DESC`
    )
    .bind(...mp)
    .all();

  const incomeByCat = await db
    .prepare(
      `SELECT COALESCE(category,'অন্যান্য') AS category, SUM(amount) AS total
       FROM transactions WHERE type='income' ${month ? "AND txn_date LIKE ?" : ""}
       GROUP BY category ORDER BY total DESC`
    )
    .bind(...mp)
    .all();

  const income = Number(totals.income || 0);
  const expense = Number(totals.expense || 0);

  return json({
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

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const path = url.pathname;
    const method = request.method;
    const isApi = path.startsWith("/api/");

    // ---- login ----
    if (path === "/api/login" && method === "POST") {
      const gateEnabled = !!env.SITE_PASSWORD;
      let password = "";
      try { ({ password } = await request.json()); } catch {}
      const expected = env.SITE_PASSWORD || "family";
      const ok = !gateEnabled || (await sha256hex(password)) === (await sha256hex(expected));
      if (ok) {
        const token = await sha256hex(expected + "::month::salt");
        return new Response(JSON.stringify({ ok: true }), {
          headers: {
            "Content-Type": "application/json",
            "Set-Cookie": `month_auth=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=2592000`,
          },
        });
      }
      return json({ error: "ভুল পাসওয়ার্ড" }, { status: 401 });
    }

    // ---- auth gate ----
    const expected = env.SITE_PASSWORD || "family";
    const token = await sha256hex(expected + "::month::salt");
    const cookie = request.headers.get("Cookie") || "";
    const authed = !env.SITE_PASSWORD || cookie.includes(`month_auth=${token}`);

    if (!authed) {
      if (path === "/api/me") return json({ authed: false });
      if (isApi) return json({ error: "unauthorized" }, { status: 401 });
      if (PUBLIC_PATHS.has(path)) {
        return env.ASSETS.fetch(request);
      }
      // Serve the login page directly at its clean URL ("/login") to avoid
      // the assets layer's .html -> clean-URL redirect loop.
      return env.ASSETS.fetch(new Request(new URL("/login", url.origin)));
    }

    // ---- authed routes ----
    if (path === "/api/me") return json({ authed: true });
    if (path === "/api/logout") {
      return new Response(JSON.stringify({ ok: true }), {
        headers: {
          "Content-Type": "application/json",
          "Set-Cookie": "month_auth=; Path=/; Max-Age=0",
        },
      });
    }
    if (path === "/api/transactions" || path === "/api/transactions/")
      return handleTransactions(request, env, url);
    const m = path.match(/^\/api\/transactions\/(\d+)\/?$/);
    if (m) return handleTransactionById(request, env, m[1]);
    if (path === "/api/summary" || path === "/api/summary/")
      return handleSummary(request, env, url);
    if (path === "/api/trend" || path === "/api/trend/")
      return handleTrend(request, env, url);
    if (isApi) return json({ error: "Not found" }, { status: 404 });

    return env.ASSETS.fetch(request);
  },
};
