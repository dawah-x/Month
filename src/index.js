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
    amount <= 0 ||
    amount > 1e12
  )
    errors.push("amount অবৈধ");
  if (!isValidDateStr(txn_date)) errors.push("txn_date অবৈধ");

  return {
    errors,
    value: {
      type,
      amount,
      section: (body?.section || "").trim() || null,
      category: (body?.category || "").trim() || null,
      note: (body?.note || "").trim() || null,
      person: (body?.person || "").trim().slice(0, 30) || null,
      txn_date,
    },
  };
}

async function ensureV26Columns(db) {
  // v26: Trash (deleted_at) + loans due_date — lazy-add, prod-এ manual migration লাগবে না
  try {
    const t = await db.prepare("PRAGMA table_info(transactions)").all();
    if (!(t.results || []).some((c) => c.name === "deleted_at")) {
      await db.prepare("ALTER TABLE transactions ADD COLUMN deleted_at TEXT").run();
    }
    if (!(t.results || []).some((c) => c.name === "person")) {
      await db.prepare("ALTER TABLE transactions ADD COLUMN person TEXT").run();
    }
  } catch {}
  try {
    const l = await db.prepare("PRAGMA table_info(loans)").all();
    if ((l.results || []).length && !(l.results || []).some((c) => c.name === "due_date")) {
      await db.prepare("ALTER TABLE loans ADD COLUMN due_date TEXT").run();
    }
  } catch {}
}

async function handleTransactions(request, env, url) {
  const db = env.DB;

  if (request.method === "GET") {
    const from = url.searchParams.get("from");
    const to = url.searchParams.get("to");
    const type = url.searchParams.get("type");
    const section = url.searchParams.get("section");
    const note = url.searchParams.get("note");

    let sql = "SELECT * FROM transactions WHERE deleted_at IS NULL";
    const params = [];
    if (from) { sql += " AND txn_date >= ?"; params.push(from); }
    if (to) { sql += " AND txn_date <= ?"; params.push(to); }
    if (type) { sql += " AND type = ?"; params.push(type); }
    if (section === "অন্যান্য") { sql += " AND (section = 'অন্যান্য' OR section IS NULL OR section = '')"; }
    else if (section) { sql += " AND section = ?"; params.push(section); }
    if (note) { sql += " AND note = ?"; params.push(note); }
    const person = url.searchParams.get("person");
    if (person) { sql += " AND person = ?"; params.push(person); }
    sql += " ORDER BY txn_date DESC, id DESC";
    const limit = Math.min(Number(url.searchParams.get("limit")) || 0, 200);
    if (limit > 0) sql += " LIMIT " + limit;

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
        "INSERT INTO transactions (type, amount, section, category, note, person, txn_date) VALUES (?, ?, ?, ?, ?, ?, ?)"
      )
      .bind(value.type, value.amount, value.section, value.category, value.note, value.person, value.txn_date)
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
    await ensureDiaryTables(db);
    const info = await db.prepare("UPDATE transactions SET deleted_at = datetime('now') WHERE id = ? AND deleted_at IS NULL").bind(nid).run();
    if (info.meta.changes === 0) return json(request, { error: "রেকর্ড পাওয়া যায়নি" }, { status: 404 });
    // ডায়েরির লিংক পরিষ্কার রাখুন: বাজারের লিংক মুছে দিন, বিক্রয়ের txn_id আলগা করুন
    await db.batch([
      db.prepare("DELETE FROM bazar_links WHERE txn_id = ?").bind(nid),
      db.prepare("UPDATE home_sales SET txn_id = NULL WHERE txn_id = ?").bind(nid),
    ]);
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
        "UPDATE transactions SET type=?, amount=?, section=?, category=?, note=?, person=?, txn_date=? WHERE id=? AND deleted_at IS NULL"
      )
      .bind(value.type, value.amount, value.section, value.category, value.note, value.person, value.txn_date, nid)
      .run();
    if (info.meta.changes === 0) return json(request, { error: "রেকর্ড পাওয়া যায়নি" }, { status: 404 });
    return json(request, { id: nid, ...value });
  }

  return json(request, { error: "Method not allowed" }, { status: 405 });
}

async function handleTrash(request, env, id, action) {
  const db = env.DB;
  // ৩০ দিনের পুরনো মুছে ফেলা এন্ট্রি স্থায়ীভাবে সরিয়ে ফেলা
  try { await db.prepare("DELETE FROM transactions WHERE deleted_at IS NOT NULL AND deleted_at < datetime('now', '-30 days')").run(); } catch {}
  const nid = Number(id);
  if (action === "restore") {
    if (request.method !== "POST") return json(request, { error: "Method not allowed" }, { status: 405 });
    const info = await db.prepare("UPDATE transactions SET deleted_at = NULL WHERE id = ? AND deleted_at IS NOT NULL").bind(nid).run();
    if (info.meta.changes === 0) return json(request, { error: "রেকর্ড পাওয়া যায়নি" }, { status: 404 });
    return json(request, { success: true });
  }
  if (action === "delete") {
    if (request.method !== "DELETE") return json(request, { error: "Method not allowed" }, { status: 405 });
    const row = await db.prepare("SELECT id FROM transactions WHERE id = ? AND deleted_at IS NOT NULL").bind(nid).first();
    if (!row) return json(request, { error: "রেকর্ড পাওয়া যায়নি" }, { status: 404 });
    await db.batch([
      db.prepare("DELETE FROM transactions WHERE id = ?").bind(nid),
      db.prepare("DELETE FROM bazar_links WHERE txn_id = ?").bind(nid),
      db.prepare("UPDATE home_sales SET txn_id = NULL WHERE txn_id = ?").bind(nid),
      db.prepare("UPDATE loans SET txn_id = NULL WHERE txn_id = ?").bind(nid),
    ]);
    return json(request, { success: true });
  }
  if (request.method !== "GET") return json(request, { error: "Method not allowed" }, { status: 405 });
  const { results } = await db.prepare("SELECT * FROM transactions WHERE deleted_at IS NOT NULL ORDER BY deleted_at DESC LIMIT 100").all();
  return json(request, results || []);
}

async function handleSummary(request, env, url) {
  const db = env.DB;
  // Date-range filtering: from/to (YYYY-MM-DD) take precedence;
  // month=YYYY-MM is kept for backward compatibility.
  let from = url.searchParams.get("from") || "";
  let to = url.searchParams.get("to") || "";
  const month = url.searchParams.get("month");
  if (month && !from && !to) { from = month + "-01"; to = month + "-31"; }

  const conds = ["deleted_at IS NULL"];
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
       GROUP BY COALESCE(section,'অন্যান্য') ORDER BY total DESC`
    )
    .bind(...params)
    .all();

  const incomeByCat = await db
    .prepare(
      `SELECT COALESCE(category,'অন্যান্য') AS category, SUM(amount) AS total
       FROM transactions WHERE type='income'${andWhere}
       GROUP BY COALESCE(category,'অন্যান্য') ORDER BY total DESC`
    )
    .bind(...params)
    .all();

  const expenseByCat = await db
    .prepare(
      `SELECT COALESCE(category,'অন্যান্য') AS category, COALESCE(section,'অন্যান্য') AS section, SUM(amount) AS total
       FROM transactions WHERE type='expense'${andWhere}
       GROUP BY COALESCE(category,'অন্যান্য'), COALESCE(section,'অন্যান্য') ORDER BY total DESC LIMIT 8`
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
    expenseByCategory: (expenseByCat.results || []).map((d) => ({
      category: d.category,
      section: d.section,
      total: Number(d.total || 0),
    })),
  });
}

async function handleTrend(request, env, url) {
  const db = env.DB;
  const months = Math.max(1, Math.min(Number(url.searchParams.get("months")) || 6, 12));
  const rows = await db
    .prepare(
      `SELECT substr(txn_date,1,7) AS month,
              COALESCE(SUM(CASE WHEN type='income'  THEN amount ELSE 0 END), 0) AS income,
              COALESCE(SUM(CASE WHEN type='expense' THEN amount ELSE 0 END), 0) AS expense
       FROM transactions WHERE deleted_at IS NULL GROUP BY month ORDER BY month DESC LIMIT ?`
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

async function ensureDiaryTables(db) {
  // Lazy-create so no manual migration is required in production.
  await db.batch([
    db.prepare("CREATE TABLE IF NOT EXISTS meals (date TEXT PRIMARY KEY, breakfast TEXT, lunch TEXT, dinner TEXT, updated_at TEXT DEFAULT CURRENT_TIMESTAMP)"),
    db.prepare("CREATE TABLE IF NOT EXISTS extra_cooking (id INTEGER PRIMARY KEY AUTOINCREMENT, date TEXT NOT NULL, title TEXT NOT NULL, note TEXT, created_at TEXT DEFAULT CURRENT_TIMESTAMP)"),
    db.prepare("CREATE TABLE IF NOT EXISTS bazar_items (id INTEGER PRIMARY KEY AUTOINCREMENT, date TEXT NOT NULL, item TEXT NOT NULL, qty TEXT, price REAL NOT NULL, created_at TEXT DEFAULT CURRENT_TIMESTAMP)"),
    db.prepare("CREATE TABLE IF NOT EXISTS bazar_links (date TEXT PRIMARY KEY, txn_id INTEGER)"),
    db.prepare("CREATE TABLE IF NOT EXISTS home_sales (id INTEGER PRIMARY KEY AUTOINCREMENT, date TEXT NOT NULL, item TEXT NOT NULL, buyer TEXT, amount REAL NOT NULL, note TEXT, txn_id INTEGER, created_at TEXT DEFAULT CURRENT_TIMESTAMP)"),
    db.prepare("CREATE TABLE IF NOT EXISTS shopping_items (id INTEGER PRIMARY KEY AUTOINCREMENT, date TEXT NOT NULL, item TEXT NOT NULL, qty TEXT, price REAL NOT NULL DEFAULT 0, done INTEGER NOT NULL DEFAULT 0, transferred INTEGER NOT NULL DEFAULT 0, created_at TEXT DEFAULT CURRENT_TIMESTAMP)"),
  ]);
}

async function ensureLoansTables(db) {
  // Lazy-create so no manual migration is required in production.
  await db.batch([
    db.prepare("CREATE TABLE IF NOT EXISTS loans (id INTEGER PRIMARY KEY AUTOINCREMENT, person TEXT NOT NULL, direction TEXT NOT NULL, amount REAL NOT NULL, loan_date TEXT NOT NULL, note TEXT DEFAULT '', txn_id INTEGER, due_date TEXT, created_at TEXT DEFAULT CURRENT_TIMESTAMP)"),
    db.prepare("CREATE TABLE IF NOT EXISTS loan_payments (id INTEGER PRIMARY KEY AUTOINCREMENT, loan_id INTEGER NOT NULL, amount REAL NOT NULL, pay_date TEXT NOT NULL, note TEXT DEFAULT '', txn_id INTEGER, created_at TEXT DEFAULT CURRENT_TIMESTAMP)"),
  ]);
}

function isValidDateStr(s) {
  if (typeof s !== "string") return false;
  const m = s.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return false;
  const y = Number(m[1]), mo = Number(m[2]), d = Number(m[3]);
  if (mo < 1 || mo > 12 || d < 1 || d > 31) return false;
  const dt = new Date(Date.UTC(y, mo - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === mo - 1 && dt.getUTCDate() === d;
}

async function syncBazarLink(db, date) {
  const link = await db.prepare("SELECT txn_id FROM bazar_links WHERE date = ?").bind(date).first();
  if (!link) return;
  const t = await db.prepare("SELECT COALESCE(SUM(price), 0) AS total FROM bazar_items WHERE date = ?").bind(date).first();
  const total = Number(t.total || 0);
  if (total > 0) {
    await db.prepare("UPDATE transactions SET amount = ? WHERE id = ?").bind(total, link.txn_id).run();
  } else {
    await db.prepare("DELETE FROM transactions WHERE id = ?").bind(link.txn_id).run();
    await db.prepare("DELETE FROM bazar_links WHERE date = ?").bind(date).run();
  }
}

async function handleMeals(request, env, url) {
  const db = env.DB;
  await ensureDiaryTables(db);

  if (request.method === "GET") {
    const date = url.searchParams.get("date");
    if (date) {
      const row = await db.prepare("SELECT * FROM meals WHERE date = ?").bind(date).first();
      const extras = await db.prepare("SELECT * FROM extra_cooking WHERE date = ? ORDER BY id ASC").bind(date).all();
      return json(request, {
        date,
        breakfast: row?.breakfast || "",
        lunch: row?.lunch || "",
        dinner: row?.dinner || "",
        extras: extras.results || [],
      });
    }
    const from = url.searchParams.get("from") || "";
    const to = url.searchParams.get("to") || "";
    let sql = "SELECT meals.*, (SELECT COUNT(*) FROM extra_cooking e WHERE e.date = meals.date) AS extras_count FROM meals WHERE 1=1";
    const params = [];
    if (from) { sql += " AND date >= ?"; params.push(from); }
    if (to) { sql += " AND date <= ?"; params.push(to); }
    sql += " ORDER BY date DESC LIMIT 400";
    const { results } = await db.prepare(sql).bind(...params).all();
    return json(request, results);
  }

  if (request.method === "PUT" || request.method === "POST") {
    let body;
    try { body = await request.json(); }
    catch { return json(request, { error: "অবৈধ JSON" }, { status: 400 }); }
    const date = body?.date;
    if (!isValidDateStr(date)) return json(request, { error: "তারিখ অবৈধ" }, { status: 400 });
    const breakfast = (body?.breakfast || "").trim() || null;
    const lunch = (body?.lunch || "").trim() || null;
    const dinner = (body?.dinner || "").trim() || null;
    await db.prepare(
      `INSERT INTO meals (date, breakfast, lunch, dinner, updated_at)
       VALUES (?, ?, ?, ?, CURRENT_TIMESTAMP)
       ON CONFLICT(date) DO UPDATE SET breakfast = excluded.breakfast, lunch = excluded.lunch, dinner = excluded.dinner, updated_at = CURRENT_TIMESTAMP`
    ).bind(date, breakfast, lunch, dinner).run();
    return json(request, { ok: true, date });
  }

  return json(request, { error: "Method not allowed" }, { status: 405 });
}

async function handleExtras(request, env) {
  const db = env.DB;
  await ensureDiaryTables(db);
  if (request.method !== "POST") return json(request, { error: "Method not allowed" }, { status: 405 });
  let body;
  try { body = await request.json(); }
  catch { return json(request, { error: "অবৈধ JSON" }, { status: 400 }); }
  const date = body?.date;
  const title = (body?.title || "").trim();
  if (!isValidDateStr(date)) return json(request, { error: "তারিখ অবৈধ" }, { status: 400 });
  if (!title) return json(request, { error: "রান্নার নাম লিখুন" }, { status: 400 });
  const note = (body?.note || "").trim() || null;
  const info = await db.prepare("INSERT INTO extra_cooking (date, title, note) VALUES (?, ?, ?)").bind(date, title, note).run();
  return json(request, { id: info.meta.last_row_id, date, title, note }, { status: 201 });
}

async function handleBazar(request, env, url) {
  const db = env.DB;
  await ensureDiaryTables(db);

  if (request.method === "GET") {
    const date = url.searchParams.get("date");
    const from = url.searchParams.get("from") || "";
    const to = url.searchParams.get("to") || "";
    if (date) {
      const { results } = await db.prepare("SELECT * FROM bazar_items WHERE date = ? ORDER BY id ASC").bind(date).all();
      const total = (results || []).reduce((s, i) => s + Number(i.price || 0), 0);
      const link = await db.prepare("SELECT txn_id FROM bazar_links WHERE date = ?").bind(date).first();
      return json(request, { date, items: results || [], total, linked_txn_id: link?.txn_id || null });
    }
    let sql = "SELECT * FROM bazar_items WHERE 1=1";
    const params = [];
    if (from) { sql += " AND date >= ?"; params.push(from); }
    if (to) { sql += " AND date <= ?"; params.push(to); }
    sql += " ORDER BY date DESC, id ASC";
    const { results } = await db.prepare(sql).bind(...params).all();
    return json(request, results);
  }

  if (request.method === "POST") {
    let body;
    try { body = await request.json(); }
    catch { return json(request, { error: "অবৈধ JSON" }, { status: 400 }); }
    const date = body?.date;
    const item = (body?.item || "").trim();
    const price = Number(body?.price);
    if (!isValidDateStr(date)) return json(request, { error: "তারিখ অবৈধ" }, { status: 400 });
    if (!item) return json(request, { error: "আইটেমের নাম লিখুন" }, { status: 400 });
    if (isNaN(price) || price <= 0) return json(request, { error: "দাম অবৈধ" }, { status: 400 });
    const qty = (body?.qty || "").trim() || null;
    const info = await db.prepare("INSERT INTO bazar_items (date, item, qty, price) VALUES (?, ?, ?, ?)").bind(date, item, qty, price).run();
    await syncBazarLink(db, date);
    return json(request, { id: info.meta.last_row_id, date, item, qty, price }, { status: 201 });
  }

  return json(request, { error: "Method not allowed" }, { status: 405 });
}

async function handleBazarLink(request, env) {
  const db = env.DB;
  await ensureDiaryTables(db);
  if (request.method !== "POST") return json(request, { error: "Method not allowed" }, { status: 405 });
  let body;
  try { body = await request.json(); }
  catch { return json(request, { error: "অবৈধ JSON" }, { status: 400 }); }
  const date = body?.date;
  if (!isValidDateStr(date)) return json(request, { error: "তারিখ অবৈধ" }, { status: 400 });
  const existing = await db.prepare("SELECT txn_id FROM bazar_links WHERE date = ?").bind(date).first();
  if (existing) return json(request, { error: "এই দিনের বাজার আগেই খরচের হিসাবে যোগ করা হয়েছে" }, { status: 400 });
  const t = await db.prepare("SELECT COALESCE(SUM(price), 0) AS total FROM bazar_items WHERE date = ?").bind(date).first();
  const total = Number(t.total || 0);
  if (total <= 0) return json(request, { error: "আগে বাজারের আইটেম যোগ করুন" }, { status: 400 });
  const info = await db.prepare(
    "INSERT INTO transactions (type, amount, section, category, note, txn_date) VALUES (?, ?, ?, ?, ?, ?)"
  ).bind("expense", total, "খাদ্য", "বাজার/কাঁচামাল", `বাজার (${date})`, date).run();
  const txnId = info.meta.last_row_id;
  await db.prepare("INSERT INTO bazar_links (date, txn_id) VALUES (?, ?)").bind(date, txnId).run();
  return json(request, { ok: true, txn_id: txnId, amount: total });
}

async function handleSales(request, env, url) {
  const db = env.DB;
  await ensureDiaryTables(db);

  if (request.method === "GET") {
    const from = url.searchParams.get("from") || "";
    const to = url.searchParams.get("to") || "";
    let sql = "SELECT * FROM home_sales WHERE 1=1";
    const params = [];
    if (from) { sql += " AND date >= ?"; params.push(from); }
    if (to) { sql += " AND date <= ?"; params.push(to); }
    sql += " ORDER BY date DESC, id DESC";
    const { results } = await db.prepare(sql).bind(...params).all();
    return json(request, results);
  }

  if (request.method === "POST") {
    let body;
    try { body = await request.json(); }
    catch { return json(request, { error: "অবৈধ JSON" }, { status: 400 }); }
    const date = body?.date;
    const item = (body?.item || "").trim();
    const amount = Number(body?.amount);
    if (!isValidDateStr(date)) return json(request, { error: "তারিখ অবৈধ" }, { status: 400 });
    if (!item) return json(request, { error: "বিক্রির জিনিসের নাম লিখুন" }, { status: 400 });
    if (isNaN(amount) || amount <= 0) return json(request, { error: "টাকার পরিমাণ অবৈধ" }, { status: 400 });
    const buyer = (body?.buyer || "").trim() || null;
    const note = (body?.note || "").trim() || null;
    const info = await db.prepare("INSERT INTO home_sales (date, item, buyer, amount, note) VALUES (?, ?, ?, ?, ?)").bind(date, item, buyer, amount, note).run();
    const saleId = info.meta.last_row_id;
    const txnNote = buyer ? `${item} — ${buyer}` : item;
    const tinfo = await db.prepare(
      "INSERT INTO transactions (type, amount, section, category, note, txn_date) VALUES (?, ?, ?, ?, ?, ?)"
    ).bind("income", amount, "আয়ের উৎস", "ঘরোয়া বিক্রয়", txnNote, date).run();
    const txnId = tinfo.meta.last_row_id;
    await db.prepare("UPDATE home_sales SET txn_id = ? WHERE id = ?").bind(txnId, saleId).run();
    return json(request, { id: saleId, txn_id: txnId, date, item, buyer, amount }, { status: 201 });
  }

  return json(request, { error: "Method not allowed" }, { status: 405 });
}

async function handleDiaryDelete(request, env, kind, id) {
  const db = env.DB;
  await ensureDiaryTables(db);
  if (request.method !== "DELETE") return json(request, { error: "Method not allowed" }, { status: 405 });
  const nid = Number(id);

  if (kind === "extras") {
    const info = await db.prepare("DELETE FROM extra_cooking WHERE id = ?").bind(nid).run();
    if (info.meta.changes === 0) return json(request, { error: "রেকর্ড পাওয়া যায়নি" }, { status: 404 });
    return json(request, { success: true });
  }
  if (kind === "bazar") {
    const row = await db.prepare("SELECT date FROM bazar_items WHERE id = ?").bind(nid).first();
    if (!row) return json(request, { error: "রেকর্ড পাওয়া যায়নি" }, { status: 404 });
    await db.prepare("DELETE FROM bazar_items WHERE id = ?").bind(nid).run();
    await syncBazarLink(db, row.date);
    return json(request, { success: true });
  }
  if (kind === "sales") {
    const row = await db.prepare("SELECT txn_id FROM home_sales WHERE id = ?").bind(nid).first();
    if (!row) return json(request, { error: "রেকর্ড পাওয়া যায়নি" }, { status: 404 });
    if (row.txn_id) await db.prepare("DELETE FROM transactions WHERE id = ?").bind(row.txn_id).run();
    await db.prepare("DELETE FROM home_sales WHERE id = ?").bind(nid).run();
    return json(request, { success: true });
  }
  return json(request, { error: "Not found" }, { status: 404 });
}

async function ensureSettingsTable(db) {
  await db
    .prepare("CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT NOT NULL)")
    .run();
}

async function handleBackup(request, env) {
  const db = env.DB;
  await ensureDiaryTables(db);
  await ensureLoansTables(db);
  await ensureSettingsTable(db);
  if (request.method !== "GET") return json(request, { error: "Method not allowed" }, { status: 405 });
  const q = async (sql) => (await db.prepare(sql).all()).results || [];
  const [transactions, meals, extraCooking, bazarItems, bazarLinks, homeSales, shoppingItems, loans, loanPayments, settingsRows] =
    await Promise.all([
      q("SELECT * FROM transactions WHERE deleted_at IS NULL ORDER BY id ASC"),
      q("SELECT * FROM meals ORDER BY date ASC"),
      q("SELECT * FROM extra_cooking ORDER BY id ASC"),
      q("SELECT * FROM bazar_items ORDER BY id ASC"),
      q("SELECT * FROM bazar_links ORDER BY date ASC"),
      q("SELECT * FROM home_sales ORDER BY id ASC"),
      q("SELECT * FROM shopping_items ORDER BY id ASC"),
      q("SELECT * FROM loans ORDER BY id ASC"),
      q("SELECT * FROM loan_payments ORDER BY id ASC"),
      q("SELECT key, value FROM settings"),
    ]);
  const settings = {};
  settingsRows.forEach((r) => { settings[r.key] = r.value; });
  return json(request, {
    app: "month-backup",
    version: 1,
    exported_at: new Date().toISOString(),
    transactions,
    meals,
    extra_cooking: extraCooking,
    bazar_items: bazarItems,
    bazar_links: bazarLinks,
    home_sales: homeSales,
    shopping_items: shoppingItems,
    loans,
    loan_payments: loanPayments,
    settings,
  });
}

async function handleImport(request, env) {
  const db = env.DB;
  await ensureDiaryTables(db);
  await ensureLoansTables(db);
  await ensureSettingsTable(db);
  if (request.method !== "POST") return json(request, { error: "Method not allowed" }, { status: 405 });
  let body;
  try { body = await request.json(); }
  catch { return json(request, { error: "অবৈধ JSON" }, { status: 400 }); }
  const data = body?.data;
  const mode = body?.mode || "replace";
  if (mode !== "replace") return json(request, { error: "শুধু replace মোড সমর্থিত" }, { status: 400 });
  if (!data || !Array.isArray(data.transactions)) {
    return json(request, { error: "ব্যাকআপ ফাইলটি ঠিক নেই" }, { status: 400 });
  }

  const dupId = (rows) => {
    const seen = new Set();
    for (const r of rows || []) {
      const id = Number(r?.id);
      if (!isNaN(id)) {
        if (seen.has(id)) return true;
        seen.add(id);
      }
    }
    return false;
  };
  const dupDate = (rows) => {
    const seen = new Set();
    for (const r of rows || []) {
      if (r?.date) {
        if (seen.has(r.date)) return true;
        seen.add(r.date);
      }
    }
    return false;
  };
  if (dupId(data.transactions) || dupId(data.extra_cooking) || dupId(data.bazar_items) || dupId(data.home_sales) || dupId(data.shopping_items) || dupId(data.loans) || dupId(data.loan_payments) || dupDate(data.meals) || dupDate(data.bazar_links)) {
    return json(request, { error: "ব্যাকআপ ফাইলে ডুপ্লিকেট রেকর্ড আছে — রিস্টোর বাতিল করা হয়েছে" }, { status: 400 });
  }

  const stmts = [];
  const counts = { transactions: 0, meals: 0, extra_cooking: 0, bazar_items: 0, bazar_links: 0, home_sales: 0, shopping_items: 0, loans: 0, loan_payments: 0, settings: 0 };
  let skipped = 0;
  const numOrNull = (v) => { const n = Number(v); return v === null || v === undefined || isNaN(n) ? null : n; };

  stmts.push(
    db.prepare("DELETE FROM bazar_links"),
    db.prepare("DELETE FROM loan_payments"),
    db.prepare("DELETE FROM loans"),
    db.prepare("DELETE FROM shopping_items"),
    db.prepare("DELETE FROM home_sales"),
    db.prepare("DELETE FROM bazar_items"),
    db.prepare("DELETE FROM extra_cooking"),
    db.prepare("DELETE FROM meals"),
    db.prepare("DELETE FROM transactions"),
    db.prepare("DELETE FROM settings"),
  );

  for (const r of data.transactions || []) {
    const { errors, value } = validateTransaction(r);
    if (errors.length) { skipped++; continue; }
    stmts.push(
      db.prepare("INSERT INTO transactions (id, type, amount, section, category, note, person, txn_date) VALUES (?, ?, ?, ?, ?, ?, ?, ?)")
        .bind(numOrNull(r.id), value.type, value.amount, value.section, value.category, value.note, value.person, value.txn_date)
    );
    counts.transactions++;
  }
  for (const r of data.meals || []) {
    if (!isValidDateStr(r?.date)) { skipped++; continue; }
    stmts.push(
      db.prepare("INSERT INTO meals (date, breakfast, lunch, dinner) VALUES (?, ?, ?, ?)")
        .bind(r.date, r.breakfast || null, r.lunch || null, r.dinner || null)
    );
    counts.meals++;
  }
  for (const r of data.extra_cooking || []) {
    const title = (r?.title || "").trim();
    if (!isValidDateStr(r?.date) || !title) { skipped++; continue; }
    stmts.push(
      db.prepare("INSERT INTO extra_cooking (id, date, title, note) VALUES (?, ?, ?, ?)")
        .bind(numOrNull(r.id), r.date, title, r.note || null)
    );
    counts.extra_cooking++;
  }
  for (const r of data.bazar_items || []) {
    const item = (r?.item || "").trim();
    const price = Number(r?.price);
    if (!isValidDateStr(r?.date) || !item || isNaN(price) || price <= 0) { skipped++; continue; }
    stmts.push(
      db.prepare("INSERT INTO bazar_items (id, date, item, qty, price) VALUES (?, ?, ?, ?, ?)")
        .bind(numOrNull(r.id), r.date, item, r.qty || null, price)
    );
    counts.bazar_items++;
  }
  for (const r of data.bazar_links || []) {
    if (!isValidDateStr(r?.date)) { skipped++; continue; }
    stmts.push(
      db.prepare("INSERT INTO bazar_links (date, txn_id) VALUES (?, ?)")
        .bind(r.date, numOrNull(r.txn_id))
    );
    counts.bazar_links++;
  }
  for (const r of data.home_sales || []) {
    const item = (r?.item || "").trim();
    const amount = Number(r?.amount);
    if (!isValidDateStr(r?.date) || !item || isNaN(amount) || amount <= 0) { skipped++; continue; }
    stmts.push(
      db.prepare("INSERT INTO home_sales (id, date, item, buyer, amount, note, txn_id) VALUES (?, ?, ?, ?, ?, ?, ?)")
        .bind(numOrNull(r.id), r.date, item, r.buyer || null, amount, r.note || null, numOrNull(r.txn_id))
    );
    counts.home_sales++;
  }
  for (const r of data.shopping_items || []) {
    const item = (r?.item || "").trim();
    if (!isValidDateStr(r?.date) || !item) { skipped++; continue; }
    let price = Number(r?.price || 0);
    if (isNaN(price) || price < 0) price = 0;
    stmts.push(
      db.prepare("INSERT INTO shopping_items (id, date, item, qty, price, done, transferred) VALUES (?, ?, ?, ?, ?, ?, ?)")
        .bind(numOrNull(r.id), r.date, item, r.qty || null, price, Number(r.done) === 1 ? 1 : 0, Number(r.transferred) === 1 ? 1 : 0)
    );
    counts.shopping_items++;
  }
  for (const r of data.loans || []) {
    const person = (r?.person || "").trim();
    const amount = Number(r?.amount);
    if (!isValidDateStr(r?.loan_date) || !person || (r?.direction !== "took" && r?.direction !== "gave") || isNaN(amount) || amount <= 0) { skipped++; continue; }
    stmts.push(
      db.prepare("INSERT INTO loans (id, person, direction, amount, loan_date, note, txn_id, due_date) VALUES (?, ?, ?, ?, ?, ?, ?, ?)")
        .bind(numOrNull(r.id), person, r.direction, amount, r.loan_date, r.note || null, numOrNull(r.txn_id), isValidDateStr(r.due_date) ? r.due_date : null)
    );
    counts.loans++;
  }
  for (const r of data.loan_payments || []) {
    const amount = Number(r?.amount);
    if (!isValidDateStr(r?.pay_date) || isNaN(amount) || amount <= 0 || !Number(r?.loan_id)) { skipped++; continue; }
    stmts.push(
      db.prepare("INSERT INTO loan_payments (id, loan_id, amount, pay_date, note, txn_id) VALUES (?, ?, ?, ?, ?, ?)")
        .bind(numOrNull(r.id), Number(r.loan_id), amount, r.pay_date, r.note || null, numOrNull(r.txn_id))
    );
    counts.loan_payments++;
  }
  if (data.settings && typeof data.settings === "object") {
    const stmt = db.prepare(
      "INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value"
    );
    for (const [k, v] of Object.entries(data.settings)) {
      stmts.push(stmt.bind(k, String(v)));
      counts.settings++;
    }
  }

  try {
    for (let i = 0; i < stmts.length; i += 100) {
      await db.batch(stmts.slice(i, i + 100));
    }
  } catch (e) {
    return json(request, { error: "রিস্টোর ব্যর্থ হয়েছে: " + (e.message || "unknown") }, { status: 400 });
  }
  return json(request, { ok: true, counts, skipped });
}

async function handleShopping(request, env, url) {
  const db = env.DB;
  await ensureDiaryTables(db);

  if (request.method === "GET") {
    const date = url.searchParams.get("date") || "";
    if (!isValidDateStr(date)) return json(request, { error: "তারিখ দিন" }, { status: 400 });
    const { results } = await db.prepare(
      "SELECT * FROM shopping_items WHERE date = ? ORDER BY transferred ASC, id ASC"
    ).bind(date).all();
    const items = results || [];
    const ready_total = items
      .filter((i) => Number(i.done) === 1 && Number(i.transferred) === 0 && Number(i.price) > 0)
      .reduce((s, i) => s + Number(i.price || 0), 0);
    return json(request, { date, items, ready_total });
  }

  if (request.method === "POST") {
    let body;
    try { body = await request.json(); }
    catch { return json(request, { error: "অবৈধ JSON" }, { status: 400 }); }
    const date = body?.date;
    const item = (body?.item || "").trim();
    if (!isValidDateStr(date)) return json(request, { error: "তারিখ অবৈধ" }, { status: 400 });
    if (!item) return json(request, { error: "জিনিসের নাম লিখুন" }, { status: 400 });
    let price = Number(body?.price || 0);
    if (isNaN(price) || price < 0) price = 0;
    const qty = (body?.qty || "").trim() || null;
    const info = await db.prepare("INSERT INTO shopping_items (date, item, qty, price) VALUES (?, ?, ?, ?)")
      .bind(date, item, qty, price).run();
    return json(request, { id: info.meta.last_row_id, date, item, qty, price }, { status: 201 });
  }

  return json(request, { error: "Method not allowed" }, { status: 405 });
}

async function handleShoppingById(request, env, id) {
  const db = env.DB;
  await ensureDiaryTables(db);
  const nid = Number(id);

  if (request.method === "DELETE") {
    const info = await db.prepare("DELETE FROM shopping_items WHERE id = ?").bind(nid).run();
    if (info.meta.changes === 0) return json(request, { error: "রেকর্ড পাওয়া যায়নি" }, { status: 404 });
    return json(request, { success: true });
  }

  if (request.method === "PUT" || request.method === "PATCH") {
    let body;
    try { body = await request.json(); }
    catch { return json(request, { error: "অবৈধ JSON" }, { status: 400 }); }
    const row = await db.prepare("SELECT * FROM shopping_items WHERE id = ?").bind(nid).first();
    if (!row) return json(request, { error: "রেকর্ড পাওয়া যায়নি" }, { status: 404 });
    let { item, qty, price, done } = row;
    if (body?.item !== undefined) item = (body.item || "").trim() || item;
    if (body?.qty !== undefined) qty = (body.qty || "").trim() || null;
    if (body?.price !== undefined) {
      const p = Number(body.price);
      if (!isNaN(p) && p >= 0) price = p;
    }
    if (body?.done !== undefined && Number(row.transferred) !== 1) {
      done = Number(body.done) === 1 ? 1 : 0;
    }
    await db.prepare("UPDATE shopping_items SET item = ?, qty = ?, price = ?, done = ? WHERE id = ?")
      .bind(item, qty, price, done, nid).run();
    return json(request, { id: nid, item, qty, price, done, transferred: row.transferred });
  }

  return json(request, { error: "Method not allowed" }, { status: 405 });
}

async function handleShoppingAddExpense(request, env) {
  const db = env.DB;
  await ensureDiaryTables(db);
  if (request.method !== "POST") return json(request, { error: "Method not allowed" }, { status: 405 });
  let body;
  try { body = await request.json(); }
  catch { return json(request, { error: "অবৈধ JSON" }, { status: 400 }); }
  const date = body?.date;
  if (!isValidDateStr(date)) return json(request, { error: "তারিখ অবৈধ" }, { status: 400 });

  const { results } = await db.prepare(
    "SELECT * FROM shopping_items WHERE date = ? AND done = 1 AND transferred = 0 AND price > 0 ORDER BY id ASC"
  ).bind(date).all();
  const ready = results || [];
  if (!ready.length) {
    return json(request, { error: "আগে কেনা জিনিসে ☑ টিক দিন ও দাম লিখুন" }, { status: 400 });
  }

  const stmts = [];
  ready.forEach((i) => {
    stmts.push(db.prepare("INSERT INTO bazar_items (date, item, qty, price) VALUES (?, ?, ?, ?)")
      .bind(date, i.item, i.qty || null, Number(i.price)));
    stmts.push(db.prepare("UPDATE shopping_items SET transferred = 1 WHERE id = ?").bind(i.id));
  });
  await db.batch(stmts);

  const existing = await db.prepare("SELECT txn_id FROM bazar_links WHERE date = ?").bind(date).first();
  let txnId = existing?.txn_id || null;
  if (txnId) {
    await syncBazarLink(db, date);
  } else {
    const t = await db.prepare("SELECT COALESCE(SUM(price), 0) AS total FROM bazar_items WHERE date = ?").bind(date).first();
    const total = Number(t.total || 0);
    const info = await db.prepare(
      "INSERT INTO transactions (type, amount, section, category, note, txn_date) VALUES (?, ?, ?, ?, ?, ?)"
    ).bind("expense", total, "খাদ্য", "বাজার/কাঁচামাল", `বাজার (${date})`, date).run();
    txnId = info.meta.last_row_id;
    await db.prepare("INSERT INTO bazar_links (date, txn_id) VALUES (?, ?)").bind(date, txnId).run();
  }

  const amount = ready.reduce((s, i) => s + Number(i.price || 0), 0);
  return json(request, { ok: true, added: ready.length, amount, txn_id: txnId });
}

async function handleLoans(request, env) {
  const db = env.DB;
  await ensureLoansTables(db);

  if (request.method === "GET") {
    // পুরনো (v20) linked txn গুলো একবারে ব্যালেন্স থেকে সরিয়ে ফেলা — ধারের হিসাব আলাদাই থাকবে
    const { results: linked } = await db.prepare(
      "SELECT txn_id FROM loans WHERE txn_id IS NOT NULL UNION SELECT txn_id FROM loan_payments WHERE txn_id IS NOT NULL"
    ).all();
    const linkedIds = (linked || []).map((r) => r.txn_id).filter((x) => x != null);
    if (linkedIds.length) {
      await db.batch([
        ...linkedIds.map((tid) => db.prepare("DELETE FROM transactions WHERE id = ?").bind(tid)),
        db.prepare("UPDATE loans SET txn_id = NULL WHERE txn_id IS NOT NULL"),
        db.prepare("UPDATE loan_payments SET txn_id = NULL WHERE txn_id IS NOT NULL"),
      ]);
    }
    const { results: loanRows } = await db.prepare(
      "SELECT * FROM loans ORDER BY loan_date DESC, id DESC"
    ).all();
    const { results: payRows } = await db.prepare(
      "SELECT * FROM loan_payments ORDER BY pay_date ASC, id ASC"
    ).all();
    const byLoan = new Map();
    (payRows || []).forEach((p) => {
      if (!byLoan.has(p.loan_id)) byLoan.set(p.loan_id, []);
      byLoan.get(p.loan_id).push(p);
    });
    const loans = (loanRows || []).map((l) => {
      const payments = byLoan.get(l.id) || [];
      const paid = payments.reduce((s, p) => s + Number(p.amount || 0), 0);
      return { ...l, payments, paid, remaining: Math.max(0, Math.round((Number(l.amount || 0) - paid) * 100) / 100) };
    });
    return json(request, { loans });
  }

  if (request.method === "POST") {
    let body;
    try { body = await request.json(); }
    catch { return json(request, { error: "অবৈধ JSON" }, { status: 400 }); }
    const person = (body?.person || "").trim();
    const direction = body?.direction;
    const amount = Number(body?.amount);
    const loanDate = body?.loan_date;
    const note = (body?.note || "").trim();
    const dueDate = (body?.due_date || "").trim();
    if (!person) return json(request, { error: "কার নাম লিখুন" }, { status: 400 });
    if (direction !== "took" && direction !== "gave") return json(request, { error: "ধার নিলাম নাকি দিলাম বেছে নিন" }, { status: 400 });
    if (isNaN(amount) || amount <= 0 || amount > 1e12) return json(request, { error: "টাকার পরিমাণ ঠিক নেই" }, { status: 400 });
    if (!isValidDateStr(loanDate)) return json(request, { error: "তারিখ অবৈধ" }, { status: 400 });
    if (dueDate && !isValidDateStr(dueDate)) return json(request, { error: "মেয়াদের তারিখ অবৈধ" }, { status: 400 });
    // ধারের হিসাব মূল ব্যালেন্স থেকে সম্পূর্ণ আলাদা — কোনো লেনদেন তৈরি হয় না
    const info = await db.prepare(
      "INSERT INTO loans (person, direction, amount, loan_date, note, due_date) VALUES (?, ?, ?, ?, ?, ?)"
    ).bind(person, direction, amount, loanDate, note || null, dueDate || null).run();
    return json(request, { id: info.meta.last_row_id, person, direction, amount, loan_date: loanDate, note: note || null, due_date: dueDate || null }, { status: 201 });
  }

  return json(request, { error: "Method not allowed" }, { status: 405 });
}

async function handleLoanById(request, env, id) {
  const db = env.DB;
  await ensureLoansTables(db);
  const nid = Number(id);
  if (request.method === "DELETE") {
    const loan = await db.prepare("SELECT * FROM loans WHERE id = ?").bind(nid).first();
    if (!loan) return json(request, { error: "রেকর্ড পাওয়া যায়নি" }, { status: 404 });
    const { results: pays } = await db.prepare("SELECT txn_id FROM loan_payments WHERE loan_id = ?").bind(nid).all();
    const txnIds = [loan.txn_id, ...(pays || []).map((p) => p.txn_id)].filter((x) => x != null);
    const stmts = [
      db.prepare("DELETE FROM loan_payments WHERE loan_id = ?").bind(nid),
      db.prepare("DELETE FROM loans WHERE id = ?").bind(nid),
      ...txnIds.map((tid) => db.prepare("DELETE FROM transactions WHERE id = ?").bind(tid)),
    ];
    await db.batch(stmts);
    return json(request, { success: true });
  }
  return json(request, { error: "Method not allowed" }, { status: 405 });
}

async function handleLoanPayments(request, env, loanId) {
  const db = env.DB;
  await ensureLoansTables(db);
  const nid = Number(loanId);
  if (request.method !== "POST") return json(request, { error: "Method not allowed" }, { status: 405 });
  let body;
  try { body = await request.json(); }
  catch { return json(request, { error: "অবৈধ JSON" }, { status: 400 }); }
  const amount = Number(body?.amount);
  const payDate = body?.pay_date;
  if (isNaN(amount) || amount <= 0 || amount > 1e12) return json(request, { error: "শোধের টাকার পরিমাণ ঠিক নেই" }, { status: 400 });
  if (!isValidDateStr(payDate)) return json(request, { error: "তারিখ অবৈধ" }, { status: 400 });
  const loan = await db.prepare("SELECT * FROM loans WHERE id = ?").bind(nid).first();
  if (!loan) return json(request, { error: "রেকর্ড পাওয়া যায়নি" }, { status: 404 });
  const agg = await db.prepare("SELECT COALESCE(SUM(amount), 0) AS paid FROM loan_payments WHERE loan_id = ?").bind(nid).first();
  const remaining = Math.max(0, Math.round((Number(loan.amount || 0) - Number(agg?.paid || 0)) * 100) / 100);
  if (amount > remaining) return json(request, { error: `বাকি আছে ${remaining} টাকা — এর বেশি শোধ করা যাবে না` }, { status: 400 });
  // শোধের টাকাও মূল ব্যালেন্সে যুক্ত হয় না — শুধু ধারের নিজের হিসাব আপডেট হয়
  const info = await db.prepare(
    "INSERT INTO loan_payments (loan_id, amount, pay_date) VALUES (?, ?, ?)"
  ).bind(nid, amount, payDate).run();
  return json(request, { id: info.meta.last_row_id, loan_id: nid, amount, pay_date: payDate, remaining: remaining - amount }, { status: 201 });
}

async function handleLoanPaymentDelete(request, env, loanId, payId) {
  const db = env.DB;
  await ensureLoansTables(db);
  if (request.method !== "DELETE") return json(request, { error: "Method not allowed" }, { status: 405 });
  const pay = await db.prepare("SELECT * FROM loan_payments WHERE id = ? AND loan_id = ?")
    .bind(Number(payId), Number(loanId)).first();
  if (!pay) return json(request, { error: "রেকর্ড পাওয়া যায়নি" }, { status: 404 });
  const stmts = [db.prepare("DELETE FROM loan_payments WHERE id = ?").bind(pay.id)];
  if (pay.txn_id != null) stmts.push(db.prepare("DELETE FROM transactions WHERE id = ?").bind(pay.txn_id));
  await db.batch(stmts);
  return json(request, { success: true });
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
      const ok = ctEqual(await sha256hex(password ?? ""), await sha256hex(expectedPassword(env)));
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
      await ensureV26Columns(env.DB);
      if (path === "/api/transactions" || path === "/api/transactions/")
        return handleTransactions(request, env, url);
      const m = path.match(/^\/api\/transactions\/(\d+)\/?$/);
      if (m) return handleTransactionById(request, env, m[1]);
      if (path === "/api/trash" || path === "/api/trash/") return handleTrash(request, env);
      const trm = path.match(/^\/api\/trash\/(\d+)\/restore\/?$/);
      if (trm) return handleTrash(request, env, trm[1], "restore");
      const tdm = path.match(/^\/api\/trash\/(\d+)\/?$/);
      if (tdm) return handleTrash(request, env, tdm[1], "delete");
      if (path === "/api/summary" || path === "/api/summary/")
        return handleSummary(request, env, url);
      if (path === "/api/trend" || path === "/api/trend/")
        return handleTrend(request, env, url);
      if (path === "/api/settings" || path === "/api/settings/")
        return handleSettings(request, env);
      if (path === "/api/meals") return handleMeals(request, env, url);
      if (path === "/api/extras") return handleExtras(request, env);
      if (path === "/api/bazar/link") return handleBazarLink(request, env);
      if (path === "/api/bazar" || path === "/api/bazar/") return handleBazar(request, env, url);
      if (path === "/api/backup" || path === "/api/backup/") return handleBackup(request, env);
      if (path === "/api/import" || path === "/api/import/") return handleImport(request, env);
      if (path === "/api/sales" || path === "/api/sales/") return handleSales(request, env, url);
      if (path === "/api/shopping/add-expense") return handleShoppingAddExpense(request, env);
      if (path === "/api/shopping" || path === "/api/shopping/") return handleShopping(request, env, url);
      const sm = path.match(/^\/api\/shopping\/(\d+)\/?$/);
      if (sm) return handleShoppingById(request, env, sm[1]);
      if (path === "/api/loans" || path === "/api/loans/") return handleLoans(request, env);
      const lpm = path.match(/^\/api\/loans\/(\d+)\/payments\/(\d+)\/?$/);
      if (lpm) return handleLoanPaymentDelete(request, env, lpm[1], lpm[2]);
      const lp = path.match(/^\/api\/loans\/(\d+)\/payments\/?$/);
      if (lp) return handleLoanPayments(request, env, lp[1]);
      const lm = path.match(/^\/api\/loans\/(\d+)\/?$/);
      if (lm) return handleLoanById(request, env, lm[1]);
      const dm = path.match(/^\/api\/(extras|bazar|sales)\/(\d+)\/?$/);
      if (dm) return handleDiaryDelete(request, env, dm[1], dm[2]);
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
