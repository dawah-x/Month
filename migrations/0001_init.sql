-- Month: household income / expense tracker
CREATE TABLE IF NOT EXISTS transactions (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  type       TEXT    NOT NULL CHECK (type IN ('income', 'expense')),
  amount     REAL    NOT NULL CHECK (amount > 0),
  section    TEXT,
  category   TEXT,
  note       TEXT,
  txn_date   TEXT    NOT NULL,            -- YYYY-MM-DD
  created_at TEXT    NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_transactions_date
  ON transactions (txn_date);

CREATE INDEX IF NOT EXISTS idx_transactions_type
  ON transactions (type);
