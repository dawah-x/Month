-- Bazar shopping list: plan items before market, tick when bought,
-- then transfer ticked+priced items into bazar_items + expense.
-- NOTE: the Worker also creates this table lazily (CREATE TABLE IF NOT EXISTS)
-- on first use, so running this migration manually is optional.
CREATE TABLE IF NOT EXISTS shopping_items (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  date        TEXT NOT NULL,
  item        TEXT NOT NULL,
  qty         TEXT,
  price       REAL NOT NULL DEFAULT 0,
  done        INTEGER NOT NULL DEFAULT 0,
  transferred INTEGER NOT NULL DEFAULT 0,
  created_at  TEXT DEFAULT CURRENT_TIMESTAMP
);
