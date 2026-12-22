-- Diary modules: meals (3-bela menu), extra cooking, bazar items, home sales.
-- NOTE: the Worker also creates these tables lazily (CREATE TABLE IF NOT EXISTS)
-- on first use, so running this migration manually is optional.
CREATE TABLE IF NOT EXISTS meals (
  date       TEXT PRIMARY KEY,
  breakfast  TEXT,
  lunch      TEXT,
  dinner     TEXT,
  updated_at TEXT DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS extra_cooking (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  date       TEXT NOT NULL,
  title      TEXT NOT NULL,
  note       TEXT,
  created_at TEXT DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS bazar_items (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  date       TEXT NOT NULL,
  item       TEXT NOT NULL,
  qty        TEXT,
  price      REAL NOT NULL,
  created_at TEXT DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS bazar_links (
  date   TEXT PRIMARY KEY,
  txn_id INTEGER
);

CREATE TABLE IF NOT EXISTS home_sales (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  date       TEXT NOT NULL,
  item       TEXT NOT NULL,
  buyer      TEXT,
  amount     REAL NOT NULL,
  note       TEXT,
  txn_id     INTEGER,
  created_at TEXT DEFAULT CURRENT_TIMESTAMP
);
