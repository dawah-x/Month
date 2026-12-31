-- Admission Tracker — new D1 sections (tables).
-- NOTE: the Worker also creates these tables lazily (CREATE TABLE IF NOT
-- EXISTS) on first use, so running this migration manually is optional.
-- Apply with: npx wrangler d1 migrations apply monthly --remote

CREATE TABLE IF NOT EXISTS meta (
  key   TEXT PRIMARY KEY,
  value TEXT
);

CREATE TABLE IF NOT EXISTS subjects (
  id TEXT PRIMARY KEY, name TEXT, name_bn TEXT, color_hex TEXT,
  target_hours_weekly REAL
);

CREATE TABLE IF NOT EXISTS topics (
  id TEXT PRIMARY KEY, subject_id TEXT, chapter_name TEXT, title TEXT,
  status TEXT, revision_count INTEGER, notes TEXT, created_at INTEGER
);

CREATE TABLE IF NOT EXISTS tasks (
  id TEXT PRIMARY KEY, title TEXT, subject_id TEXT, topic_id TEXT,
  priority TEXT, status TEXT, planned_minutes INTEGER,
  scheduled_date TEXT, deadline_date TEXT, created_at INTEGER
);

CREATE TABLE IF NOT EXISTS sessions (
  id TEXT PRIMARY KEY, subject_id TEXT, topic_id TEXT, mode TEXT,
  duration_seconds INTEGER, date_key TEXT, status TEXT, created_at INTEGER
);

CREATE TABLE IF NOT EXISTS manual_logs (
  id TEXT PRIMARY KEY, subject_id TEXT, topic_id TEXT,
  duration_minutes INTEGER, date_key TEXT, source_label TEXT, note TEXT,
  start_time TEXT, end_time TEXT, created_at INTEGER
);

-- For databases created before start/end times existed (run once; the
-- Worker also adds these columns automatically on first sync):
-- ALTER TABLE manual_logs ADD COLUMN start_time TEXT;
-- ALTER TABLE manual_logs ADD COLUMN end_time TEXT;

CREATE TABLE IF NOT EXISTS exams (
  id TEXT PRIMARY KEY, name TEXT, category TEXT, exam_date TEXT,
  target_score REAL, notes TEXT, created_at INTEGER
);

CREATE TABLE IF NOT EXISTS mocks (
  id TEXT PRIMARY KEY, exam_id TEXT, subject_id TEXT, title TEXT,
  date_key TEXT, total_marks REAL, obtained_marks REAL,
  total_questions INTEGER, correct_count INTEGER, wrong_count INTEGER,
  mistake_notes TEXT, created_at INTEGER
);

CREATE TABLE IF NOT EXISTS reviews (
  id TEXT PRIMARY KEY, date_key TEXT UNIQUE, mood_rating INTEGER,
  goal_met INTEGER, completed_chapter_note TEXT, pending_summary TEXT,
  tomorrow_top_goal TEXT, created_at INTEGER
);

CREATE TABLE IF NOT EXISTS prayer_marks (
  date_key TEXT NOT NULL,
  waqt TEXT NOT NULL,
  status TEXT NOT NULL,
  PRIMARY KEY (date_key, waqt)
);

CREATE TABLE IF NOT EXISTS routine_marks (
  id TEXT PRIMARY KEY, date_key TEXT
);
