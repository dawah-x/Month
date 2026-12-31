/* Admission Tracker API — Cloudflare Worker + D1
   Single-user app: the whole frontend state is stored in normalized D1
   tables (subjects, topics, tasks, sessions, manual_logs, exams, mocks,
   reviews, routine_marks + meta). Auth: password in the SITE_PASSWORD
   secret → deterministic Bearer token (sha256(password + salt)),
   same pattern as the old Month app. Set the secret with:
     wrangler secret put SITE_PASSWORD
------------------------------------------------------------------ */
const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, PUT, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
};
function json(obj, status = 200) {
  return new Response(JSON.stringify(obj), {
    status,
    headers: { ...CORS, "Content-Type": "application/json", "X-Content-Type-Options": "nosniff", "Cache-Control": "no-store" },
  });
}
async function sha256hex(str) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(String(str)));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}
function ctEqual(a, b) {
  a = String(a); b = String(b);
  if (a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}
function expectedPassword(env) { return env.SITE_PASSWORD || ""; }
async function expectedToken(env) {
  return sha256hex(expectedPassword(env) + "::admission-tracker::salt");
}
async function authorized(req, env) {
  if (!expectedPassword(env)) return false;
  const h = req.headers.get("Authorization") || "";
  const t = h.startsWith("Bearer ") ? h.slice(7).trim() : "";
  if (!t) return false;
  return ctEqual(t, await expectedToken(env));
}

const SCHEMA = [
  "CREATE TABLE IF NOT EXISTS meta (key TEXT PRIMARY KEY, value TEXT)",
  "CREATE TABLE IF NOT EXISTS subjects (id TEXT PRIMARY KEY, name TEXT, name_bn TEXT, color_hex TEXT, target_hours_weekly REAL)",
  "CREATE TABLE IF NOT EXISTS topics (id TEXT PRIMARY KEY, subject_id TEXT, chapter_name TEXT, title TEXT, status TEXT, revision_count INTEGER, notes TEXT, created_at INTEGER)",
  "CREATE TABLE IF NOT EXISTS tasks (id TEXT PRIMARY KEY, title TEXT, subject_id TEXT, topic_id TEXT, priority TEXT, status TEXT, planned_minutes INTEGER, scheduled_date TEXT, deadline_date TEXT, created_at INTEGER)",
  "CREATE TABLE IF NOT EXISTS sessions (id TEXT PRIMARY KEY, subject_id TEXT, topic_id TEXT, mode TEXT, duration_seconds INTEGER, date_key TEXT, status TEXT, created_at INTEGER)",
  "CREATE TABLE IF NOT EXISTS manual_logs (id TEXT PRIMARY KEY, subject_id TEXT, topic_id TEXT, duration_minutes INTEGER, date_key TEXT, source_label TEXT, note TEXT, start_time TEXT, end_time TEXT, created_at INTEGER)",
  "CREATE TABLE IF NOT EXISTS exams (id TEXT PRIMARY KEY, name TEXT, category TEXT, exam_date TEXT, target_score REAL, notes TEXT, created_at INTEGER)",
  "CREATE TABLE IF NOT EXISTS mocks (id TEXT PRIMARY KEY, exam_id TEXT, subject_id TEXT, title TEXT, date_key TEXT, total_marks REAL, obtained_marks REAL, total_questions INTEGER, correct_count INTEGER, wrong_count INTEGER, mistake_notes TEXT, created_at INTEGER)",
  "CREATE TABLE IF NOT EXISTS reviews (id TEXT PRIMARY KEY, date_key TEXT UNIQUE, mood_rating INTEGER, goal_met INTEGER, completed_chapter_note TEXT, pending_summary TEXT, tomorrow_top_goal TEXT, created_at INTEGER)",
  "CREATE TABLE IF NOT EXISTS routine_marks (id TEXT PRIMARY KEY, date_key TEXT)",
  "CREATE TABLE IF NOT EXISTS prayer_marks (date_key TEXT NOT NULL, waqt TEXT NOT NULL, status TEXT NOT NULL, PRIMARY KEY (date_key, waqt))",
];
let schemaPromise = null;
function ensureSchema(env) {
  if (!schemaPromise) {
    schemaPromise = (async () => {
      await env.DB.batch(SCHEMA.map((s) => env.DB.prepare(s)));
      // Add start/end time columns to pre-existing manual_logs tables.
      for (const col of ["start_time", "end_time"]) {
        try { await env.DB.prepare("ALTER TABLE manual_logs ADD COLUMN " + col + " TEXT").run(); } catch (e) {}
      }
    })().catch((e) => { schemaPromise = null; throw e; });
  }
  return schemaPromise;
}

const num0 = (x) => Number(x) || 0;
const dedupeBy = (arr, keyFn) => {
  const m = new Map();
  (Array.isArray(arr) ? arr : []).forEach((x) => {
    if (!x || typeof x !== "object") return;
    const k = keyFn(x);
    if (k == null || k === "") return;
    m.set(String(k), x);
  });
  return [...m.values()];
};
const loginFails = new Map();
function loginKey(req) {
  return req.headers.get("CF-Connecting-IP") || (req.headers.get("X-Forwarded-For") || "").split(",")[0].trim() || "unknown";
}
async function getState(env) {
  const res = await env.DB.batch([
    env.DB.prepare("SELECT key, value FROM meta"),
    env.DB.prepare("SELECT * FROM subjects"),
    env.DB.prepare("SELECT * FROM topics"),
    env.DB.prepare("SELECT * FROM tasks"),
    env.DB.prepare("SELECT * FROM sessions"),
    env.DB.prepare("SELECT * FROM manual_logs"),
    env.DB.prepare("SELECT * FROM exams"),
    env.DB.prepare("SELECT * FROM mocks"),
    env.DB.prepare("SELECT * FROM reviews"),
    env.DB.prepare("SELECT * FROM routine_marks"),
    env.DB.prepare("SELECT * FROM prayer_marks"),
  ]);
  const meta = {};
  (res[0].results || []).forEach((r) => { meta[r.key] = r.value; });
  if (!meta.profile) return { state: null, updatedAt: "" };
  let profile = {};
  try { profile = JSON.parse(meta.profile); } catch (e) { profile = {}; }
  const routine = {};
  (res[9].results || []).forEach((r) => { routine[r.id] = { dateKey: r.date_key }; });
  const prayers = {};
  (res[10].results || []).forEach((r) => { (prayers[r.date_key] = prayers[r.date_key] || {})[r.waqt] = r.status; });
  const state = {
    v: 1,
    profile,
    subjects: (res[1].results || []).map((r) => ({ id: r.id, name: r.name, nameBn: r.name_bn || "", colorHex: r.color_hex || "#6366F1", targetHoursWeekly: num0(r.target_hours_weekly) })),
    topics: (res[2].results || []).map((r) => ({ id: r.id, subjectId: r.subject_id || "", chapterName: r.chapter_name || "", title: r.title || "", status: r.status || "NOT_STARTED", revisionCount: num0(r.revision_count), notes: r.notes || "", createdAtMillis: num0(r.created_at) })),
    tasks: (res[3].results || []).map((r) => ({ id: r.id, title: r.title || "", subjectId: r.subject_id || "", topicId: r.topic_id || "", priority: r.priority || "MEDIUM", status: r.status || "PENDING", plannedMinutes: num0(r.planned_minutes), scheduledDate: r.scheduled_date || "", deadlineDate: r.deadline_date || "", createdAtMillis: num0(r.created_at) })),
    sessions: (res[4].results || []).map((r) => ({ id: r.id, subjectId: r.subject_id || "", topicId: r.topic_id || "", mode: r.mode || "STOPWATCH", durationSeconds: num0(r.duration_seconds), dateKey: r.date_key || "", status: r.status || "COMPLETED", createdAtMillis: num0(r.created_at) })),
    manual: (res[5].results || []).map((r) => ({ id: r.id, subjectId: r.subject_id || "", topicId: r.topic_id || "", durationMinutes: num0(r.duration_minutes), dateKey: r.date_key || "", sourceLabel: r.source_label || "Self Study", note: r.note || "", startTime: r.start_time || "", endTime: r.end_time || "", createdAtMillis: num0(r.created_at) })),
    exams: (res[6].results || []).map((r) => ({ id: r.id, name: r.name || "", category: r.category || "OTHER", examDate: r.exam_date || "", targetScore: num0(r.target_score), notes: r.notes || "", createdAtMillis: num0(r.created_at) })),
    mocks: (res[7].results || []).map((r) => ({ id: r.id, examId: r.exam_id || "", subjectId: r.subject_id || "", title: r.title || "", dateKey: r.date_key || "", totalMarks: num0(r.total_marks), obtainedMarks: num0(r.obtained_marks), totalQuestions: num0(r.total_questions), correctCount: num0(r.correct_count), wrongCount: num0(r.wrong_count), mistakeNotes: r.mistake_notes || "", createdAtMillis: num0(r.created_at) })),
    reviews: (res[8].results || []).map((r) => ({ id: r.id, dateKey: r.date_key || "", moodRating: num0(r.mood_rating), goalMet: !!r.goal_met, completedChapterNote: r.completed_chapter_note || "", pendingSummary: r.pending_summary || "", tomorrowTopGoal: r.tomorrow_top_goal || "", createdAtMillis: num0(r.created_at) })),
    routine,
    prayers,
  };
  if (meta.exam_schedule_v1) state.examScheduleV1 = 1;
  if (meta.exam_schedule_v2) state.examScheduleV2 = 1;
  if (meta.exam_schedule_v3) state.examScheduleV3 = 1;
  return { state, updatedAt: meta.updated_at || "" };
}

async function putState(env, state) {
  const updatedAt = new Date().toISOString();
  const stmts = [
    env.DB.prepare("DELETE FROM subjects"),
    env.DB.prepare("DELETE FROM topics"),
    env.DB.prepare("DELETE FROM tasks"),
    env.DB.prepare("DELETE FROM sessions"),
    env.DB.prepare("DELETE FROM manual_logs"),
    env.DB.prepare("DELETE FROM exams"),
    env.DB.prepare("DELETE FROM mocks"),
    env.DB.prepare("DELETE FROM reviews"),
    env.DB.prepare("DELETE FROM routine_marks"),
    env.DB.prepare("DELETE FROM prayer_marks"),
    env.DB.prepare("INSERT INTO meta (key, value) VALUES ('profile', ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value").bind(JSON.stringify(state.profile || {})),
    env.DB.prepare("INSERT INTO meta (key, value) VALUES ('updated_at', ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value").bind(updatedAt),
  ];
  if (state.examScheduleV1) {
    stmts.push(env.DB.prepare("INSERT INTO meta (key, value) VALUES ('exam_schedule_v1', '1') ON CONFLICT(key) DO UPDATE SET value = '1'"));
  } else {
    stmts.push(env.DB.prepare("DELETE FROM meta WHERE key = 'exam_schedule_v1'"));
  }
  if (state.examScheduleV2) {
    stmts.push(env.DB.prepare("INSERT INTO meta (key, value) VALUES ('exam_schedule_v2', '1') ON CONFLICT(key) DO UPDATE SET value = '1'"));
  } else {
    stmts.push(env.DB.prepare("DELETE FROM meta WHERE key = 'exam_schedule_v2'"));
  }
  if (state.examScheduleV3) {
    stmts.push(env.DB.prepare("INSERT INTO meta (key, value) VALUES ('exam_schedule_v3', '1') ON CONFLICT(key) DO UPDATE SET value = '1'"));
  } else {
    stmts.push(env.DB.prepare("DELETE FROM meta WHERE key = 'exam_schedule_v3'"));
  }
  dedupeBy(state.subjects, (x) => x.id).forEach((s) => stmts.push(env.DB.prepare("INSERT INTO subjects (id, name, name_bn, color_hex, target_hours_weekly) VALUES (?, ?, ?, ?, ?)").bind(s.id, s.name || "", s.nameBn || "", s.colorHex || "#6366F1", num0(s.targetHoursWeekly))));
  dedupeBy(state.topics, (x) => x.id).forEach((t) => stmts.push(env.DB.prepare("INSERT INTO topics (id, subject_id, chapter_name, title, status, revision_count, notes, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)").bind(t.id, t.subjectId || "", t.chapterName || "", t.title || "", t.status || "NOT_STARTED", num0(t.revisionCount), t.notes || "", num0(t.createdAtMillis))));
  dedupeBy(state.tasks, (x) => x.id).forEach((t) => stmts.push(env.DB.prepare("INSERT INTO tasks (id, title, subject_id, topic_id, priority, status, planned_minutes, scheduled_date, deadline_date, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)").bind(t.id, t.title || "", t.subjectId || "", t.topicId || "", t.priority || "MEDIUM", t.status || "PENDING", num0(t.plannedMinutes), t.scheduledDate || "", t.deadlineDate || "", num0(t.createdAtMillis))));
  dedupeBy(state.sessions, (x) => x.id).forEach((s) => stmts.push(env.DB.prepare("INSERT INTO sessions (id, subject_id, topic_id, mode, duration_seconds, date_key, status, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)").bind(s.id, s.subjectId || "", s.topicId || "", s.mode || "STOPWATCH", num0(s.durationSeconds), s.dateKey || "", s.status || "COMPLETED", num0(s.createdAtMillis))));
  dedupeBy(state.manual, (x) => x.id).forEach((m) => stmts.push(env.DB.prepare("INSERT INTO manual_logs (id, subject_id, topic_id, duration_minutes, date_key, source_label, note, start_time, end_time, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)").bind(m.id, m.subjectId || "", m.topicId || "", num0(m.durationMinutes), m.dateKey || "", m.sourceLabel || "Self Study", m.note || "", m.startTime || "", m.endTime || "", num0(m.createdAtMillis))));
  dedupeBy(state.exams, (x) => x.id).forEach((e) => stmts.push(env.DB.prepare("INSERT INTO exams (id, name, category, exam_date, target_score, notes, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)").bind(e.id, e.name || "", e.category || "OTHER", e.examDate || "", num0(e.targetScore), e.notes || "", num0(e.createdAtMillis))));
  dedupeBy(state.mocks, (x) => x.id).forEach((m) => stmts.push(env.DB.prepare("INSERT INTO mocks (id, exam_id, subject_id, title, date_key, total_marks, obtained_marks, total_questions, correct_count, wrong_count, mistake_notes, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)").bind(m.id, m.examId || "", m.subjectId || "", m.title || "", m.dateKey || "", num0(m.totalMarks), num0(m.obtainedMarks), num0(m.totalQuestions), num0(m.correctCount), num0(m.wrongCount), m.mistakeNotes || "", num0(m.createdAtMillis))));
  dedupeBy(state.reviews, (x) => x.dateKey).forEach((r) => stmts.push(env.DB.prepare("INSERT INTO reviews (id, date_key, mood_rating, goal_met, completed_chapter_note, pending_summary, tomorrow_top_goal, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)").bind(r.id, r.dateKey || "", num0(r.moodRating), r.goalMet ? 1 : 0, r.completedChapterNote || "", r.pendingSummary || "", r.tomorrowTopGoal || "", num0(r.createdAtMillis))));
  Object.keys(state.routine || {}).forEach((id) => {
    const rec = state.routine[id];
    stmts.push(env.DB.prepare("INSERT INTO routine_marks (id, date_key) VALUES (?, ?)").bind(id, (rec && rec.dateKey) || ""));
  });
  Object.keys(state.prayers || {}).forEach((dk) => {
    const day = state.prayers[dk] || {};
    ["fajr", "zuhr", "asr", "maghrib", "isha"].forEach((w) => {
      const v = day[w];
      if (v === "mosque" || v === "home" || v === "missed") stmts.push(env.DB.prepare("INSERT INTO prayer_marks (date_key, waqt, status) VALUES (?, ?, ?)").bind(dk, w, v));
    });
  });
  await env.DB.batch(stmts);
  return updatedAt;
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    const path = url.pathname.replace(/\/+$/, "") || "/";
    try {
      if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: { ...CORS, "X-Content-Type-Options": "nosniff", "Cache-Control": "no-store" } });
      if (path === "/api/health") return json({ ok: true });
      if (path === "/api/login") {
        if (req.method !== "POST") return json({ error: "method" }, 405);
        if (!expectedPassword(env)) return json({ error: "SITE_PASSWORD secret is not set on the server" }, 503);
        const key = loginKey(req);
        const now = Date.now();
        let rec = loginFails.get(key);
        if (rec && rec.until > now) return json({ error: "too many attempts — wait 30 seconds" }, 429);
        if (rec && rec.until && rec.until <= now) rec = null;
        if (loginFails.size > 2000) { for (const [k, v] of loginFails) { if (!v.until || v.until <= now) loginFails.delete(k); } }
        const body = await req.json().catch(() => ({}));
        const ok = ctEqual(await sha256hex(body.password ?? ""), await sha256hex(expectedPassword(env)));
        if (!ok) {
          const n = (rec ? rec.n : 0) + 1;
          loginFails.set(key, { n, until: n >= 3 ? now + 30000 : 0 });
          return json({ error: "invalid password" }, 401);
        }
        loginFails.delete(key);
        return json({ token: await expectedToken(env) });
      }
      if (path === "/api/logout") return json({ ok: true });
      if (path === "/api/state") {
        if (!(await authorized(req, env))) return json({ error: "unauthorized" }, 401);
        await ensureSchema(env);
        if (req.method === "GET") {
          const { state, updatedAt } = await getState(env);
          return json({ state, updatedAt });
        }
        if (req.method === "PUT") {
          const body = await req.json().catch(() => null);
          if (!body || !body.state || !body.state.profile) return json({ error: "invalid state" }, 400);
          const updatedAt = await putState(env, body.state);
          return json({ ok: true, updatedAt });
        }
        return json({ error: "method" }, 405);
      }
      return json({ error: "not found" }, 404);
    } catch (e) {
      return json({ error: String((e && e.message) || e) }, 500);
    }
  },
};
