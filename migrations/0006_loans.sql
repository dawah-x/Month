-- v20: loans (ধার-দেনা) — money borrowed from / lent to people, with repayments.
-- Each loan/payment links to a transaction (txn_id) so the dashboard balance
-- stays in sync automatically. Lazy-created in code too (ensureLoansTables).
CREATE TABLE IF NOT EXISTS loans (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  person TEXT NOT NULL,
  direction TEXT NOT NULL,
  amount REAL NOT NULL,
  loan_date TEXT NOT NULL,
  note TEXT DEFAULT '',
  txn_id INTEGER,
  created_at TEXT DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS loan_payments (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  loan_id INTEGER NOT NULL,
  amount REAL NOT NULL,
  pay_date TEXT NOT NULL,
  note TEXT DEFAULT '',
  txn_id INTEGER,
  created_at TEXT DEFAULT CURRENT_TIMESTAMP
);
