-- App settings (e.g. monthly budget). NOTE: the Worker also creates this
-- table lazily (CREATE TABLE IF NOT EXISTS) on first use, so running this
-- migration manually is optional.
CREATE TABLE IF NOT EXISTS settings (
  key   TEXT PRIMARY KEY,
  value TEXT NOT NULL
);
