// মাস — Cloudflare Worker
// স্ট্যাটিক ফ্রন্টএন্ড (public/) + D1 ডাটাবেস API একসাথে সামলায়।
// Pages Functions-এর দরকার নেই।

function json(data, init = {}) {
  return new Response(JSON.stringify(data), {
    headers: { "Content-Type": "application/json", ...(init.headers || {}) },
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
  if (!txn_date || !/^\d{4}-\d{2}-\d{2}$/.test(txn_date))
    errors.push("txn_date অবৈধ");

  return {
    errors,
    value: {
      type,
      amount,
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

    let sql = "SELECT * FROM transactions WHERE 1=1";
    const params = [];
    if (from) { sql += " AND txn_date >= ?"; params.push(from); }
    if (to)   { sql += " AND txn_date <= ?"; params.push(to); }
    if (type) { sql += " AND type = ?"; params.push(type); }
    sql += " ORDER BY txn_date DESC, id DESC";

    const { results } = await db.prepare(sql).bind(...params).all();
    return json(results);
  }

  if (request.method === "POST") {
    let body;
    try {
      body = await request.json();
    } catch {
      return json({ error: "অবৈধ JSON" }, { status: 400 });
    }
    const { errors, value } = validateTransaction(body);
    if (errors.length) return json({ error: errors.join(", ") }, { status: 400 });

    const info = await db
      .prepare(
        "INSERT INTO transactions (type, amount, category, note, txn_date) VALUES (?, ?, ?, ?, ?)"
      )
      .bind(value.type, value.amount, value.category, value.note, value.txn_date)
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
    const info = await db
      .prepare("DELETE FROM transactions WHERE id = ?")
      .bind(nid)
      .run();
    if (info.meta.changes === 0)
      return json({ error: "রেকর্ড পাওয়া যায়নি" }, { status: 404 });
    return json({ success: true });
  }

  return json({ error: "Method not allowed" }, { status: 405 });
}

async function handleSummary(request, env, url) {
  const db = env.DB;
  const month = url.searchParams.get("month"); // YYYY-MM (optional)

  const dateFilter = month ? "WHERE txn_date LIKE ?" : "";
  const params = month ? [month + "%"] : [];

  const totals = await db
    .prepare(
      `SELECT
         COALESCE(SUM(CASE WHEN type='income'  THEN amount ELSE 0 END), 0) AS income,
         COALESCE(SUM(CASE WHEN type='expense' THEN amount ELSE 0 END), 0) AS expense,
         COUNT(*) AS count
       FROM transactions ${dateFilter}`
    )
    .bind(...params)
    .first();

  const days = await db
    .prepare(
      `SELECT txn_date,
              COALESCE(SUM(CASE WHEN type='income'  THEN amount ELSE 0 END), 0) AS income,
              COALESCE(SUM(CASE WHEN type='expense' THEN amount ELSE 0 END), 0) AS expense
       FROM transactions ${dateFilter}
       GROUP BY txn_date
       ORDER BY txn_date DESC`
    )
    .bind(...params)
    .all();

  const income = Number(totals.income || 0);
  const expense = Number(totals.expense || 0);

  return json({
    income,
    expense,
    balance: income - expense,
    count: Number(totals.count || 0),
    byDay: (days.results || []).map((d) => ({
      txn_date: d.txn_date,
      income: Number(d.income || 0),
      expense: Number(d.expense || 0),
    })),
  });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const p = url.pathname;

    if (p === "/api/transactions" || p === "/api/transactions/")
      return handleTransactions(request, env, url);

    const m = p.match(/^\/api\/transactions\/(\d+)\/?$/);
    if (m) return handleTransactionById(request, env, m[1]);

    if (p === "/api/summary" || p === "/api/summary/")
      return handleSummary(request, env, url);

    if (p.startsWith("/api/"))
      return json({ error: "Not found" }, { status: 404 });

    // স্ট্যাটিক ফাইল সার্ভ করুন (public/)
    return env.ASSETS.fetch(request);
  },
};
