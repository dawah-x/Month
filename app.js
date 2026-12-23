// মাস — frontend logic (vanilla JS)
// এই ফ্রন্টএন্ড GitHub Pages (https://dawah-x.github.io/Month/) থেকে সার্ভ হয়;
// ডেটা/API থাকে Cloudflare Worker-এ (D1 সহ) — নিচের API_BASE ঠিকানায়।
const API_BASE = "https://month.ead123628.workers.dev";
const TOKEN_KEY = "month_token";
// প্রতিবার অ্যাপে ঢুকলে পাসওয়ার্ড লাগবে — টোকেন শুধু session-এ থাকে;
// পুরনো স্থায়ী টোকেন (localStorage) থাকলে মুছে দিন
try { localStorage.removeItem(TOKEN_KEY); } catch {}

// পরিবারের সব ইনকাম ও এক্সপেন্স সেকশন + ক্যাটাগরি
const TAXONOMY = {
  income: {
    "আয়ের উৎস": ["ব্যবসা", "ধার", "অন্যান্য উৎস"],
  },
  expense: {
    "খাদ্য": ["বাজার/কাঁচামাল", "রান্না", "বাইরে খাওয়া", "চা/নাস্তা", "দুধ/ডিম/মাংস", "ফলমূল"],
    "বাসা/আবাসন": ["বাড়ি ভাড়া", "বিদ্যুৎ", "গ্যাস", "পানি", "ইন্টারনেট", "কেবল/টিভি", "বাসা রক্ষণাবেক্ষণ"],
    "যাতায়াত": ["ফুয়েল/পেট্রোল", "সিএনজি/রিক্সা/উবার", "বাস/ট্রেন", "পার্কিং", "গাড়ি মেইনটেন্যান্স"],
    "স্বাস্থ্য": ["ডাক্তার", "ওষুধ", "হাসপাতাল", "স্বাস্থ্য বীমা"],
    "শিক্ষা": ["স্কুল/কলেজ ফি", "টিউশন", "বই/খাতা", "কোচিং"],
    "পরিবার/শিশু": ["বাচ্চাদের জিনিস", "ডে-কেয়ার", "পার্টি/উপহার"],
    "পোশাক": ["জামা-কাপড়", "জুতা", "অ্যাক্সেসরিজ"],
    "বিনোদন": ["মুভি/বাইরে", "গেম", "সাবস্ক্রিপশন", "ভ্রমণ"],
    "যোগাযোগ": ["মোবাইল রিচার্জ", "ফোন বিল"],
    "ধর্ম/দান": ["যাকাত", "দান/সাদাকাহ", "মসজিদ/মন্দির"],
    "ঋণ": ["ঋণ পরিশোধ", "কিস্তি", "ধার দেওয়া"],
    "বিশেষ অনুষ্ঠান": ["ঈদ/পূজা", "জন্মদিন", "বিয়ে", "শোক/কন্ডোলেন্স"],
    "ব্যক্তিগত": ["পার্সোনাল কেয়ার", "সেলুন", "জিম"],
    "অন্যান্য": ["অন্যান্য খরচ"],
  },
};

const BN_MONTHS = ["জানুয়ারি", "ফেব্রুয়ারি", "মার্চ", "এপ্রিল", "মে", "জুন", "জুলাই", "আগস্ট", "সেপ্টেম্বর", "অক্টোবর", "নভেম্বর", "ডিসেম্বর"];
const PALETTE = ["#6366f1", "#0ea5e9", "#10b981", "#f59e0b", "#ef4444", "#8b5cf6", "#ec4899", "#14b8a6", "#f97316", "#64748b", "#84cc16", "#06b6d4", "#eab308", "#f43f5e"];

const SECTION_ICONS = {
  "আয়ের উৎস": "💰", "খাদ্য": "🍚", "বাসা/আবাসন": "🏠", "যাতায়াত": "🚌",
  "স্বাস্থ্য": "💊", "শিক্ষা": "📚", "পরিবার/শিশু": "👨‍👩‍👧", "পোশাক": "👕",
  "বিনোদন": "🎬", "যোগাযোগ": "📱", "ধর্ম/দান": "🕌", "ঋণ": "💳",
  "বিশেষ অনুষ্ঠান": "🎉", "ব্যক্তিগত": "🧴", "অন্যান্য": "📦",
};
function secIcon(s) { return SECTION_ICONS[s] || "•"; }

const $ = (s) => document.querySelector(s);
const state = {
  rangeFrom: "", rangeTo: "", preset: "month",
  filterType: "", filterSection: "", search: "", editing: null, filterPerson: "",
  lastSummary: null,
  lastRows: [],
  recentRows: [],
  budget: { total: 0, sections: {}, goal: 0 },
};
let diaryDate = todayStr();
let knownToday = todayStr();
let diaryFollowToday = true;

function toMonthKey(d) { return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`; }
function todayStr() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
// বাংলা সংখ্যা (০১২৩...) টগল — localStorage-এ মনে থাকে
let bnOn = false;
try { bnOn = localStorage.getItem("month_bn_num") === "1"; } catch {}
const BN_DIGITS = ["০", "১", "২", "৩", "৪", "৫", "৬", "৭", "৮", "৯"];
function bnNum(v) {
  const s = String(v);
  return bnOn ? s.replace(/[0-9]/g, (c) => BN_DIGITS[Number(c)]) : s;
}
function fmt(n) {
  const s = (Number(n) || 0).toLocaleString("en-IN", { maximumFractionDigits: 2 });
  return bnNum(s.startsWith("-") ? "-৳" + s.slice(1) : "৳" + s);
}
function fmtDateBn(iso) {
  const [y, m, d] = iso.split("-").map(Number);
  return `${bnNum(d)} ${BN_MONTHS[m - 1]} ${bnNum(y)}`;
}
function addDays(dateStr, delta) {
  const [y, m, d] = dateStr.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d + delta)).toISOString().slice(0, 10);
}
function weekdayBn(iso) {
  const [y, m, d] = iso.split("-").map(Number);
  return ["রবিবার", "সোমবার", "মঙ্গলবার", "বুধবার", "বৃহস্পতিবার", "শুক্রবার", "শনিবার"][new Date(y, m - 1, d).getDay()];
}
function dayLabel(iso) {
  const t = todayStr();
  if (iso === t) return "আজ";
  if (iso === addDays(t, -1)) return "গতকাল";
  return weekdayBn(iso);
}
function esc(s) {
  return String(s ?? "").replace(/[&<>"']/g, (c) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}
// বাংলা সংখ্যা/কমা/৳ সহ লিখলেও টাকার অংক পরিষ্কার করে (৫০০ → "500", ৳1,200.5 → "1200.5")
function cleanAmt(v) {
  let s = String(v ?? "").replace(/[০-৯]/g, (c) => String(BN_DIGITS.indexOf(c)));
  s = s.replace(/[^0-9.\-]/g, "");
  const firstDot = s.indexOf(".");
  if (firstDot >= 0) s = s.slice(0, firstDot + 1) + s.slice(firstDot + 1).replace(/\./g, "");
  if (s === "-" || s === ".") return "";
  return s;
}
function debounce(fn, ms = 250) { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; }
function buzz(ms = 8) { try { if (navigator.vibrate) navigator.vibrate(ms); } catch {} }
function toast(msg, type, action) {
  const t = $("#toast");
  t.textContent = "";
  const span = document.createElement("span");
  span.textContent = msg;
  t.appendChild(span);
  if (action) {
    const b = document.createElement("button");
    b.className = "toast-act";
    b.textContent = action.label;
    b.addEventListener("click", () => {
      t.classList.remove("show");
      clearTimeout(toast._timer);
      if (action.onClick) action.onClick();
    });
    t.appendChild(b);
  }
  t.className = "toast" + (type === "err" ? " err" : "") + " show";
  clearTimeout(toast._timer);
  toast._timer = setTimeout(() => t.classList.remove("show"), action ? (action.timeoutMs || 4200) : 2200);
}
function animateNum(el, to, format) {
  if (!el) return;
  const f = format || fmt;
  const dur = 550, t0 = performance.now();
  function step(t) {
    const p = Math.min((t - t0) / dur, 1);
    const e = 1 - Math.pow(1 - p, 3);
    el.textContent = f(to * e);
    if (p < 1) requestAnimationFrame(step);
  }
  requestAnimationFrame(step);
}

// ---------- theme (dark mode) ----------
function applyTheme(t) {
  document.documentElement.dataset.theme = t;
  try { localStorage.setItem("month_theme", t); } catch {}
  const b = $("#themeBtn");
  if (b) b.textContent = t === "dark" ? "☀️" : "🌙";
  const m = document.querySelector('meta[name="theme-color"]');
  if (m) m.content = t === "dark" ? "#0b1220" : "#4f46e5";
}
$("#themeBtn").addEventListener("click", () => {
  applyTheme(document.documentElement.dataset.theme === "dark" ? "light" : "dark");
  buzz(8);
});

// ---------- bottom sheets (confirm / budget) ----------
function openSheet(sel) {
  const el = $(sel);
  el._animSeq = (el._animSeq || 0) + 1;
  const seq = el._animSeq;
  el.hidden = false;
  requestAnimationFrame(() => { if (el._animSeq === seq) el.classList.add("show"); });
}
function closeSheet(sel) {
  const el = $(sel);
  el._animSeq = (el._animSeq || 0) + 1;
  const seq = el._animSeq;
  el.classList.remove("show");
  setTimeout(() => { if (el._animSeq === seq) el.hidden = true; }, 180);
}

let confirmResolver = null;
function askConfirm(text) {
  return new Promise((resolve) => {
    confirmResolver = resolve;
    $("#confirmText").textContent = text || "এটি চিরতরে মুছে যাবে।";
    openSheet("#confirmSheet");
  });
}
function resolveConfirm(v) {
  closeSheet("#confirmSheet");
  if (confirmResolver) { confirmResolver(v); confirmResolver = null; }
}
$("#confirmOk").addEventListener("click", () => resolveConfirm(true));
$("#confirmCancel").addEventListener("click", () => resolveConfirm(false));
$("#confirmSheet").addEventListener("click", (e) => { if (e.target.id === "confirmSheet") resolveConfirm(false); });
$("#budgetSheet").addEventListener("click", (e) => { if (e.target.id === "budgetSheet") closeSheet("#budgetSheet"); });
$("#budgetCancel").addEventListener("click", () => closeSheet("#budgetSheet"));

// Escape কী চাপলে খোলা শিট বন্ধ হবে
document.addEventListener("keydown", (e) => {
  if (e.key !== "Escape") return;
  const cs = $("#confirmSheet"), bs = $("#budgetSheet"), dr = $("#sideDrawer");
  if (cs && !cs.hidden) resolveConfirm(false);
  else if (bs && !bs.hidden) closeSheet("#budgetSheet");
  else if (dr && !dr.hidden) closeDrawer();
});

// ---------- সাইড মেনু (হ্যামবার্গার ☰) ----------
function syncDrawerActive(tab) {
  document.querySelectorAll(".drawer-item").forEach((it) =>
    it.classList.toggle("active", it.dataset.tab === tab));
}
let drawerSeq = 0;
function openDrawer() {
  const d = $("#sideDrawer"), b = $("#drawerBackdrop");
  if (!d) return;
  const seq = ++drawerSeq;
  d.hidden = false;
  if (b) b.hidden = false;
  const mb = $("#menuBtn");
  if (mb) { mb.classList.add("open"); mb.setAttribute("aria-expanded", "true"); }
  requestAnimationFrame(() => { if (seq === drawerSeq) { d.classList.add("show"); if (b) b.classList.add("show"); } });
}
function closeDrawer() {
  const d = $("#sideDrawer"), b = $("#drawerBackdrop");
  if (!d || d.hidden) return;
  const seq = ++drawerSeq;
  d.classList.remove("show");
  if (b) b.classList.remove("show");
  const mb = $("#menuBtn");
  if (mb) { mb.classList.remove("open"); mb.setAttribute("aria-expanded", "false"); }
  setTimeout(() => { if (seq === drawerSeq) { d.hidden = true; if (b) b.hidden = true; } }, 230);
}
$("#menuBtn").addEventListener("click", () => {
  const d = $("#sideDrawer");
  if (d && d.hidden) openDrawer(); else closeDrawer();
  buzz(8);
});
$("#drawerClose").addEventListener("click", closeDrawer);
$("#drawerBackdrop").addEventListener("click", closeDrawer);
document.querySelectorAll(".drawer-item").forEach((it) =>
  it.addEventListener("click", () => {
    closeDrawer();
    activateTab(it.dataset.tab);
  }));

// ---------- period (দিন / মাস / রেঞ্জ) ----------
function monthRangeOf(ym) {
  const [y, m] = ym.split("-").map(Number);
  const last = new Date(y, m, 0).getDate();
  const mm = String(m).padStart(2, "0");
  return { from: `${y}-${mm}-01`, to: `${y}-${mm}-${String(last).padStart(2, "0")}` };
}

function currentMonthKey(offset = 0) {
  const d = new Date();
  d.setMonth(d.getMonth() + offset);
  return toMonthKey(d);
}

function rangeParams() {
  const p = new URLSearchParams();
  if (state.rangeFrom) p.set("from", state.rangeFrom);
  if (state.rangeTo) p.set("to", state.rangeTo);
  return p;
}

function periodLabelText() {
  const f = state.rangeFrom, t = state.rangeTo;
  if (!f && !t) return "সব হিসাব";
  if (f && f === t) return fmtDateBn(f) + " এর হিসাব";
  if (f && t && f.slice(0, 7) === t.slice(0, 7) && f.slice(8) === "01" && monthRangeOf(f.slice(0, 7)).to === t)
    return `${BN_MONTHS[Number(f.slice(5, 7)) - 1]} ${bnNum(f.slice(0, 4))} এর হিসাব`;
  if (f && t) return `${fmtDateBn(f)} থেকে ${fmtDateBn(t)}`;
  return fmtDateBn(f || t);
}

function setRange(from, to, preset) {
  state.rangeFrom = from;
  state.rangeTo = to;
  state.preset = preset || "";
  const dp = $("#dayPicker"), mp = $("#monthPicker");
  if (dp) dp.value = from && from === to ? from : "";
  if (mp && from && to && from.slice(0, 7) === to.slice(0, 7)) mp.value = from.slice(0, 7);
  document.querySelectorAll(".pchip").forEach((c) =>
    c.classList.toggle("active", c.dataset.preset === state.preset));
  const lbl = $("#periodLabel");
  if (lbl) lbl.textContent = periodLabelText();
}

// ---------- API (Cloudflare Worker, Bearer token) ----------
function getToken() { try { return sessionStorage.getItem(TOKEN_KEY) || ""; } catch { return ""; } }

async function apiFetch(path, options = {}) {
  const headers = { ...(options.headers || {}) };
  const t = getToken();
  if (t) headers["Authorization"] = "Bearer " + t;
  const res = await fetch(API_BASE + path, { ...options, headers });
  if (res.status === 401) {
    try { sessionStorage.removeItem(TOKEN_KEY); } catch {}
    location.replace("./login.html");
    throw new Error("unauthorized");
  }
  return res;
}

// ---------- taxonomy helpers ----------
function sectionsFor(type) { return Object.keys(TAXONOMY[type]); }
function categoriesFor(type, section) { return TAXONOMY[type][section] || []; }
function fillSections(type, selected) {
  const sel = $("#section"); sel.innerHTML = "";
  sectionsFor(type).forEach((s) => {
    const o = document.createElement("option"); o.value = s; o.textContent = `${secIcon(s)} ${s}`;
    if (s === selected) o.selected = true; sel.appendChild(o);
  });
  fillCategories(type, sel.value);
}
function fillCategories(type, section, selected) {
  const sel = $("#category"); sel.innerHTML = "";
  const cats = categoriesFor(type, section);
  const list = selected && !cats.includes(selected) ? [...cats, selected] : cats;
  list.forEach((c) => {
    const o = document.createElement("option"); o.value = c; o.textContent = c;
    if (c === selected) o.selected = true; sel.appendChild(o);
  });
}

// ---------- data ----------
async function loadOpeningTotal() {
  const el = $("#openingTotal");
  if (!el) return;
  try {
    const rows = await (await apiFetch(`/api/transactions?note=${encodeURIComponent("আগের সঞ্চয়")}`)).json();
    const list = (Array.isArray(rows) ? rows : []).filter(
      (r) => r.type === "income" && (r.note || "").trim() === "আগের সঞ্চয়"
    );
    const total = list.reduce((s, r) => s + Number(r.amount || 0), 0);
    el.textContent = list.length
      ? `এখন পর্যন্ত আগের সঞ্চয় হিসেবে যোগ করা আছে: ${fmt(total)} (${bnNum(list.length)} বার)`
      : "";
  } catch { /* ignore */ }
}

async function loadAll() {
  await Promise.all([
    loadSummary(), loadTrend(), loadTransactions(),
    loadToday(), loadTodayMenu(), loadSettings(), loadSales(), loadLoans(), loadPeriodBazar(), loadBazarHistory(), loadRecentMeals(), loadRecentTxns(),
  ]);
  renderBudget();
  await loadCompare();
  if (state.lastSummary) renderDonut(state.lastSummary.bySection || []);
  loadOpeningTotal();
}

async function loadSummary() {
  try {
    const s = await (await apiFetch(`/api/summary?${rangeParams()}`)).json();
    state.lastSummary = s;
    animateNum($("#sumBalance"), s.balance);
    animateNum($("#sumIncome"), s.income);
    animateNum($("#sumExpense"), s.expense);
    animateNum($("#sumRate"), s.savingsRate, (v) => bnNum(Math.round(v)) + "%");
    renderDonut(s.bySection || []);
    renderIncomeCats(s.incomeByCategory || []);
    renderExpenseCats(s.expenseByCategory || []);
    renderDaily((s.byDay || []).slice(0, 31));
  } catch (e) { console.error(e); }
}

async function loadToday() {
  try {
    const t = todayStr();
    const tl = $("#todayLabel");
    if (tl) tl.textContent = `· ${weekdayBn(t)}, ${fmtDateBn(t)}`;
    const s = await (await apiFetch(`/api/summary?from=${t}&to=${t}`)).json();
    $("#todayIncome").textContent = fmt(s.income);
    $("#todayExpense").textContent = fmt(s.expense);
    const netEl = $("#todayNet");
    const net = s.balance;
    netEl.textContent = (net >= 0 ? "+" : "-") + fmt(Math.abs(net)).slice(1);
    netEl.className = net >= 0 ? "amt-income" : "amt-expense";
    try {
      const b = await (await apiFetch(`/api/bazar?date=${t}`)).json();
      $("#todayBazar").textContent = fmt(b.total || 0);
    } catch {}
  } catch (e) { console.error(e); }
}

async function loadTodayMenu() {
  try {
    const t = todayStr();
    const m = await (await apiFetch(`/api/meals?date=${t}`)).json();
    const el = $("#todayMenu");
    const lines = [["🌅 সকাল", m.breakfast], ["☀️ দুপুর", m.lunch], ["🌙 রাত", m.dinner]]
      .filter(([, v]) => v && String(v).trim());
    const extras = (m.extras || []).length;
    if (!lines.length && !extras) {
      el.innerHTML = '<p class="empty">আজকের মেনু লেখা হয়নি — ডায়েরি থেকে লিখুন</p>';
      return;
    }
    el.innerHTML =
      lines.map(([k, v]) => `<div class="menu-line"><span>${k}</span><span>${esc(v)}</span></div>`).join("") +
      (extras ? `<div class="menu-line"><span>🍳 অতিরিক্ত</span><span>${bnNum(extras)}টি রান্না</span></div>` : "");
  } catch (e) { console.error(e); }
}

// আগের সমান সময়কালের রেঞ্জ (পূর্ণ মাস হলে আগের ক্যালেন্ডার মাস)
function prevRangeFor(from, to) {
  if (from.slice(8) === "01" && monthRangeOf(from.slice(0, 7)).to === to) {
    const [y, m] = from.slice(0, 7).split("-").map(Number);
    const pm = new Date(Date.UTC(y, m - 2, 1));
    return monthRangeOf(pm.toISOString().slice(0, 7));
  }
  const len = Math.round((Date.parse(to) - Date.parse(from)) / 86400000) + 1;
  const pTo = addDays(from, -1);
  return { from: addDays(pTo, -(len - 1)), to: pTo };
}

async function loadCompare() {
  const el = $("#compareStrip");
  if (!el) return;
  if (!state.rangeFrom || !state.rangeTo || !state.lastSummary) { el.hidden = true; return; }
  try {
    const pr = prevRangeFor(state.rangeFrom, state.rangeTo);
    const prev = await (await apiFetch(`/api/summary?from=${pr.from}&to=${pr.to}`)).json();
    const cur = state.lastSummary;
    const arrow = (v) => (v > 0 ? "▲" : v < 0 ? "▼" : "—");
    const chip = (label, v, goodWhenUp) => {
      const cls = v === 0 ? "" : (v > 0) === goodWhenUp ? "cmp-good" : "cmp-bad";
      return `<span class="cmp-chip ${cls}">${label} ${arrow(v)} ${fmt(Math.abs(v))}</span>`;
    };
    el.innerHTML = `<span class="cmp-title">আগের সমান সময়ের তুলনায়</span>` +
      chip("আয়", cur.income - prev.income, true) +
      chip("খরচ", cur.expense - prev.expense, false) +
      chip("নেট", cur.balance - prev.balance, true);
    el.hidden = false;
    renderInsights(cur, prev);
  } catch (e) { el.hidden = true; const il = $("#insightLine"); if (il) il.hidden = true; }
}

async function loadSettings() {
  try {
    const d = await (await apiFetch("/api/settings")).json();
    state.budget.total = Number(d.monthly_budget || 0) || 0;
    state.budget.goal = Number(d.savings_goal || 0) || 0;
    try { state.budget.sections = JSON.parse(d.section_budgets || "{}") || {}; }
    catch { state.budget.sections = {}; }
  } catch (e) { console.error(e); }
}

async function loadTrend() {
  try {
    const data = await (await apiFetch("/api/trend?months=6")).json();
    renderTrend(data);
  } catch (e) { console.error(e); }
}

async function loadTransactions() {
  const p = rangeParams();
  if (state.filterType) p.set("type", state.filterType);
  if (state.filterSection) p.set("section", state.filterSection);
  if (state.filterPerson) p.set("person", state.filterPerson);
  try {
    let rows = await (await apiFetch(`/api/transactions?${p}`)).json();
    if (state.search) {
      const q = state.search.toLowerCase();
      const qn = q.replace(/[০-৯]/g, (c) => String(BN_DIGITS.indexOf(c)));
      rows = rows.filter((r) =>
        (r.section || "").toLowerCase().includes(q) ||
        (r.category || "").toLowerCase().includes(q) ||
        (r.note || "").toLowerCase().includes(q) ||
        String(r.amount).includes(q) || String(r.amount).includes(qn));
    }
    state.lastRows = rows;
    syncPersonLists(rows);
    renderGrouped(rows);
  } catch (e) { console.error(e); }
}

async function loadRecentTxns() {
  try {
    const rows = await (await apiFetch("/api/transactions?limit=5")).json();
    const el = $("#recentTxns");
    if (!el) return;
    state.recentRows = Array.isArray(rows) ? rows : [];
    if (!state.recentRows.length) { el.innerHTML = '<p class="empty">এখনো কোনো এন্ট্রি যোগ হয়নি</p>'; return; }
    el.innerHTML = state.recentRows.map(recentRowHtml).join("");
  } catch (e) { console.error(e); }
}

function recentRowHtml(r) {
  const inc = r.type === "income";
  return `<div class="mini-row">
    <span class="recent-txn-main"><b>${esc(r.category) || "—"}</b><br><span class="row-sec">${r.section ? `${secIcon(r.section)} ${esc(r.section)}` : "—"} · ${esc(fmtDateBn(r.txn_date))}${r.note ? ` · ${esc(r.note)}` : ""}${r.person ? ` · 👤 ${esc(r.person)}` : ""}</span></span>
    <span><b class="${inc ? "amt-income" : "amt-expense"}">${inc ? "+" : "-"}${fmt(r.amount).slice(1)}</b> <button class="repeat-btn" data-recent-repeat="${r.id}" title="এক ট্যাপে আবার যোগ করুন" aria-label="আবার যোগ করুন">↻</button> <button class="del-btn" data-recent-del="${r.id}" title="এন্ট্রি বাতিল করুন" aria-label="বাতিল করুন">✕</button></span>
  </div>`;
}

// ---------- diary data ----------
async function loadDiaryDay() {
  try {
    const m = await (await apiFetch(`/api/meals?date=${diaryDate}`)).json();
    $("#mealBreakfast").value = m.breakfast || "";
    $("#mealLunch").value = m.lunch || "";
    $("#mealDinner").value = m.dinner || "";
    renderExtras(m.extras || []);
  } catch (e) { console.error(e); }
  await loadBazarDay();
  await loadShopping();
}

function renderExtras(extras) {
  const el = $("#extraList");
  if (!extras.length) { el.innerHTML = '<p class="empty">কোনো অতিরিক্ত রান্না নেই</p>'; return; }
  el.innerHTML = extras.map((x) =>
    `<div class="mini-row"><span>🍳 ${esc(x.title)}${x.note ? ` <span class="row-sec">${esc(x.note)}</span>` : ""}</span><button class="del-btn" data-extra-del="${x.id}" title="মুছুন">✕</button></div>`).join("");
}

async function loadShopping() {
  try {
    const s = await (await apiFetch(`/api/shopping?date=${diaryDate}`)).json();
    renderShopping(s && typeof s === "object" ? s : {});
  } catch (e) { console.error(e); }
}

function shopRowHtml(i) {
  const done = Number(i.done) === 1;
  const added = Number(i.transferred) === 1;
  return `<div class="shop-row${done && !added ? " done" : ""}${added ? " added" : ""}">
    <input type="checkbox" class="shop-check" data-shop-done="${i.id}" ${done ? "checked" : ""} ${added ? "disabled" : ""} aria-label="কেনা হয়েছে" />
    <span class="shop-name">${esc(i.item)}${i.qty ? ` <span class="row-sec">× ${esc(i.qty)}</span>` : ""}${added ? ' <span class="shop-added">খরচে ✓</span>' : ""}</span>
    <input type="text" class="shop-price" inputmode="decimal" placeholder="৳" value="${Number(i.price) > 0 ? i.price : ""}" data-shop-price="${i.id}" ${added ? "disabled" : ""} aria-label="দাম" />
    <button class="del-btn" data-shop-del="${i.id}" title="মুছুন" aria-label="মুছুন">✕</button>
  </div>`;
}

function renderShopping(s) {
  state.lastShopping = s;
  const el = $("#shopList");
  if (!el) return;
  const items = Array.isArray(s.items) ? s.items : [];
  $("#shopTotal").textContent = fmt(s.ready_total || 0);
  if (!items.length) el.innerHTML = '<p class="empty">এখনো কোনো কেনাকাটার লিস্ট নেই — নিচে জিনিস যোগ করুন</p>';
  else el.innerHTML = items.map(shopRowHtml).join("");
  const prog = $("#shopProgress");
  if (prog) {
    const bought = items.filter((i) => Number(i.done) === 1 && Number(i.transferred) !== 1).length;
    const added = items.filter((i) => Number(i.transferred) === 1).length;
    const left = Math.max(items.length - bought - added, 0);
    prog.hidden = !items.length;
    const bar = $("#shopProgressBar");
    if (bar) bar.style.width = items.length ? `${((bought + added) / items.length) * 100}%` : "0%";
    const pt = $("#shopProgressText");
    if (pt) pt.textContent = items.length
      ? `☑ ${bnNum(bought)}টি কেনা হয়েছে · ${bnNum(added)}টি খরচে গেছে · ${bnNum(left)}টি বাকি · ${bnNum(Math.round(((bought + added) / items.length) * 100))}% সম্পন্ন`
      : "";
    const sc = $("#shopCount");
    if (sc) sc.textContent = items.length ? `${bnNum(items.length)}টি জিনিসের লিস্ট · ${bnNum(left)}টি কেনা বাকি` : "";
    const ad = $("#shopAllDone");
    if (ad) {
      const allDone = items.length > 0 && left === 0;
      ad.hidden = !allDone;
      if (allDone) ad.textContent = bought > 0
        ? "🎉 সব কেনা শেষ! নিচের বাটনে চাপ দিয়ে খরচে যোগ করুন"
        : "🎉 সব কেনা শেষ — খরচেও যোগ হয়ে গেছে ✓";
    }
  }
  const btn = $("#shopExpenseBtn");
  if (btn) {
    btn.disabled = !(Number(s.ready_total) > 0);
    btn.textContent = Number(s.ready_total) > 0
      ? `☑ কেনা জিনিস (${fmt(s.ready_total)}) খরচে যুক্ত করুন`
      : "☑ কেনা জিনিস খরচে যুক্ত করুন";
  }
  // v26: লক্ষ্য বাজেটের অগ্রগতি
  const tInp = $("#bazarTarget");
  if (tInp && !tInp.value) { try { const sv = localStorage.getItem("month_bazar_target"); if (sv) tInp.value = sv; } catch {} }
  const tTarget = tInp ? Number(cleanAmt(tInp.value) || 0) : 0;
  const tWrap = $("#bazarTargetBarWrap"), tBar = $("#bazarTargetBar"), tTxt = $("#bazarTargetText");
  if (tWrap && tBar && tTxt) {
    if (!(tTarget > 0)) { tWrap.hidden = true; tTxt.textContent = ""; }
    else {
      const spent = Number(s.ready_total || 0);
      const pct = Math.min(100, Math.round((spent / tTarget) * 100));
      tWrap.hidden = false;
      tBar.style.width = pct + "%";
      tBar.classList.toggle("over", spent > tTarget);
      tTxt.textContent = spent > tTarget
        ? `⚠️ লক্ষ্য ${fmt(tTarget)} ছাড়িয়ে ${fmt(spent - tTarget)} বেশি খরচ`
        : `🎯 লক্ষ্য ${fmt(tTarget)} · এখন ${fmt(spent)} (${bnNum(pct)}%)`;
    }
  }
}

async function loadBazarDay() {
  try {
    const b = await (await apiFetch(`/api/bazar?date=${diaryDate}`)).json();
    renderBazar(b);
  } catch (e) { console.error(e); }
}

function renderBazar(b) {
  const list = $("#bazarList");
  const items = b.items || [];
  $("#bazarTotal").textContent = fmt(b.total || 0);
  if (!items.length) list.innerHTML = '<p class="empty">এই দিনে কোনো বাজার করা হয়নি</p>';
  else list.innerHTML = items.map((i) =>
    `<div class="mini-row"><span>${esc(i.item)}${i.qty ? ` <span class="row-sec">× ${esc(i.qty)}</span>` : ""}</span><span><b>${fmt(i.price)}</b> <button class="del-btn" data-bazar-del="${i.id}" title="মুছুন">✕</button></span></div>`).join("");
  const btn = $("#bazarLinkBtn");
  if (b.linked_txn_id) {
    btn.textContent = "খরচের হিসাবে যোগ করা হয়েছে ✓";
    btn.disabled = true;
  } else {
    btn.textContent = `মোট ${fmt(b.total || 0)} টাকা খরচের হিসাবে যোগ করুন`;
    btn.disabled = !items.length;
  }
}

async function loadSales() {
  try {
    const rows = await (await apiFetch(`/api/sales?${rangeParams()}`)).json();
    renderSales(rows);
  } catch (e) { console.error(e); }
}

function renderSales(rows) {
  const el = $("#salesList");
  const total = rows.reduce((s, r) => s + Number(r.amount || 0), 0);
  $("#salesTotal").textContent = fmt(total);
  if (!rows.length) { el.innerHTML = '<p class="empty">এই সময়কালে কোনো বিক্রয় নেই</p>'; return; }
  el.innerHTML = rows.map((r) =>
    `<div class="mini-row"><span>${esc(r.item)}${r.buyer ? ` <span class="row-sec">→ ${esc(r.buyer)}</span>` : ""}<br><span class="row-sec">${esc(fmtDateBn(r.date))}</span></span><span><b class="amt-income">${fmt(r.amount)}</b> <button class="del-btn" data-sale-del="${r.id}" title="মুছুন">✕</button></span></div>`).join("");
}

function loanPaidOf(l) { return (l.payments || []).reduce((s, p) => s + Number(p.amount || 0), 0); }

async function loadLoans() {
  try {
    const data = await (await apiFetch("/api/loans")).json();
    renderLoans(Array.isArray(data) ? data : data.loans || []);
  } catch (e) { console.error(e); }
}

function renderLoans(loans) {
  const list = $("#loanList");
  if (!list) return;
  const enriched = loans.map((l) => {
    const paid = loanPaidOf(l);
    return { ...l, paid, remaining: Math.max(0, Math.round((Number(l.amount || 0) - paid) * 100) / 100) };
  });
  const tookDue = enriched.filter((l) => l.direction === "took").reduce((s, l) => s + l.remaining, 0);
  const gaveDue = enriched.filter((l) => l.direction === "gave").reduce((s, l) => s + l.remaining, 0);
  $("#loanTookTotal").textContent = fmt(tookDue);
  $("#loanGaveTotal").textContent = fmt(gaveDue);
  const loanBadge = $("#loanBadge");
  if (loanBadge) {
    const od = enriched.filter((l) => l.due_date && l.remaining > 0 && l.due_date < todayStr()).length;
    loanBadge.hidden = od === 0;
    loanBadge.textContent = bnNum(od);
  }
  renderDueLine(enriched);
  const people = [...new Set(enriched.map((l) => l.person).filter(Boolean))];
  const dl = $("#loanPeople");
  if (dl) dl.innerHTML = people.map((p) => `<option value="${esc(p)}"></option>`).join("");
  if (!enriched.length) { list.innerHTML = '<p class="empty">এখনো কোনো ধারের হিসাব নেই 🎉</p>'; return; }
  const sorted = [...enriched].sort((a, b) => (a.remaining > 0 ? 0 : 1) - (b.remaining > 0 ? 0 : 1));
  list.innerHTML = sorted.map((l) => {
    const settled = l.remaining <= 0;
    const isOverdue = !!l.due_date && !settled && l.due_date < todayStr();
    const pct = Number(l.amount) > 0 ? Math.min(100, Math.round((l.paid / Number(l.amount)) * 100)) : 100;
    const badge = l.direction === "took"
      ? '<span class="loan-badge took">ধার নিলাম</span>'
      : '<span class="loan-badge gave">ধার দিলাম</span>';
    const pays = (l.payments || []).map((p) =>
      `<div class="mini-row"><span>${esc(fmtDateBn(p.pay_date))} ${l.direction === "took" ? "শোধ দিলাম" : "ফেরত পেলাম"}</span><span><b>${fmt(p.amount)}</b> <button class="del-btn" data-pay-del="${p.id}" data-loan-id="${l.id}" title="এই শোধ মুছুন">✕</button></span></div>`
    ).join("");
    const payRow = settled ? "" : `<div class="bazar-add loan-pay-row">
        <input type="text" inputmode="decimal" data-pay-amt="${l.id}" placeholder="${l.direction === "took" ? "শোধের টাকা ৳" : "ফেরত পাওয়া টাকা ৳"}" />
        <button class="primary-btn sm" data-pay-btn="${l.id}">${l.direction === "took" ? "শোধ করুন" : "ফেরত পেলাম"}</button>
      </div><p class="form-msg"></p>`;
    return `<div class="loan-card${settled ? " settled" : ""}${isOverdue ? " overdue" : ""}">
      <div class="loan-head">
        <div><b>${esc(l.person)}</b>${badge}<br><span class="row-sec">${esc(fmtDateBn(l.loan_date))}${l.note ? " · " + esc(l.note) : ""}</span>${l.due_date ? `<br><span class="${isOverdue ? "loan-overdue" : "row-sec"}">⏰ মেয়াদ: ${esc(fmtDateBn(l.due_date))}${isOverdue ? " — মেয়াদ পেরিয়ে গেছে!" : ""}</span>` : ""}</div>
        <div class="loan-amounts">মূল ধার<br><b>${fmt(l.amount)}</b>${settled ? '<br><b class="done">শোধ হয়ে গেছে ✓</b>' : `<br>বাকি<br><b class="due">${fmt(l.remaining)}</b>`}</div>
        <button class="del-btn" data-loan-del="${l.id}" title="ধারের হিসাব মুছুন">✕</button>
      </div>
      <div class="loan-progress"><div class="loan-progress-fill" style="width:${pct}%"></div></div>
      ${l.paid > 0 ? `<div class="loan-paid-line">এখন পর্যন্ত ${l.direction === "took" ? "শোধ দিয়েছেন" : "ফেরত পেয়েছেন"}: ${fmt(l.paid)} (${bnNum(pct)}%)</div>` : ""}
      ${pays ? `<div class="loan-payments">${pays}</div>` : ""}
      ${payRow}
    </div>`;
  }).join("");
}

$("#loanAddBtn").addEventListener("click", async () => {
  const person = $("#loanPerson").value.trim();
  const direction = $("#loanDir").value;
  const amount = Number(cleanAmt($("#loanAmount").value) || 0);
  const loanDate = $("#loanDate").value;
  const note = $("#loanNote").value.trim();
  const dueDate = $("#loanDue").value || "";
  const msg = $("#loanMsg");
  if (!person) { msg.textContent = "কার নামে ধারের হিসাব লিখছেন?"; msg.className = "form-msg err"; return; }
  if (!(amount > 0)) { msg.textContent = "টাকার পরিমাণ লিখুন"; msg.className = "form-msg err"; return; }
  if (!loanDate) { msg.textContent = "তারিখ দিন"; msg.className = "form-msg err"; return; }
  try {
    const res = await apiFetch("/api/loans", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ person, direction, amount, loan_date: loanDate, note, due_date: dueDate || null }),
    });
    if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error || "add failed");
    $("#loanPerson").value = ""; $("#loanAmount").value = ""; $("#loanNote").value = ""; $("#loanDue").value = "";
    msg.textContent = "ধার যোগ হয়েছে ✓ — মূল হিসাব থেকে আলাদা ভাবে থাকবে";
    msg.className = "form-msg ok";
    toast("ধারের হিসাব যোগ হয়েছে ✓");
    buzz(15);
    await loadAll();
  } catch (err) {
    msg.textContent = err.message === "unauthorized" ? "" : "যোগ করা যায়নি";
    msg.className = "form-msg err";
  }
});

$("#loanList").addEventListener("click", async (e) => {
  const t = e.target;
  const payBtn = t.closest ? t.closest("[data-pay-btn]") : null;
  const payDel = t.closest ? t.closest("[data-pay-del]") : null;
  const loanDel = t.closest ? t.closest("[data-loan-del]") : null;
  if (payBtn) {
    const id = payBtn.dataset.payBtn;
    const card = payBtn.closest(".loan-card");
    const amtEl = card ? card.querySelector(`[data-pay-amt="${id}"]`) : null;
    const msg = card ? card.querySelector(".form-msg") : null;
    const amount = Number(cleanAmt(amtEl ? amtEl.value : "") || 0);
    if (!(amount > 0)) { if (msg) { msg.textContent = "শোধের টাকা লিখুন"; msg.className = "form-msg err"; } return; }
    try {
      const res = await apiFetch(`/api/loans/${id}/payments`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ amount, pay_date: todayStr() }),
      });
      if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error || "pay failed");
      toast("শোধের হিসাব যোগ হয়েছে ✓");
      buzz(15);
      await loadAll();
    } catch (err) {
      if (msg) {
        msg.textContent = err.message === "unauthorized" ? "" : (err.message && err.message !== "pay failed" ? err.message : "শোধ যোগ করা যায়নি");
        msg.className = "form-msg err";
      }
    }
    return;
  }
  if (payDel) {
    if (!(await askConfirm("এই শোধের এন্ট্রিটি মুছবেন? হিসাব থেকে শোধটি বাদ যাবে।"))) return;
    try {
      await apiFetch(`/api/loans/${payDel.dataset.loanId}/payments/${payDel.dataset.payDel}`, { method: "DELETE" });
      toast("শোধটি মোছা হয়েছে ✓");
      await loadAll();
    } catch (err) { if (err.message !== "unauthorized") toast("মোছা যায়নি", "err"); }
    return;
  }
  if (loanDel) {
    if (!(await askConfirm("এই ধারের পুরো হিসাব (সব শোধসহ) মুছে যাবে। নিশ্চিত?"))) return;
    try {
      await apiFetch(`/api/loans/${loanDel.dataset.loanDel}`, { method: "DELETE" });
      toast("ধারের হিসাব মোছা হয়েছে ✓");
      await loadAll();
    } catch (err) { if (err.message !== "unauthorized") toast("মোছা যায়নি", "err"); }
  }
});

async function loadPeriodBazar() {
  try {
    const rows = await (await apiFetch(`/api/bazar?${rangeParams()}`)).json();
    const el = $("#periodBazar");
    if (!el || !Array.isArray(rows)) return;
    const total = rows.reduce((s, r) => s + Number(r.price || 0), 0);
    el.textContent = `নির্বাচিত সময়ের বাজার: ${fmt(total)} (${bnNum(rows.length)}টি আইটেম)`;
  } catch (e) { console.error(e); }
}

async function loadBazarHistory() {
  try {
    const rows = await (await apiFetch(`/api/bazar?${rangeParams()}`)).json();
    const el = $("#bazarHistory");
    if (!el) return;
    if (!Array.isArray(rows) || !rows.length) { el.innerHTML = '<p class="empty">এই সময়কালে কোনো বাজার করা হয়নি</p>'; return; }
    const byDate = new Map();
    rows.forEach((r) => {
      if (!byDate.has(r.date)) byDate.set(r.date, []);
      byDate.get(r.date).push(r);
    });
    el.innerHTML = [...byDate.entries()].map(([date, items]) => {
      const tot = items.reduce((s, i) => s + Number(i.price || 0), 0);
      const lines = items.map((i) =>
        `<div class="mini-row hist-row"><span>${esc(i.item)}${i.qty ? ` <span class="row-sec">× ${esc(i.qty)}</span>` : ""}</span><b>${fmt(i.price)}</b></div>`).join("");
      return `<div class="hist-group"><div class="hist-head"><span>${esc(dayLabel(date))} · ${esc(fmtDateBn(date))}</span><b>${fmt(tot)}</b></div>${lines}</div>`;
    }).join("");
  } catch (e) { console.error(e); }
}

async function loadRecentMeals() {
  try {
    const rows = await (await apiFetch(`/api/meals?${rangeParams()}`)).json();
    const el = $("#recentMeals");
    const filled = (Array.isArray(rows) ? rows : []).filter((r) => r.breakfast || r.lunch || r.dinner || Number(r.extras_count || 0) > 0);
    if (!filled.length) { el.innerHTML = '<p class="empty">এই সময়কালে কোনো মেনু লেখা হয়নি</p>'; return; }
    el.innerHTML = filled.map((r) => {
      const parts = [];
      if (r.breakfast) parts.push("সকাল: " + r.breakfast);
      if (r.lunch) parts.push("দুপুর: " + r.lunch);
      if (r.dinner) parts.push("রাত: " + r.dinner);
      if (Number(r.extras_count || 0) > 0) parts.push(`🍳 ${bnNum(r.extras_count)}টি অতিরিক্ত রান্না`);
      return `<button class="recent-row" data-meal-date="${esc(r.date)}"><span class="recent-date">${esc(dayLabel(r.date))} · ${esc(fmtDateBn(r.date))}</span><span class="recent-text">${esc(parts.join(" · "))}</span></button>`;
    }).join("");
  } catch (e) { console.error(e); }
}

// ---------- render ----------
function renderDonut(rows) {
  const el = $("#donutWrap");
  if (!el) return;
  if (!rows.length) { el.innerHTML = '<p class="empty">কোনো খরচ নেই</p>'; return; }
  const total = rows.reduce((s, r) => s + Number(r.total), 0) || 1;
  const R = 70, C = 2 * Math.PI * R, cx = 90, cy = 90;
  let off = 0, seg = "";
  rows.forEach((r, i) => {
    const len = (Number(r.total) / total) * C;
    const color = PALETTE[i % PALETTE.length];
    seg += `<circle cx="${cx}" cy="${cy}" r="${R}" fill="none" stroke="${color}" stroke-width="22" stroke-dasharray="${Math.max(len - 1.5, 0)} ${C - len + 1.5}" stroke-dashoffset="${-off}" transform="rotate(-90 ${cx} ${cy})"/>`;
    off += len;
  });
  const legend = rows.map((r, i) => {
    const pct = Math.round((Number(r.total) / total) * 100);
    const b = Number(state.budget.sections[r.section] || 0);
    const over = b > 0 && Number(r.total) > b;
    const warn = b > 0 && !over && Number(r.total) >= b * 0.9;
    return `<div class="legend-row">
      <span class="dot" style="background:${PALETTE[i % PALETTE.length]}"></span>
      <span class="legend-name">${secIcon(r.section)} ${esc(r.section)}</span>
      <span class="legend-pct ${over ? "over" : warn ? "warn" : ""}">${bnNum(pct)}%</span>
      <span class="legend-amt">${fmt(r.total)}${b > 0 ? ` <span class="legend-budget">/ ${fmt(b)}</span>` : ""}</span>
    </div>`;
  }).join("");
  el.innerHTML = `
    <svg viewBox="0 0 180 180" class="donut" role="img" aria-label="সেকশন ওয়াইজ খরচের চার্ট">
      ${seg}
      <text x="50%" y="47%" text-anchor="middle" class="donut-num" ${fmt(total).length > 9 ? 'textLength="112" lengthAdjust="spacingAndGlyphs"' : ""}>${fmt(total)}</text>
      <text x="50%" y="58%" text-anchor="middle" class="donut-lbl">মোট খরচ</text>
    </svg>
    <div class="donut-legend">${legend}</div>`;
}

function renderBudget() {
  renderGoalRing();
  const body = $("#budgetBody");
  if (!body) return;
  const total = state.budget.total || 0;
  const secs = state.budget.sections || {};
  const keys = Object.keys(secs).filter((k) => Number(secs[k]) > 0);
  if (!total && !keys.length && !state.budget.goal) {
    body.innerHTML = '<p class="empty">বাজেট সেট করা নেই — "সেট করুন"-এ চাপ দিয়ে মাসের বাজেট ঠিক করুন।</p>';
    return;
  }
  const spend = state.lastSummary ? Number(state.lastSummary.expense || 0) : 0;
  const bySec = {};
  (state.lastSummary?.bySection || []).forEach((r) => { bySec[r.section] = Number(r.total); });
  let html = "";
  if (total > 0) {
    const pct = Math.min((spend / total) * 100, 100);
    const over = spend > total;
    html += `<div class="budget-total-row">
        <span>খরচ <b>${fmt(spend)}</b> / বাজেট ${fmt(total)}</span>
        <span class="${over ? "amt-expense" : "amt-income"}"><b>${bnNum(Math.round((spend / total) * 100))}%</b>${over ? " · বেশি খরচ!" : ""}</span>
      </div>
      <div class="budget-bar"><div class="budget-fill ${over ? "over" : spend / total >= 0.9 ? "warn" : ""}" style="width:${pct}%"></div></div>`;
  }
  if (total > 0 && state.rangeFrom === monthRangeOf(currentMonthKey(0)).from) {
    const now = new Date();
    const daysLeft = Math.max(new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate() - now.getDate() + 1, 1);
    const perDay = Math.max(total - spend, 0) / daysLeft;
    html += `<p class="budget-hint">📅 মাস শেষ হতে ${bnNum(daysLeft)} দিন বাকি — প্রতিদিন গড়ে <b>${fmt(perDay)}</b> খরচ করা যাবে</p>`;
  }
  const goal = Number(state.budget.goal || 0);
  if (goal > 0 && state.lastSummary) {
    const saved = Number(state.lastSummary.balance || 0);
    const gpct = Math.max(Math.min((saved / goal) * 100, 100), 0);
    const done = saved >= goal;
    html += `<div class="budget-total-row" style="margin-top:12px">
        <span>🎯 সঞ্চয় <b>${fmt(saved)}</b> / লক্ষ্য ${fmt(goal)}</span>
        <span class="${done ? "amt-income" : ""}"><b>${bnNum(Math.round((saved / goal) * 100))}%</b>${done ? " · লক্ষ্য পূরণ! 🎉" : ` · আরও ${fmt(goal - saved)} বাকি`}</span>
      </div>
      <div class="budget-bar"><div class="budget-fill ${done ? "goal-done" : ""}" style="width:${gpct}%"></div></div>`;
  }
  if (keys.length) {
    html += '<div class="budget-sec-list">' + keys.map((k) => {
      const s = bySec[k] || 0, b = Number(secs[k]);
      const p = Math.min((s / b) * 100, 100);
      const over = s > b;
      return `<div class="budget-sec-row">
        <span class="legend-name">${secIcon(k)} ${esc(k)}</span>
        <div class="budget-bar sm"><div class="budget-fill ${over ? "over" : s / b >= 0.9 ? "warn" : ""}" style="width:${p}%"></div></div>
        <span class="legend-amt">${fmt(s)} / ${fmt(b)}</span>
      </div>`;
    }).join("") + "</div>";
  }
  body.innerHTML = html;
}

function renderIncomeCats(rows) {
  const el = $("#incomeCats");
  if (!rows.length) { el.innerHTML = '<p class="empty">কোনো আয় নেই</p>'; return; }
  el.innerHTML = rows.map((r) =>
    `<span class="chip">${esc(r.category)}<span class="c-amt">${fmt(r.total)}</span></span>`).join("");
}

function renderExpenseCats(rows) {
  const el = $("#expenseCats");
  if (!el) return;
  if (!rows.length) { el.innerHTML = '<p class="empty">কোনো খরচ নেই</p>'; return; }
  const top = rows.slice(0, 5);
  const max = Number(top[0].total) || 1;
  el.innerHTML = top.map((r) => `
    <div class="topcat-row">
      <span class="legend-name">${secIcon(r.section)} ${esc(r.category)}</span>
      <div class="budget-bar sm"><div class="budget-fill over" style="width:${(Number(r.total) / max) * 100}%"></div></div>
      <span class="legend-amt">${fmt(r.total)}</span>
    </div>`).join("");
}

function renderTrend(data) {
  const el = $("#trend");
  if (!data.length) { el.innerHTML = '<p class="empty">কোনো ডেটা নেই</p>'; return; }
  const max = Math.max(...data.flatMap((d) => [d.income, d.expense]), 1);
  el.innerHTML = data.map((d) => `
    <div class="trend-col">
      <div class="trend-bars">
        <div class="trend-bar inc" style="height:${(d.income / max) * 80}px" title="আয় ${fmt(d.income)}"></div>
        <div class="trend-bar exp" style="height:${(d.expense / max) * 80}px" title="খরচ ${fmt(d.expense)}"></div>
      </div>
      <div class="trend-m">${bnNum(d.month.slice(2))}</div>
    </div>`).join("");
}

function renderDaily(days) {
  const el = $("#dailyChart");
  const sub = $("#dailySub");
  const avgExp = days.length ? Math.round(days.reduce((s, d) => s + Number(d.expense || 0), 0) / days.length) : 0;
  if (sub) sub.textContent = days.length ? `নির্বাচিত সময়কালের শেষ ${bnNum(days.length)} দিনের প্রতিদিনের আয়-খরচ · গড় দৈনিক খরচ ${fmt(avgExp)}` : "নির্বাচিত সময়কালের প্রতিদিনের আয়-খরচ";
  if (!days.length) { el.innerHTML = '<p class="empty">কোনো রেকর্ড নেই</p>'; return; }
  const max = Math.max(...days.flatMap((d) => [d.income, d.expense]), 1);
  el.innerHTML = days.map((d) => `
    <div class="day-row">
      <div class="day-label">${bnNum(d.txn_date.slice(5))}</div>
      <div class="bars2">
        <div class="bar-track2"><div class="bar-fill inc" style="width:${(d.income / max) * 100}%"></div></div>
        <div class="bar-track2"><div class="bar-fill exp" style="width:${(d.expense / max) * 100}%"></div></div>
        <div class="day-total">আয় ${fmt(d.income)} · খরচ ${fmt(d.expense)}</div>
      </div>
    </div>`).join("");
}

function rowHtml(r) {
  const inc = r.type === "income";
  const sign = inc ? "+" : "-";
  return `<div class="txn-row" data-id="${r.id}">
    <span class="txn-ico ${inc ? "inc" : "exp"}">${inc ? "↙" : "↗"}</span>
    <div class="txn-main">
      <div class="txn-cat">${esc(r.category) || "—"}</div>
      <div class="txn-meta">${r.section ? `${secIcon(r.section)} ${esc(r.section)}` : "—"}${r.note ? ` · ${esc(r.note)}` : ""}${r.person ? ` · 👤 ${esc(r.person)}` : ""}</div>
    </div>
    <div class="txn-side">
      <div class="txn-amt ${inc ? "amt-income" : "amt-expense"}">${sign}${fmt(r.amount).slice(1)}</div>
      <div class="txn-actions">
        <button class="repeat-btn" data-repeat="${r.id}" title="এক ট্যাপে আবার যোগ করুন" aria-label="আবার যোগ করুন">↻</button>
        <button class="edit-btn" data-edit="${r.id}" title="এডিট" aria-label="এডিট">✎</button>
        <button class="del-btn" data-del="${r.id}" title="মুছুন" aria-label="মুছুন">✕</button>
      </div>
    </div>
  </div>`;
}

// প্রতিদিন আলাদা গ্রুপে লিস্ট (দিনের হেডারে ওই দিনের আয়/খরচ/নেট)
function renderGrouped(rows) {
  const wrap = $("#txnList");
  if (!rows.length) {
    wrap.innerHTML = '<p class="empty">কোনো রেকর্ড নেই</p>';
    $("#countLine").textContent = "";
    const ls0 = $("#listSub");
    if (ls0) ls0.textContent = `${periodLabelText()} · কোনো লেনদেন নেই`;
    return;
  }
  const groups = new Map();
  rows.forEach((r) => {
    if (!groups.has(r.txn_date)) groups.set(r.txn_date, []);
    groups.get(r.txn_date).push(r);
  });
  let html = "";
  groups.forEach((items, date) => {
    let inc = 0, exp = 0;
    items.forEach((i) => { if (i.type === "income") inc += Number(i.amount); else exp += Number(i.amount); });
    const net = inc - exp;
    html += `<div class="day-group">
      <div class="day-head">
        <span class="day-title">${esc(dayLabel(date))}, ${esc(fmtDateBn(date))}</span>
        <span class="day-nums">আয় <span class="amt-income">${fmt(inc)}</span> · খরচ <span class="amt-expense">${fmt(exp)}</span> · নেট <span class="${net >= 0 ? "amt-income" : "amt-expense"}">${net >= 0 ? "+" : "-"}${fmt(Math.abs(net)).slice(1)}</span></span>
      </div>
      ${items.map(rowHtml).join("")}
    </div>`;
  });
  wrap.innerHTML = html;
  $("#countLine").textContent = `মোট ${bnNum(rows.length)} টি লেনদেন · ${bnNum(groups.size)} দিন`;
  const ls = $("#listSub");
  if (ls) ls.textContent = `${periodLabelText()} · মোট ${bnNum(rows.length)}টি লেনদেন (${bnNum(groups.size)} দিন)`;
}

// ---------- events ----------
function activateTab(tab) {
  document.querySelectorAll(".tab").forEach((x) => x.classList.remove("active"));
  const sec = $("#tab-" + tab);
  if (sec) sec.classList.add("active");
  syncDrawerActive(tab);
  buzz(5);
  if (tab === "diary") { loadDiaryDay(); loadRecentMeals(); loadBazarHistory(); loadPeriodBazar(); }
  if (tab === "bazar") { syncDateUIs(); loadBazarDay(); loadShopping(); loadBazarHistory(); loadPeriodBazar(); }
  if (tab === "loans") loadLoans();
  if (tab === "list") loadTrash();
}

document.querySelectorAll('input[name="type"]').forEach((r) => r.addEventListener("change", (e) => fillSections(e.target.value)));
$("#section").addEventListener("change", (e) => fillCategories($('input[name="type"]:checked').value, e.target.value));

$("#txnForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const msg = $("#formMsg"); msg.textContent = ""; msg.className = "form-msg";
  const payload = {
    type: $('input[name="type"]:checked').value,
    section: $("#section").value,
    category: $("#category").value,
    amount: cleanAmt($("#amount").value),
    note: $("#note").value,
    person: $("#txnPerson").value.trim(),
    txn_date: $("#txn_date").value,
  };
  const btn = $("#submitBtn");
  const origLabel = state.editing ? "আপডেট করুন" : "সেভ করুন";
  btn.disabled = true; btn.textContent = "সেভ হচ্ছে…";
  try {
    const url = state.editing ? `/api/transactions/${state.editing}` : "/api/transactions";
    const method = state.editing ? "PUT" : "POST";
    const res = await apiFetch(url, {
      method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload),
    });
    const created = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(created.error || "সেভ ব্যর্থ");
    const wasEditing = !!state.editing;
    msg.textContent = wasEditing ? "আপডেট হয়েছে ✓" : "সফলভাবে সেভ হয়েছে ✓";
    msg.className = "form-msg ok";
    buzz(15);
    if (!state.editing) {
      try {
        localStorage.setItem("month_last_entry", JSON.stringify({
          type: payload.type, section: payload.section, category: payload.category,
        }));
        rememberPerson(payload.person);
      } catch {}
    }
    const stayForm = $("#stayForm") && $("#stayForm").checked && !wasEditing;
    resetForm();
    await loadAll();
    if (stayForm) {
      const sf = $("#stayForm"); if (sf) sf.checked = true;
      setTimeout(() => { const a = $("#amount"); if (a) a.focus(); }, 60);
    } else {
      activateTab("dashboard");
    }
    if (!wasEditing && created && created.id) {
      const newId = created.id;
      toast("এন্ট্রি যোগ হয়েছে ✓", "", {
        label: "🚫 বাতিল করুন",
        timeoutMs: 8000,
        onClick: async () => {
          try {
            const dr = await apiFetch(`/api/transactions/${newId}`, { method: "DELETE" });
            if (dr.ok) { toast("ভুল এন্ট্রি বাতিল করা হয়েছে ✓"); buzz(20); await loadAll(); }
            else toast("বাতিল করা যায়নি", "err");
          } catch { /* 401 handled by apiFetch redirect */ }
        },
      });
    }
  } catch (err) {
    if (isNetErr(err) && !state.editing) {
      enqueueTxn(payload);
      msg.textContent = "📴 নেট নেই — এন্ট্রিটি সিঙ্ক-কিউতে রাখা হয়েছে ✓ নেট এলেই অটো-সেভ হবে";
      msg.className = "form-msg err";
      toast("অফলাইনে এন্ট্রি রাখা হয়েছে — পরে সিঙ্ক হবে", "err");
    } else {
      msg.textContent = err.message === "unauthorized" ? "" : (isNetErr(err) ? "ইন্টারনেট সংযোগ নেই — আবার চেষ্টা করুন" : err.message);
      msg.className = "form-msg err";
    }
  } finally { btn.disabled = false; btn.textContent = origLabel; }
});

$("#cancelEdit").addEventListener("click", resetForm);

function resetForm() {
  state.editing = null;
  $("#editId").value = "";
  $("#formTitle").textContent = "নতুন এন্ট্রি যোগ করুন";
  $("#submitBtn").textContent = "সেভ করুন";
  $("#cancelEdit").hidden = true;
  $("#txnForm").reset();
  let last = null;
  try { last = JSON.parse(localStorage.getItem("month_last_entry") || "null"); } catch {}
  if (last && TAXONOMY[last.type]) {
    $(`input[name="type"][value="${last.type}"]`).checked = true;
    fillSections(last.type, last.section);
    fillCategories(last.type, last.section, last.category || "");
    if (last.category) $("#category").value = last.category;
  } else {
    $('input[name="type"][value="income"]').checked = true;
    fillSections("income");
  }
  $("#txn_date").value = todayStr();
}

$("#txnList").addEventListener("click", async (e) => {
  const rep = e.target.closest("[data-repeat]");
  if (rep) {
    const row = (state.lastRows || []).find((x) => String(x.id) === rep.dataset.repeat) || null;
    if (row) await repeatRow(row);
    return;
  }
  const del = e.target.closest(".del-btn");
  const edit = e.target.closest(".edit-btn");
  if (del) {
    if (!(await askConfirm())) return;
    const rowCopy = (state.lastRows || []).find((x) => String(x.id) === del.dataset.del) || null;
    try {
      const r = await apiFetch(`/api/transactions/${del.dataset.del}`, { method: "DELETE" });
      if (r.ok) {
        buzz(25);
        if (rowCopy) {
          toast("মুছে ফেলা হয়েছে", "", {
            label: "↩ আনডো",
            onClick: async () => {
              try {
                const res = await apiFetch(`/api/trash/${del.dataset.del}/restore`, { method: "POST" });
                if (res.ok) { toast("ফিরিয়ে আনা হয়েছে ✓"); buzz(15); await loadAll(); }
                else toast("আনডো করা যায়নি", "err");
              } catch { /* 401 handled by apiFetch redirect */ }
            },
          });
        } else toast("মুছে ফেলা হয়েছে ✓");
        await loadAll();
      }
      else toast("মুছতে সমস্যা হয়েছে", "err");
    } catch { /* 401 handled by apiFetch redirect */ }
  }
  if (edit) {
    try {
      let item = (state.lastRows || []).find((x) => String(x.id) === edit.dataset.edit);
      if (!item) {
        const rows = await (await apiFetch(`/api/transactions?${rangeParams()}`)).json();
        item = (Array.isArray(rows) ? rows : []).find((x) => String(x.id) === edit.dataset.edit);
      }
      if (!item) return;
      state.editing = item.id;
      $("#formTitle").textContent = "এডিট করুন";
      $("#submitBtn").textContent = "আপডেট করুন";
      $("#cancelEdit").hidden = false;
      $(`input[name="type"][value="${item.type}"]`).checked = true;
      fillSections(item.type, item.section);
      fillCategories(item.type, item.section, item.category || "");
      $("#category").value = item.category || "";
      $("#amount").value = item.amount;
      $("#note").value = item.note || "";
      $("#txnPerson").value = item.person || "";
      $("#txn_date").value = item.txn_date;
      activateTab("add");
    } catch { /* 401 handled by apiFetch redirect */ }
  }
});

// ---------- period controls ----------
document.querySelectorAll(".pchip").forEach((c) =>
  c.addEventListener("click", () => {
    const p = c.dataset.preset;
    if (p === "today") { const t = todayStr(); setRange(t, t, "today"); }
    else if (p === "week") { const t = todayStr(); setRange(addDays(t, -6), t, "week"); }
    else if (p === "month") { const r = monthRangeOf(currentMonthKey(0)); setRange(r.from, r.to, "month"); }
    else if (p === "prevmonth") { const r = monthRangeOf(currentMonthKey(-1)); setRange(r.from, r.to, "prevmonth"); }
    else if (p === "all") { setRange("", "", "all"); }
    loadAll();
  }));

$("#dayPicker").addEventListener("change", (e) => {
  const v = e.target.value;
  if (v) { setRange(v, v, "day"); loadAll(); }
});
$("#monthPicker").addEventListener("change", (e) => {
  const v = e.target.value;
  if (v) { const r = monthRangeOf(v); setRange(r.from, r.to, "monthpicker"); loadAll(); }
});

$("#filterType").addEventListener("change", (e) => { state.filterType = e.target.value; loadTransactions(); });
$("#filterPerson").addEventListener("change", (e) => { state.filterPerson = e.target.value; loadTransactions(); });
$("#filterSection").addEventListener("change", (e) => { state.filterSection = e.target.value; loadTransactions(); });
$("#search").addEventListener("input", debounce((e) => { state.search = e.target.value.trim(); loadTransactions(); }, 250));

// fill section filter
(function fillSectionFilter() {
  const sel = $("#filterSection");
  Object.keys(TAXONOMY.expense).forEach((s) => {
    const o = document.createElement("option"); o.value = s; o.textContent = `${secIcon(s)} ${s}`; sel.appendChild(o);
  });
})();

// budget modal: section inputs
(function buildBudgetInputs() {
  const wrap = $("#budgetSections");
  if (!wrap) return;
  wrap.innerHTML = Object.keys(TAXONOMY.expense).map((s) =>
    `<div class="field budget-sec-field"><label>${secIcon(s)} ${esc(s)}</label><input type="text" inputmode="decimal" min="0" placeholder="৳0" data-budget-sec="${esc(s)}"></div>`).join("");
})();

$("#budgetEditBtn").addEventListener("click", () => {
  $("#budgetTotal").value = state.budget.total || "";
  $("#goalInput").value = state.budget.goal || "";
  document.querySelectorAll("[data-budget-sec]").forEach((inp) => {
    inp.value = state.budget.sections[inp.dataset.budgetSec] || "";
  });
  openSheet("#budgetSheet");
});

$("#budgetSave").addEventListener("click", async () => {
  const total = Number(cleanAmt($("#budgetTotal").value) || 0);
  const goal = Number(cleanAmt($("#goalInput").value) || 0);
  const secs = {};
  document.querySelectorAll("[data-budget-sec]").forEach((inp) => {
    const v = Number(cleanAmt(inp.value) || 0);
    if (v > 0) secs[inp.dataset.budgetSec] = v;
  });
  const btn = $("#budgetSave");
  btn.disabled = true; btn.textContent = "সেভ হচ্ছে…";
  try {
    const res = await apiFetch("/api/settings", {
      method: "PUT", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ monthly_budget: String(total || ""), savings_goal: String(goal || ""), section_budgets: JSON.stringify(secs) }),
    });
    if (!res.ok) throw new Error("save failed");
    state.budget.total = total;
    state.budget.goal = goal;
    state.budget.sections = secs;
    closeSheet("#budgetSheet");
    renderBudget();
    if (state.lastSummary) renderDonut(state.lastSummary.bySection || []);
    toast("বাজেট সেভ হয়েছে ✓");
    buzz(15);
  } catch {
    toast("বাজেট সেভ করা যায়নি", "err");
  } finally { btn.disabled = false; btn.textContent = "সেভ করুন"; }
});

// share summary
$("#shareBtn").addEventListener("click", async () => {
  const s = state.lastSummary || {};
  const text = `মাস — ${periodLabelText()}\nআয়: ${fmt(s.income || 0)}\nখরচ: ${fmt(s.expense || 0)}\nব্যালেন্স: ${fmt(s.balance || 0)}\nসঞ্চয়ের হার: ${bnNum(Math.round(s.savingsRate || 0))}%`;
  if (navigator.share) {
    try { await navigator.share({ title: "মাসের হিসাব", text }); } catch {}
  } else {
    try { await navigator.clipboard.writeText(text); toast("হিসাব কপি হয়েছে ✓"); }
    catch { toast("শেয়ার করা যায়নি", "err"); }
  }
});

$("#exportBtn").addEventListener("click", async () => {
  try {
    const rows = await (await apiFetch(`/api/transactions?${rangeParams()}`)).json();
    if (!rows.length) { toast("এক্সপোর্ট করার ডেটা নেই", "err"); return; }
    const head = "তারিখ,ধরন,সেকশন,ক্যাটাগরি,পরিমাণ,নোট\n";
    const body = rows.map((r) =>
      [r.txn_date, r.type, r.section || "", r.category || "", r.amount, (r.note || "").replace(/,/g, " ")]
        .map((v) => `"${String(v).replace(/"/g, '""')}"`).join(",")).join("\n");
    const blob = new Blob(["\ufeff" + head + body], { type: "text/csv;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    const f = state.rangeFrom, t = state.rangeTo;
    a.download = !f && !t ? "hisab-all.csv" : (f === t ? `hisab-${f}.csv` : `hisab-${f}-to-${t}.csv`);
    a.click();
    toast("CSV ডাউনলোড হয়েছে ✓");
  } catch { /* 401 handled by apiFetch redirect */ }
});

$("#logoutBtn").addEventListener("click", async () => {
  try { await apiFetch("/api/logout", { method: "POST" }); } catch {}
  try { sessionStorage.removeItem(TOKEN_KEY); } catch {}
  location.replace("./login.html");
});

$("#amountChips").addEventListener("click", (e) => {
  const b = e.target.closest("[data-addamt]");
  if (!b) return;
  const inp = $("#amount");
  inp.value = (Number(cleanAmt(inp.value) || 0) || 0) + (Number(b.dataset.addamt || 0) || 0);
  inp.focus();
});

// ---------- diary events ----------
$("#diaryDate").addEventListener("change", (e) => {
  if (e.target.value) setDiaryDate(e.target.value);
});
$("#bazarDate").addEventListener("change", (e) => {
  if (e.target.value) setDiaryDate(e.target.value);
});
$("#bazarPrevBtn").addEventListener("click", () => setDiaryDate(addDays(diaryDate, -1)));
$("#bazarNextBtn").addEventListener("click", () => setDiaryDate(addDays(diaryDate, 1)));
$("#bazarTodayBtn").addEventListener("click", () => setDiaryDate(todayStr()));

function syncDateUIs() {
  const dd = $("#diaryDate");
  if (dd) dd.value = diaryDate;
  const bd = $("#bazarDate");
  if (bd) bd.value = diaryDate;
  const bl = $("#bazarDateLabel");
  if (bl) bl.textContent = `${dayLabel(diaryDate)}, ${fmtDateBn(diaryDate)}`;
}
function setDiaryDate(d) {
  diaryDate = d;
  diaryFollowToday = d === todayStr();
  syncDateUIs();
  loadDiaryDay();
}
$("#diaryPrevBtn").addEventListener("click", () => setDiaryDate(addDays(diaryDate, -1)));
$("#diaryNextBtn").addEventListener("click", () => setDiaryDate(addDays(diaryDate, 1)));
$("#diaryTodayBtn").addEventListener("click", () => setDiaryDate(todayStr()));

$("#mealSaveBtn").addEventListener("click", async () => {
  const btn = $("#mealSaveBtn");
  const old = btn.textContent;
  btn.disabled = true; btn.textContent = "সেভ হচ্ছে…";
  try {
    const res = await apiFetch("/api/meals", {
      method: "PUT", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        date: diaryDate,
        breakfast: $("#mealBreakfast").value,
        lunch: $("#mealLunch").value,
        dinner: $("#mealDinner").value,
      }),
    });
    if (!res.ok) throw new Error("save failed");
    $("#mealMsg").textContent = "মেনু সেভ হয়েছে ✓";
    $("#mealMsg").className = "form-msg ok";
    toast("মেনু সেভ হয়েছে ✓");
    buzz(15);
    loadTodayMenu(); loadRecentMeals();
  } catch {
    $("#mealMsg").textContent = "সেভ করা যায়নি";
    $("#mealMsg").className = "form-msg err";
  } finally { btn.disabled = false; btn.textContent = old; }
});

$("#extraAddBtn").addEventListener("click", async () => {
  const title = $("#extraTitle").value.trim();
  if (!title) { toast("রান্নার নাম লিখুন", "err"); return; }
  try {
    const res = await apiFetch("/api/extras", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ date: diaryDate, title }),
    });
    if (!res.ok) throw new Error("add failed");
    $("#extraTitle").value = "";
    loadDiaryDay(); loadTodayMenu(); loadRecentMeals();
  } catch { toast("যোগ করা যায়নি", "err"); }
});

$("#extraList").addEventListener("click", async (e) => {
  const b = e.target.closest("[data-extra-del]");
  if (!b) return;
  try {
    await apiFetch(`/api/extras/${b.dataset.extraDel}`, { method: "DELETE" });
    loadDiaryDay(); loadTodayMenu();
  } catch { /* 401 handled by apiFetch redirect */ }
});

$("#bazarAddBtn").addEventListener("click", async () => {
  const item = $("#bazarItem").value.trim();
  const price = Number(cleanAmt($("#bazarPrice").value) || 0);
  if (!item) { $("#bazarMsg").textContent = "আইটেমের নাম লিখুন"; $("#bazarMsg").className = "form-msg err"; return; }
  if (!(price > 0)) { $("#bazarMsg").textContent = "দাম লিখুন"; $("#bazarMsg").className = "form-msg err"; return; }
  try {
    const res = await apiFetch("/api/bazar", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ date: diaryDate, item, qty: $("#bazarQty").value, price }),
    });
    if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error || "add failed");
    $("#bazarItem").value = ""; $("#bazarQty").value = ""; $("#bazarPrice").value = "";
    $("#bazarMsg").textContent = "যোগ হয়েছে ✓"; $("#bazarMsg").className = "form-msg ok";
    await loadBazarDay();
    await loadAll();
  } catch (err) {
    $("#bazarMsg").textContent = err.message === "unauthorized" ? "" : "যোগ করা যায়নি";
    $("#bazarMsg").className = "form-msg err";
  }
});

$("#bazarList").addEventListener("click", async (e) => {
  const b = e.target.closest("[data-bazar-del]");
  if (!b) return;
  try {
    await apiFetch(`/api/bazar/${b.dataset.bazarDel}`, { method: "DELETE" });
    await loadBazarDay();
    await loadAll();
  } catch { /* 401 handled by apiFetch redirect */ }
});

$("#bazarLinkBtn").addEventListener("click", async () => {
  try {
    const res = await apiFetch("/api/bazar/link", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ date: diaryDate }),
    });
    const d = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(d.error || "link failed");
    $("#bazarMsg").textContent = "বাজারের মোট খরচ হিসাবে যোগ হয়েছে ✓";
    $("#bazarMsg").className = "form-msg ok";
    toast("বাজারের টাকা খরচে যোগ হয়েছে ✓");
    buzz(15);
    await loadBazarDay();
    await loadAll();
  } catch (err) {
    $("#bazarMsg").textContent = err.message === "unauthorized" ? "" : err.message;
    $("#bazarMsg").className = "form-msg err";
  }
});

$("#saleAddBtn").addEventListener("click", async () => {
  const item = $("#saleItem").value.trim();
  const amount = Number(cleanAmt($("#saleAmount").value) || 0);
  if (!item) { $("#saleMsg").textContent = "বিক্রির জিনিসের নাম লিখুন"; $("#saleMsg").className = "form-msg err"; return; }
  if (!(amount > 0)) { $("#saleMsg").textContent = "কত টাকা পেয়েছেন লিখুন"; $("#saleMsg").className = "form-msg err"; return; }
  try {
    const res = await apiFetch("/api/sales", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ date: diaryDate, item, buyer: $("#saleBuyer").value, amount }),
    });
    if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error || "add failed");
    $("#saleItem").value = ""; $("#saleBuyer").value = ""; $("#saleAmount").value = "";
    $("#saleMsg").textContent = "বিক্রয় যোগ হয়েছে — আয়ের হিসাবে যোগ হয়েছে ✓";
    $("#saleMsg").className = "form-msg ok";
    toast("বিক্রয়ের টাকা আয়ে যোগ হয়েছে ✓");
    buzz(15);
    await loadSales();
    await loadAll();
  } catch (err) {
    $("#saleMsg").textContent = err.message === "unauthorized" ? "" : "যোগ করা যায়নি";
    $("#saleMsg").className = "form-msg err";
  }
});

$("#salesList").addEventListener("click", async (e) => {
  const b = e.target.closest("[data-sale-del]");
  if (!b) return;
  if (!(await askConfirm("বিক্রয়ের রেকর্ড ও আয়ের এন্ট্রি দুটোই মুছে যাবে।"))) return;
  try {
    await apiFetch(`/api/sales/${b.dataset.saleDel}`, { method: "DELETE" });
    await loadSales();
    await loadAll();
    toast("মুছে ফেলা হয়েছে ✓");
  } catch { /* 401 handled by apiFetch redirect */ }
});

$("#recentMeals").addEventListener("click", (e) => {
  const row = e.target.closest("[data-meal-date]");
  if (!row) return;
  setDiaryDate(row.dataset.mealDate);
});

$("#menuEditBtn").addEventListener("click", () => {
  setDiaryDate(todayStr());
  activateTab("diary");
});

// first-run tip
if (!localStorage.getItem("month_tip_seen")) $("#tipCard").hidden = false;
$("#tipClose").addEventListener("click", () => {
  $("#tipCard").hidden = true;
  try { localStorage.setItem("month_tip_seen", "1"); } catch {}
});

// offline indicator
const offlineBar = $("#offlineBar");
function syncOffline() { if (offlineBar) offlineBar.hidden = navigator.onLine; }
window.addEventListener("online", syncOffline);
window.addEventListener("offline", syncOffline);
syncOffline();

// ---------- quick add (দ্রুত যোগ) ----------
const QUICK = [
  { label: "🛒 বাজার", type: "expense", section: "খাদ্য", category: "বাজার/কাঁচামাল" },
  { label: "☕ চা/নাস্তা", type: "expense", section: "খাদ্য", category: "চা/নাস্তা" },
  { label: "🚌 যাতায়াত", type: "expense", section: "যাতায়াত", category: "সিএনজি/রিক্সা/উবার" },
  { label: "💊 ওষুধ", type: "expense", section: "স্বাস্থ্য", category: "ওষুধ" },
  { label: "📱 রিচার্জ", type: "expense", section: "যোগাযোগ", category: "মোবাইল রিচার্জ" },
  { label: "💼 ব্যবসা", type: "income", section: "আয়ের উৎস", category: "ব্যবসা" },
];
function loadCustomQuick() { try { const a = JSON.parse(localStorage.getItem("month_custom_quick") || "[]"); return Array.isArray(a) ? a : []; } catch { return []; } }
function saveCustomQuick(a) { try { localStorage.setItem("month_custom_quick", JSON.stringify(a)); } catch {} }
function applyQuick(q) {
  if (!q) return;
  resetForm();
  $(`input[name="type"][value="${q.type}"]`).checked = true;
  fillSections(q.type, q.section);
  if (categoriesFor(q.type, q.section).includes(q.category)) $("#category").value = q.category;
  if (q.amount) $("#amount").value = q.amount;
  if (q.note) $("#note").value = q.note;
  activateTab("add");
  setTimeout(() => $("#amount").focus(), 60);
}
function renderQuickRow() {
  const wrap = $("#quickRow");
  if (!wrap) return;
  const customs = loadCustomQuick();
  wrap.innerHTML = QUICK.map((q, i) => `<button class="quick-chip" data-quick="${i}">${esc(q.label)}</button>`).join("")
    + customs.map((q, i) => `<button class="quick-chip custom" data-custom-quick="${i}" title="আমার দ্রুত বাটন">${esc(q.label)}<span class="qc-x" data-custom-del="${i}" title="এই বাটন মোছুন">✕</span></button>`).join("")
    + `<button class="quick-chip add-quick" id="addQuickBtn">＋ নিজের বাটন</button>`;
}
renderQuickRow();
$("#quickRow").addEventListener("click", async (e) => {
  const delX = e.target.closest("[data-custom-del]");
  if (delX) {
    const customs = loadCustomQuick();
    const idx = Number(delX.dataset.customDel);
    if (!(await askConfirm("নিজের এই দ্রুত বাটনটি মুছে ফেলব?"))) return;
    customs.splice(idx, 1);
    saveCustomQuick(customs);
    renderQuickRow();
    toast("বাটন মোছা হয়েছে");
    return;
  }
  if (e.target.closest("#addQuickBtn")) {
    const label = (prompt("বাটনের নাম লিখুন (যেমন: সকালের চা)") || "").trim();
    if (!label) return;
    const amtRaw = (prompt("টাকার পরিমাণ লিখুন (না লিখলে খালি থাকবে)") || "").trim();
    const amt = amtRaw ? cleanAmt(amtRaw) : "";
    let last = null;
    try { last = JSON.parse(localStorage.getItem("month_last_entry") || "null"); } catch {}
    const customs = loadCustomQuick();
    customs.push({
      label,
      type: last && TAXONOMY[last.type] ? last.type : "expense",
      section: last && TAXONOMY[last.type] ? last.section : "খাদ্য",
      category: last && TAXONOMY[last.type] ? (last.category || "") : "চা/নাস্তা",
      amount: amt, note: "",
    });
    saveCustomQuick(customs);
    renderQuickRow();
    toast("নিজের বাটন তৈরি হয়েছে ✓ — ড্যাশবোর্ডে পাবেন");
    return;
  }
  const cq = e.target.closest("[data-custom-quick]");
  if (cq) { applyQuick(loadCustomQuick()[Number(cq.dataset.customQuick)]); return; }
  const b = e.target.closest("[data-quick]");
  if (!b) return;
  applyQuick(QUICK[Number(b.dataset.quick)]);
});

// ---------- বাংলা সংখ্যা টগল ----------
function syncBnBtn() {
  const b = $("#bnBtn");
  if (!b) return;
  b.textContent = bnOn ? "০১২" : "123";
  b.classList.toggle("active", bnOn);
}
$("#bnBtn").addEventListener("click", async () => {
  bnOn = !bnOn;
  try { localStorage.setItem("month_bn_num", bnOn ? "1" : "0"); } catch {}
  syncBnBtn();
  buzz(8);
  toast(bnOn ? "বাংলা সংখ্যা চালু হয়েছে" : "English সংখ্যা চালু হয়েছে");
  await loadAll();
  loadDiaryDay(); loadRecentMeals();
});

// ---------- আগের সঞ্চয় যোগ ----------
$("#openingAddBtn").addEventListener("click", async () => {
  const msg = $("#openingMsg");
  const amount = Number(cleanAmt($("#openingAmount").value) || 0);
  const date = $("#openingDate").value;
  if (!(amount > 0)) { msg.textContent = "কত টাকা ছিল লিখুন"; msg.className = "form-msg err"; return; }
  if (!date) { msg.textContent = "তারিখ দিন"; msg.className = "form-msg err"; return; }
  const btn = $("#openingAddBtn");
  const old = btn.textContent;
  btn.disabled = true; btn.textContent = "যোগ হচ্ছে…";
  try {
    const res = await apiFetch("/api/transactions", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        type: "income", section: "আয়ের উৎস", category: "অন্যান্য উৎস",
        amount, note: "আগের সঞ্চয়", txn_date: date,
      }),
    });
    const created = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(created.error || "যোগ করা যায়নি");
    msg.textContent = "আগের সঞ্চয় যোগ হয়েছে ✓";
    msg.className = "form-msg ok";
    $("#openingAmount").value = "";
    buzz(15);
    await loadAll();
    if (created && created.id) {
      const newId = created.id;
      toast("আগের সঞ্চয় যোগ হয়েছে ✓", "", {
        label: "🚫 বাতিল করুন",
        timeoutMs: 8000,
        onClick: async () => {
          try {
            const dr = await apiFetch(`/api/transactions/${newId}`, { method: "DELETE" });
            if (dr.ok) { toast("বাতিল করা হয়েছে ✓"); buzz(20); await loadAll(); }
            else toast("বাতিল করা যায়নি", "err");
          } catch { /* 401 handled by apiFetch redirect */ }
        },
      });
    } else toast("আগের সঞ্চয় যোগ হয়েছে ✓");
  } catch (err) {
    msg.textContent = err.message === "unauthorized" ? "" : (isNetErr(err) ? "ইন্টারনেট সংযোগ নেই — আবার চেষ্টা করুন" : err.message);
    msg.className = "form-msg err";
  } finally { btn.disabled = false; btn.textContent = old; }
});

// ---------- backup / restore ----------
function renderBackupHint() {
  const el = $("#backupHint");
  if (!el) return;
  let last = "";
  try { last = localStorage.getItem("month_last_backup") || ""; } catch {}
  if (!last) {
    el.textContent = "⚠ এখনো কোনো ব্যাকআপ নেননি — ডেটা হারানোর ভয়ে একবার ব্যাকআপ নিয়ে রাখুন।";
    el.className = "sheet-sub hint-warn";
    return;
  }
  const days = Math.max(0, Math.round((Date.parse(todayStr()) - Date.parse(last)) / 86400000));
  if (days > 21) {
    el.textContent = `⚠ শেষ ব্যাকআপ ${bnNum(days)} দিন আগে নেওয়া হয়েছে — এখনই নতুন ব্যাকআপ নিন!`;
    el.className = "sheet-sub hint-warn";
  } else {
    el.textContent = `শেষ ব্যাকআপ নিয়েছেন: ${fmtDateBn(last)} (${bnNum(days)} দিন আগে)`;
    el.className = "sheet-sub";
  }
}

$("#backupBtn").addEventListener("click", async () => {
  try {
    const data = await (await apiFetch("/api/backup")).json();
    const blob = new Blob([JSON.stringify(data)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `month-backup-${todayStr()}.json`;
    a.click();
    try { localStorage.setItem("month_last_backup", todayStr()); } catch {}
    renderBackupHint();
    toast("ব্যাকআপ ডাউনলোড হয়েছে ✓");
  } catch { toast("ব্যাকআপ নেওয়া যায়নি", "err"); }
});
$("#restoreBtn").addEventListener("click", () => $("#restoreFile").click());
$("#restoreFile").addEventListener("change", async (e) => {
  const file = e.target.files[0];
  e.target.value = "";
  if (!file) return;
  let data;
  try { data = JSON.parse(await file.text()); }
  catch { toast("ফাইলটি ঠিক নেই", "err"); return; }
  if (!data || !Array.isArray(data.transactions)) { toast("এটি মাস অ্যাপের ব্যাকআপ নয়", "err"); return; }
  if (!(await askConfirm(`রিস্টোর করলে এখনকার সব হিসাব মুছে ব্যাকআপের ${bnNum(data.transactions.length)}টি লেনদেন বসবে। নিশ্চিত?`))) return;
  try {
    const res = await apiFetch("/api/import", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ data, mode: "replace" }),
    });
    const out = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(out.error || "import failed");
    toast("রিস্টোর সম্পন্ন হয়েছে ✓");
    buzz(20);
    await loadAll();
    loadDiaryDay(); loadRecentMeals();
  } catch { toast("রিস্টোর করা যায়নি", "err"); }
});

// ---------- print ----------
$("#printBtn").addEventListener("click", () => window.print());

// ---------- diary: গতকালের মেনু কপি + Enter সাবমিট ----------
$("#copyYdayBtn").addEventListener("click", async () => {
  try {
    const y = addDays(diaryDate, -1);
    const m = await (await apiFetch(`/api/meals?date=${y}`)).json();
    if (!m.breakfast && !m.lunch && !m.dinner) { toast("আগের দিনের মেনু পাওয়া যায়নি", "err"); return; }
    $("#mealBreakfast").value = m.breakfast || "";
    $("#mealLunch").value = m.lunch || "";
    $("#mealDinner").value = m.dinner || "";
    toast("আগের দিনের মেনু বসানো হয়েছে — চাইলে এডিট করে সেভ করুন ✓");
  } catch { toast("কপি করা যায়নি", "err"); }
});
[["#extraTitle", "#extraAddBtn"], ["#bazarItem", "#bazarAddBtn"], ["#bazarQty", "#bazarAddBtn"],
 ["#bazarPrice", "#bazarAddBtn"], ["#saleItem", "#saleAddBtn"], ["#saleBuyer", "#saleAddBtn"], ["#saleAmount", "#saleAddBtn"], ["#shopItem", "#shopAddBtn"], ["#shopQty", "#shopAddBtn"], ["#shopPrice", "#shopAddBtn"], ["#loanPerson", "#loanAddBtn"], ["#loanAmount", "#loanAddBtn"]]
  .forEach(([inp, btn]) => {
    $(inp).addEventListener("keydown", (e) => {
      if (e.key === "Enter") { e.preventDefault(); $(btn).click(); }
    });
  });

$("#recentTxns").addEventListener("click", async (e) => {
  const rep = e.target.closest("[data-recent-repeat]");
  if (rep) {
    const row = (state.recentRows || []).find((x) => String(x.id) === rep.dataset.recentRepeat) || null;
    if (!row) return;
    const payload = {
      type: row.type, section: row.section || "", category: row.category || "",
      amount: row.amount, note: row.note || "", txn_date: todayStr(),
    };
    try {
      const res = await apiFetch("/api/transactions", {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload),
      });
      if (res.ok) { toast("একই এন্ট্রি আবার যোগ হয়েছে ✓"); buzz(15); await loadAll(); }
      else toast("যোগ করা যায়নি", "err");
    } catch (err) {
      if (isNetErr(err)) {
        enqueueTxn(payload);
        toast("📴 নেট নেই — এন্ট্রিটি কিউতে রাখা হয়েছে, নেট এলেই যোগ হবে", "err");
      }
    }
    return;
  }
  const b = e.target.closest("[data-recent-del]");
  if (!b) return;
  const row = (state.recentRows || []).find((x) => String(x.id) === b.dataset.recentDel) || null;
  if (!(await askConfirm("এই এন্ট্রিটি বাতিল করা হবে?"))) return;
  try {
    const r = await apiFetch(`/api/transactions/${b.dataset.recentDel}`, { method: "DELETE" });
    if (!r.ok) { toast("বাতিল করা যায়নি", "err"); return; }
    buzz(25);
    if (row) {
      toast("এন্ট্রি বাতিল করা হয়েছে", "", {
        label: "↩ আনডো",
        onClick: async () => {
          try {
            const res = await apiFetch(`/api/trash/${b.dataset.recentDel}/restore`, { method: "POST" });
            if (res.ok) { toast("ফিরিয়ে আনা হয়েছে ✓"); await loadAll(); }
            else toast("আনডো করা যায়নি", "err");
          } catch { /* 401 handled by apiFetch redirect */ }
        },
      });
    } else toast("এন্ট্রি বাতিল করা হয়েছে ✓");
    await loadAll();
  } catch { /* 401 handled by apiFetch redirect */ }
});
$("#recentAllBtn").addEventListener("click", () => activateTab("list"));

$("#shopAddBtn").addEventListener("click", async () => {
  const item = $("#shopItem").value.trim();
  if (!item) { $("#shopMsg").textContent = "জিনিসের নাম লিখুন"; $("#shopMsg").className = "form-msg err"; return; }
  try {
    const res = await apiFetch("/api/shopping", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ date: diaryDate, item, qty: $("#shopQty").value, price: Number(cleanAmt($("#shopPrice").value) || 0) }),
    });
    if (!res.ok) throw new Error("add failed");
    $("#shopItem").value = ""; $("#shopQty").value = ""; $("#shopPrice").value = "";
    $("#shopMsg").textContent = "লিস্টে যোগ হয়েছে ✓"; $("#shopMsg").className = "form-msg ok";
    await loadShopping();
    $("#shopItem").focus();
  } catch { $("#shopMsg").textContent = "যোগ করা যায়নি"; $("#shopMsg").className = "form-msg err"; }
});

$("#shopList").addEventListener("change", async (e) => {
  const doneEl = e.target.closest("[data-shop-done]");
  const priceEl = e.target.closest("[data-shop-price]");
  let payload = null, id = null;
  if (doneEl) { id = doneEl.dataset.shopDone; payload = { done: doneEl.checked ? 1 : 0 }; }
  else if (priceEl) { id = priceEl.dataset.shopPrice; payload = { price: Math.max(Number(cleanAmt(priceEl.value) || 0) || 0, 0) }; }
  if (!id || !payload) return;
  try {
    await apiFetch(`/api/shopping/${id}`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
    await loadShopping();
  } catch { /* 401 handled by apiFetch redirect */ }
});

$("#shopList").addEventListener("click", async (e) => {
  const b = e.target.closest("[data-shop-del]");
  if (!b) return;
  const rowEl = b.closest(".shop-row");
  const isAdded = rowEl && rowEl.classList && rowEl.classList.contains("added");
  if (isAdded && !(await askConfirm("এই আইটেমটি লিস্ট থেকে মুছবে — তবে খরচের এন্ট্রি থেকে যাবে। মুছবেন?"))) return;
  try {
    await apiFetch(`/api/shopping/${b.dataset.shopDel}`, { method: "DELETE" });
    await loadShopping();
  } catch { /* 401 handled by apiFetch redirect */ }
});

$("#shopCopyPrevBtn").addEventListener("click", async () => {
  const btn = $("#shopCopyPrevBtn");
  const old = btn.textContent;
  btn.disabled = true; btn.textContent = "খোঁজা হচ্ছে…";
  try {
    // গত ৭ দিনের মধ্যে সবচেয়ে সাম্প্রতিক যে দিনে কেনা-বাকি জিনিস আছে সেখান থেকে নিন
    let pending = null;
    for (let i = 1; i <= 7 && !pending; i++) {
      const d = addDays(diaryDate, -i);
      const s = await (await apiFetch(`/api/shopping?date=${d}`)).json();
      const items = s && Array.isArray(s.items) ? s.items : [];
      const pend = items.filter((x) => Number(x.done) !== 1 && Number(x.transferred) !== 1);
      if (pend.length) pending = pend;
    }
    if (!pending) { toast("আগের ৭ দিনে কেনা-বাকি কোনো জিনিস পাওয়া যায়নি", "err"); return; }
    const cur = await (await apiFetch(`/api/shopping?date=${diaryDate}`)).json();
    const existing = new Set(((cur && cur.items) || []).map((x) => (x.item || "").trim().toLowerCase()));
    const fresh = pending.filter((x) => !existing.has((x.item || "").trim().toLowerCase()));
    if (!fresh.length) { toast("সব বাকি জিনিস আজকের লিস্টেই আছে ✓"); return; }
    for (const it of fresh) {
      const res = await apiFetch("/api/shopping", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ date: diaryDate, item: it.item, qty: it.qty || "", price: Number(it.price || 0) }),
      });
      if (!res.ok) throw new Error("copy failed");
    }
    toast(`${bnNum(fresh.length)}টি বাকি জিনিস আজকের লিস্টে যোগ হয়েছে ✓`);
    buzz(15);
    await loadShopping();
  } catch (err) {
    if (err.message !== "unauthorized") toast("কপি করা যায়নি", "err");
  } finally { btn.disabled = false; btn.textContent = old; }
});

$("#shopExpenseBtn").addEventListener("click", async () => {
  const btn = $("#shopExpenseBtn");
  const old = btn.textContent;
  btn.disabled = true; btn.textContent = "যোগ হচ্ছে…";
  try {
    const res = await apiFetch("/api/shopping/add-expense", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ date: diaryDate }),
    });
    const d = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(d.error || "failed");
    $("#shopMsg").textContent = `${bnNum(d.added || 0)}টি জিনিস (${fmt(d.amount || 0)}) খরচে যোগ হয়েছে ✓`;
    $("#shopMsg").className = "form-msg ok";
    toast("কেনা জিনিস খরচে যোগ হয়েছে ✓");
    buzz(15);
    await loadShopping();
    await loadBazarDay();
    await loadBazarHistory();
    await loadPeriodBazar();
    await loadAll();
  } catch (err) {
    $("#shopMsg").textContent = err.message === "unauthorized" ? "" : err.message;
    $("#shopMsg").className = "form-msg err";
    btn.disabled = false; btn.textContent = old;
  }
});

// ---------- বাজারের দ্রুত-জিনিস চিপস ----------
(function buildShopQuickChips() {
  const wrap = $("#shopQuickChips");
  if (!wrap) return;
  const quickItems = ["চাল", "ডাল", "তেল", "পেঁয়াজ", "মাছ", "মাংস", "সবজি", "ডিম", "দুধ", "মসুর ডাল", "লবণ", "চিনি"];
  wrap.innerHTML = quickItems.map((i) => `<button type="button" class="shop-chip" data-shopchip="${esc(i)}">${esc(i)}</button>`).join("");
})();
$("#shopQuickChips").addEventListener("click", (e) => {
  const b = e.target.closest("[data-shopchip]");
  if (!b) return;
  $("#shopItem").value = b.dataset.shopchip;
  $("#shopItem").focus();
});

// ---------- হিরো 3D টিল্ট (মাউস নড়ালে হালকা ঝুঁকি) ----------
(function heroTilt() {
  const hero = $(".hero");
  if (!hero || !window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  if (hero.parentElement) hero.parentElement.style.perspective = "900px";
  hero.addEventListener("pointermove", (e) => {
    const r = hero.getBoundingClientRect();
    if (!r.width || !r.height) return;
    const px = (e.clientX - r.left) / r.width - 0.5;
    const py = (e.clientY - r.top) / r.height - 0.5;
    hero.style.transform = `rotateY(${(px * 5).toFixed(2)}deg) rotateX(${(-py * 5).toFixed(2)}deg)`;
  });
  hero.addEventListener("pointerleave", () => { hero.style.transform = ""; });
})();

// ---------- দিন বদলালে অটো-আপডেট (মধ্যরাত রোলওভার) ----------
function onDateRollover() {
  const t = todayStr();
  if (t === knownToday) return;
  knownToday = t;
  // ডায়েরি/বাজার "আজ" অনুসরণ করছিল হলে নতুন দিনে নিয়ে যান
  if (diaryFollowToday) {
    diaryDate = t;
    syncDateUIs();
    loadDiaryDay();
  }
  // নতুন এন্ট্রির ডিফল্ট তারিখ নতুন "আজ" করুন (এডিট চলাকালীন নয়)
  if (!state.editing) $("#txn_date").value = t;
  // চলমান প্রিসেট রেঞ্জ নতুন দিন অনুযায়ী রিফ্রেশ করুন
  if (state.preset === "today") setRange(t, t, "today");
  else if (state.preset === "week") setRange(addDays(t, -6), t, "week");
  else if (state.preset === "month") { const r = monthRangeOf(currentMonthKey(0)); setRange(r.from, r.to, "month"); }
  loadAll();
  toast("🌅 নতুন দিন শুরু! তারিখ ও হিসাব আপডেট হয়েছে");
}
function scheduleMidnightCheck() {
  const now = new Date();
  const next = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 5);
  setTimeout(() => { onDateRollover(); scheduleMidnightCheck(); }, Math.max(next - now, 1000));
}
scheduleMidnightCheck();
setInterval(onDateRollover, 30000);
document.addEventListener("visibilitychange", () => { if (!document.hidden) onDateRollover(); });

// ---------- init ----------
applyTheme(document.documentElement.dataset.theme === "dark" ? "dark" : "light");
syncBnBtn();
resetForm();
renderBackupHint();
{ const r = monthRangeOf(currentMonthKey(0)); setRange(r.from, r.to, "month"); }
$("#diaryDate").value = diaryDate;
syncDateUIs();
syncDrawerActive("dashboard");
{ const odInit = $("#openingDate"); if (odInit) odInit.value = todayStr(); }
{ const ldInit = $("#loanDate"); if (ldInit) ldInit.value = todayStr(); }
if (!getToken()) {
  // পাসওয়ার্ড গেট: টোকেন না থাকলে লগইন পেজে পাঠাও
  location.replace("./login.html");
} else {
  loadAll();
  syncOfflineQueue();
  const HASH_TABS = { "#add": "add", "#list": "list", "#diary": "diary", "#bazar": "bazar", "#loans": "loans" };
  const hashTab = HASH_TABS[location.hash];
  if (hashTab) activateTab(hashTab);
  if (location.hash) history.replaceState(null, "", location.pathname);
}


// ---------- v26: অফলাইন কিউ (নেট না থাকলে এন্ট্রি জমা, নেট এলেই সিঙ্ক) ----------
const QUEUE_KEY = "month_offline_queue";
function isNetErr(e) { return !!e && (e.name === "TypeError" || e instanceof TypeError); }
function loadQueue() { try { return JSON.parse(localStorage.getItem(QUEUE_KEY) || "[]"); } catch { return []; } }
function saveQueue(q) { try { localStorage.setItem(QUEUE_KEY, JSON.stringify(q)); } catch {} }
function enqueueTxn(payload) {
  const q = loadQueue();
  q.push({ ...payload, _queuedAt: Date.now() });
  saveQueue(q);
  return q.length;
}
async function syncOfflineQueue() {
  let q = loadQueue();
  if (!q.length) return;
  let sent = 0;
  while (q.length) {
    const { _queuedAt, ...payload } = q[0];
    try {
      const res = await apiFetch("/api/transactions", {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload),
      });
      if (!res.ok) break;
      q.shift(); sent++;
    } catch { break; }
  }
  saveQueue(q);
  if (sent) { toast(`অফলাইনে রাখা ${bnNum(sent)}টি এন্ট্রি সিঙ্ক হয়েছে ✓`); buzz(15); await loadAll(); }
}
window.addEventListener("online", () => { syncOfflineQueue(); });

// ---------- v26: আইডল অটো-লক (৫ মিনিট নিষ্ক্রিয় থাকলে লগআউট) ----------
const IDLE_MS = 5 * 60 * 1000;
let idleTimer = null, idleWarnTimer = null, idleLastPoke = 0;
function armIdleLock() {
  clearTimeout(idleTimer);
  clearTimeout(idleWarnTimer);
  idleTimer = setTimeout(() => {
    try { sessionStorage.removeItem(TOKEN_KEY); } catch {}
    location.replace("./login.html");
  }, IDLE_MS);
  // লগআউটের ৩০ সেকেন্ড আগে সতর্কতা — "আরও সময় দিন" চাপলে আবার পূর্ণ সময়
  idleWarnTimer = setTimeout(() => {
    toast("⏰ ৩০ সেকেন্ড পরে অটো-লগআউট হবে", "", {
      label: "আরও সময় দিন",
      timeoutMs: 30000,
      onClick: () => pokeIdle(true),
    });
  }, Math.max(IDLE_MS - 30000, 1000));
}
function pokeIdle(force) {
  const now = Date.now();
  if (!force && now - idleLastPoke < 1000) return;
  idleLastPoke = now;
  const t = $("#toast");
  if (t && t.classList.contains("show") && /লগআউট/.test(t.textContent)) { t.classList.remove("show"); clearTimeout(toast._timer); }
  armIdleLock();
}
["mousemove", "touchstart", "keydown", "click", "scroll"].forEach((ev) => document.addEventListener(ev, pokeIdle, { passive: true }));
armIdleLock();

// ---------- v26: Pull-to-refresh (মোবাইলে উপরে টান) ----------
let ptrStartY = null, ptrReady = false;
document.addEventListener("touchstart", (e) => {
  ptrReady = false;
  if (e.target && e.target.closest && e.target.closest(".sheet, .drawer")) { ptrStartY = null; return; }
  ptrStartY = (window.scrollY <= 0 && e.touches && e.touches[0]) ? e.touches[0].clientY : null;
}, { passive: true });
document.addEventListener("touchmove", (e) => {
  if (ptrStartY == null || !e.touches || !e.touches[0]) return;
  const dy = e.touches[0].clientY - ptrStartY;
  const ptr = $("#ptr");
  if (!ptr) return;
  if (dy > 12) {
    ptr.hidden = false;
    ptrReady = dy > 80;
    ptr.textContent = ptrReady ? "⟳ ছেড়ে দিন — রিফ্রেশ হবে" : "⟳ আরেকটু টানুন…";
  }
}, { passive: true });
document.addEventListener("touchend", async () => {
  const ptr = $("#ptr");
  if (ptr) ptr.hidden = true;
  const go = ptrReady;
  ptrReady = false; ptrStartY = null;
  if (go) { buzz(12); await loadAll(); toast("রিফ্রেশ হয়েছে ✓"); }
}, { passive: true });

// ---------- v26: কিবোর্ড শর্টকাট (ডেস্কটপ: 1–6 ট্যাব, N নতুন এন্ট্রি, / সার্চ) ----------
document.addEventListener("keydown", (e) => {
  const t = e.target;
  if (!t || e.metaKey || e.ctrlKey || e.altKey) return;
  if (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.tagName === "SELECT" || t.isContentEditable) return;
  const tabs = ["dashboard", "add", "list", "diary", "bazar", "loans"];
  if (e.key >= "1" && e.key <= "6") activateTab(tabs[Number(e.key) - 1]);
  else if (e.key === "n" || e.key === "N") {
    activateTab("add");
    setTimeout(() => { const a = $("#amount"); if (a) a.focus(); }, 30);
  } else if (e.key === "/") {
    e.preventDefault();
    activateTab("list");
    setTimeout(() => { const s = $("#search"); if (s) s.focus(); }, 30);
  }
});

// ---------- v26: সঞ্চয় লক্ষ্যের রিং (হিরো কার্ডে) ----------
function renderGoalRing() {
  const wrap = $("#goalRing");
  if (!wrap) return;
  const goal = Number(state.budget.goal || 0);
  const saved = state.lastSummary ? Math.max(0, Number(state.lastSummary.balance || 0)) : 0;
  if (!(goal > 0)) { wrap.hidden = true; return; }
  wrap.hidden = false;
  const pct = Math.min(100, Math.round((saved / goal) * 100));
  const fill = $("#goalRingFill");
  if (fill) fill.style.strokeDashoffset = String(163.4 * (1 - pct / 100));
  const pctEl = $("#goalRingPct");
  if (pctEl) pctEl.textContent = bnNum(pct) + "%";
  wrap.title = `সঞ্চয় লক্ষ্য ${fmt(goal)} · এখন ${fmt(saved)} (${bnNum(pct)}%)`;
}

// ---------- v26: স্মার্ট ইনসাইট লাইন ----------
function renderInsights(cur, prev) {
  const el = $("#insightLine");
  if (!el) return;
  const parts = [];
  const cats = (cur.expenseByCategory || []).slice().sort((a, b) => Number(b.total || 0) - Number(a.total || 0));
  if (cats.length && Number(cats[0].total) > 0 && Number(cur.expense) > 0) {
    const share = Math.round((Number(cats[0].total) / Number(cur.expense)) * 100);
    parts.push(`সবচেয়ে বেশি খরচ <b>${esc(cats[0].category)}</b> খাতে — মোট খরচের ${bnNum(share)}%`);
  }
  if (prev && Number(prev.expense) > 0) {
    const d = Number(cur.expense) - Number(prev.expense);
    const pct = Math.round((Math.abs(d) / Number(prev.expense)) * 100);
    if (pct >= 3) parts.push(d > 0 ? `খরচ আগের সমান সময়ের তুলনায় ${bnNum(pct)}% <b>বেশি</b>` : `খরচ আগের সমান সময়ের তুলনায় ${bnNum(pct)}% <b>কম</b> 🎉`);
  }
  if (!parts.length) { el.hidden = true; return; }
  el.innerHTML = "💡 " + parts.join(" · ");
  el.hidden = false;
}

// ---------- v26: ট্র্যাশ (মুছে ফেলা এন্ট্রি ফেরত আনা) ----------
async function loadTrash() {
  const el = $("#trashList");
  if (!el) return;
  try {
    const rows = await (await apiFetch("/api/trash")).json();
    const list = Array.isArray(rows) ? rows : [];
    if (!list.length) { el.innerHTML = '<p class="empty">কোনো মুছে ফেলা এন্ট্রি নেই</p>'; return; }
    el.innerHTML = list.map((r) => `<div class="mini-row">
      <span class="recent-txn-main"><b>${esc(r.category) || "—"}</b><br><span class="row-sec">${r.section ? `${secIcon(r.section)} ${esc(r.section)}` : "—"} · ${esc(fmtDateBn(r.txn_date))}${r.deleted_at ? ` · মুছে ফেলা: ${esc(fmtDateBn(String(r.deleted_at).slice(0, 10)))}` : ""}</span></span>
      <span><b class="${r.type === "income" ? "amt-income" : "amt-expense"}">${r.type === "income" ? "+" : "-"}${fmt(r.amount).slice(1)}</b> <button class="ghost sm" data-trash-restore="${r.id}">↩ ফেরত</button> <button class="del-btn" data-trash-del="${r.id}" title="স্থায়ীভাবে মুছুন">✕</button></span>
    </div>`).join("");
  } catch (e) { console.error(e); }
}
$("#trashList").addEventListener("click", async (e) => {
  const resBtn = e.target.closest("[data-trash-restore]");
  const delBtn = e.target.closest("[data-trash-del]");
  if (resBtn) {
    try {
      const r = await apiFetch(`/api/trash/${resBtn.dataset.trashRestore}/restore`, { method: "POST" });
      if (r.ok) { toast("ফিরিয়ে আনা হয়েছে ✓"); buzz(15); await loadTrash(); await loadAll(); }
      else toast("ফেরত আনা যায়নি", "err");
    } catch { /* 401 handled by apiFetch redirect */ }
  } else if (delBtn) {
    if (!(await askConfirm("এই এন্ট্রিটি চিরতরে মুছে যাবে — আর ফেরত আনা যাবে না।"))) return;
    try {
      const r = await apiFetch(`/api/trash/${delBtn.dataset.trashDel}`, { method: "DELETE" });
      if (r.ok) { toast("স্থায়ীভাবে মোছা হয়েছে"); buzz(20); await loadTrash(); }
      else toast("মোছা যায়নি", "err");
    } catch { /* 401 handled by apiFetch redirect */ }
  }
});
$("#trashRefreshBtn").addEventListener("click", () => loadTrash());

// ---------- v26: বাজারের লক্ষ্য বাজেট ----------
$("#bazarTarget").addEventListener("change", () => {
  try { localStorage.setItem("month_bazar_target", $("#bazarTarget").value || ""); } catch {}
  loadShopping();
});


// ---------- v27: সহজ মোড (বড় লেখা ও বড় বাটন) ----------
function applyEasy(on) {
  document.body.classList.toggle("easy-mode", on);
  const b = $("#easyBtn");
  if (b) b.classList.toggle("active", on);
}
try { if (localStorage.getItem("month_easy") === "1") applyEasy(true); } catch {}
$("#easyBtn").addEventListener("click", () => {
  const on = !document.body.classList.contains("easy-mode");
  applyEasy(on);
  try { localStorage.setItem("month_easy", on ? "1" : "0"); } catch {}
  toast(on ? "সহজ মোড চালু — বড় লেখা ও বড় বাটন ✓" : "সহজ মোড বন্ধ");
  buzz(10);
});

// ---------- v27: অ্যাপের রঙ ----------
function applyAccent(name) {
  document.documentElement.dataset.accent = name;
  document.querySelectorAll(".accent-dot").forEach((dd) => dd.classList.toggle("sel", dd.dataset.accent === name));
}
try { applyAccent(localStorage.getItem("month_accent") || "indigo"); } catch { applyAccent("indigo"); }
document.querySelectorAll(".accent-dot").forEach((dd) => dd.addEventListener("click", () => {
  applyAccent(dd.dataset.accent);
  try { localStorage.setItem("month_accent", dd.dataset.accent); } catch {}
  toast("রঙ বদলে গেছে 🎨");
  buzz(10);
}));

// ---------- v27: মাস বদলের ◀ ▶ ----------
function bumpMonth(delta) {
  const inp = $("#monthPicker");
  if (!inp) return;
  const cur = inp.value && /^\d{4}-\d{2}$/.test(inp.value) ? inp.value : currentMonthKey(0);
  const [y, m] = cur.split("-").map(Number);
  const base = new Date(Date.UTC(y, m - 1 + delta, 1));
  const mk = `${base.getUTCFullYear()}-${String(base.getUTCMonth() + 1).padStart(2, "0")}`;
  inp.value = mk;
  const r = monthRangeOf(mk);
  setRange(r.from, r.to, "monthpicker");
  loadAll();
}
$("#monthPrevBtn").addEventListener("click", (e) => { e.preventDefault(); bumpMonth(-1); });
$("#monthNextBtn").addEventListener("click", (e) => { e.preventDefault(); bumpMonth(1); });

// ---------- v27: উপরে যাওয়ার বাটন ----------
const topBtn = $("#topBtn");
if (topBtn) {
  topBtn.hidden = true;
  window.addEventListener("scroll", () => { topBtn.hidden = window.scrollY <= 400; }, { passive: true });
  topBtn.addEventListener("click", () => {
    const rm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({ top: 0, behavior: rm ? "auto" : "smooth" });
  });
}

// ---------- v27: কথা বলে এন্ট্রি (ভয়েস) ----------
const BN_WORDS = { "শূন্য": 0, "এক": 1, "দুই": 2, "তিন": 3, "চার": 4, "পাঁচ": 5, "ছয়": 6, "সাত": 7, "আট": 8, "নয়": 9, "দশ": 10, "এগারো": 11, "বারো": 12, "তেরো": 13, "চৌদ্দ": 14, "পনেরো": 15, "ষোল": 16, "ষোলো": 16, "সতেরো": 17, "আঠারো": 18, "উনিশ": 19, "বিশ": 20, "ত্রিশ": 30, "চল্লিশ": 40, "পঞ্চাশ": 50, "ষাট": 60, "সত্তর": 70, "আশি": 80, "নব্বই": 90 };
function parseBnAmount(text) {
  const t = String(text || "").replace(/[০-৯]/g, (c) => String("০১২৩৪৫৬৭৮৯".indexOf(c)));
  const dig = t.match(/\d+(?:\.\d+)?/);
  if (dig) return Number(dig[0]);
  const words = t.split(/[\s,]+/).filter(Boolean);
  let result = 0, current = 0, seen = false;
  const SCALES = [["কোটি", 10000000], ["লক্ষ", 100000], ["লাখ", 100000], ["হাজার", 1000], ["শতক", 100], ["শত", 100], ["শো", 100], ["শ", 100]];
  for (const w of words) {
    if (w in BN_WORDS) { current += BN_WORDS[w]; seen = true; continue; }
    for (const [suf, mult] of SCALES) {
      if (w === suf) {
        if (mult >= 1000) { result += (current || 1) * mult; current = 0; }
        else current = (current || 1) * mult;
        seen = true; break;
      }
      // fused forms like পাঁচশ / দুইহাজার / তিনলাখ
      if (w.length > suf.length && w.endsWith(suf)) {
        const pre = w.slice(0, w.length - suf.length);
        if (pre in BN_WORDS) {
          const val = BN_WORDS[pre] * mult;
          if (mult >= 1000) { result += val; current = 0; } else current += val;
          seen = true;
        }
        break;
      }
    }
  }
  const total = result + current;
  return seen && total > 0 ? total : 0;
}
const VOICE_HINTS = [
  ["বাজার", "expense", "খাদ্য", "বাজার/কাঁচামাল"],
  ["চা", "expense", "খাদ্য", "চা/নাস্তা"],
  ["নাস্তা", "expense", "খাদ্য", "চা/নাস্তা"],
  ["ভাড়া", "expense", "বাসা/আবাসন", "বাড়ি ভাড়া"],
  ["বিদ্যুৎ", "expense", "বাসা/আবাসন", "বিদ্যুৎ"],
  ["কারেন্ট", "expense", "বাসা/আবাসন", "বিদ্যুৎ"],
  ["গ্যাস", "expense", "বাসা/আবাসন", "গ্যাস"],
  ["ইন্টারনেট", "expense", "বাসা/আবাসন", "ইন্টারনেট"],
  ["ওষুধ", "expense", "স্বাস্থ্য", "ওষুধ"],
  ["ডাক্তার", "expense", "স্বাস্থ্য", "ডাক্তার"],
  ["রিচার্জ", "expense", "যোগাযোগ", "মোবাইল রিচার্জ"],
  ["মোবাইল", "expense", "যোগাযোগ", "মোবাইল রিচার্জ"],
  ["পেট্রোল", "expense", "যাতায়াত", "ফুয়েল/পেট্রোল"],
  ["ফুয়েল", "expense", "যাতায়াত", "ফুয়েল/পেট্রোল"],
  ["তেল", "expense", "যাতায়াত", "ফুয়েল/পেট্রোল"],
  ["বেতন", "income", "আয়ের উৎস", "বেতন"],
  ["ব্যবসা", "income", "আয়ের উৎস", "ব্যবসা"],
];
$("#voiceBtn").addEventListener("click", () => {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) { toast("দুঃখিত, এই ব্রাউজারে ভয়েস লেখা চলবে না — Chrome-এ চেষ্টা করুন", "err"); return; }
  const btn = $("#voiceBtn");
  let rec;
  try { rec = new SR(); } catch { toast("ভয়েস শুরু করা যায়নি", "err"); return; }
  rec.lang = "bn-BD";
  rec.interimResults = false;
  rec.maxAlternatives = 1;
  btn.classList.add("listening");
  const origLabel = btn.textContent;
  btn.textContent = "🎤 শুনছি… বলুন";
  const done = () => { btn.classList.remove("listening"); btn.textContent = origLabel; };
  rec.onresult = (e) => {
    let transcript = "";
    try { transcript = e.results[0][0].transcript || ""; } catch {}
    transcript = transcript.trim();
    if (!transcript) return;
    const amt = parseBnAmount(transcript);
    resetForm();
    for (const [kw, type, section, category] of VOICE_HINTS) {
      if (transcript.includes(kw)) {
        $(`input[name="type"][value="${type}"]`).checked = true;
        fillSections(type, section);
        if (categoriesFor(type, section).includes(category)) $("#category").value = category;
        break;
      }
    }
    if (amt > 0) $("#amount").value = amt;
    $("#note").value = transcript;
    toast(`শুনেছি: "${transcript}" — দেখে সেভ করুন`);
    buzz(15);
    setTimeout(() => { const a = $("#amount"); if (a) a.focus(); }, 60);
  };
  rec.onerror = () => toast("ভয়েস শোনা যায়নি — আবার চেষ্টা করুন", "err");
  rec.onend = done;
  try { rec.start(); } catch { done(); toast("ভয়েস শুরু করা যায়নি", "err"); }
});

// ---------- v27: লিস্ট থেকে এক ট্যাপে রিপিট ----------
async function repeatRow(row) {
  const payload = {
    type: row.type, section: row.section || "", category: row.category || "",
    amount: row.amount, note: row.note || "", person: row.person || "", txn_date: todayStr(),
  };
  try {
    const res = await apiFetch("/api/transactions", {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload),
    });
    if (res.ok) { toast("একই এন্ট্রি আবার যোগ হয়েছে ✓"); buzz(15); await loadAll(); }
    else toast("যোগ করা যায়নি", "err");
  } catch (err) {
    if (isNetErr(err)) {
      enqueueTxn(payload);
      toast("📴 নেট নেই — এন্ট্রিটি কিউতে রাখা হয়েছে, নেট এলেই যোগ হবে", "err");
    }
  }
}

// ---------- v27: কার জন্য খরচ (person tag) ----------
function rememberPerson(name) {
  const n = (name || "").trim();
  if (!n) return;
  try {
    const a = JSON.parse(localStorage.getItem("month_people") || "[]");
    if (!a.includes(n)) { a.unshift(n); localStorage.setItem("month_people", JSON.stringify(a.slice(0, 20))); }
    syncPersonLists(state.lastRows || []);
  } catch {}
}
function syncPersonLists(rows) {
  const names = new Set();
  try { (JSON.parse(localStorage.getItem("month_people") || "[]")).forEach((x) => names.add(x)); } catch {}
  (rows || []).forEach((r) => { if (r.person) names.add(r.person); });
  const dl = $("#personSuggest");
  if (dl) dl.innerHTML = [...names].map((n) => `<option value="${esc(n)}"></option>`).join("");
  const sel = $("#filterPerson");
  if (sel) {
    const cur = state.filterPerson || "";
    sel.innerHTML = ["", ...names].map((n) => `<option value="${esc(n)}"${n === cur ? " selected" : ""}>${n ? esc(n) : "সবার জন্য"}</option>`).join("");
  }
}

// ---------- v27: আজকের ধারের মেয়াদ সতর্কতা ----------
function renderDueLine(enriched) {
  const el = $("#dueTodayLine");
  if (!el) return;
  const today = todayStr();
  const dueToday = enriched.filter((l) => l.due_date === today && l.remaining > 0);
  const overdue = enriched.filter((l) => l.due_date && l.due_date < today && l.remaining > 0);
  if (!dueToday.length && !overdue.length) { el.hidden = true; return; }
  const parts = [];
  if (dueToday.length) parts.push(`আজ মেয়াদ: ${dueToday.map((l) => esc(l.person)).join(", ")}`);
  if (overdue.length) parts.push(`মেয়াদ পেরিয়েছে: ${bnNum(overdue.length)}টি ধার`);
  el.innerHTML = "⏰ " + parts.join(" · ") + " — দেখতে চাপ দিন";
  el.hidden = false;
}
$("#dueTodayLine").addEventListener("click", () => activateTab("loans"));

// ---------- v27: বাজারের লিস্ট পাঠানো ----------
$("#shopShareBtn").addEventListener("click", async () => {
  const s = state.lastShopping;
  const items = s && Array.isArray(s.items) ? s.items : [];
  if (!items.length) { toast("পাঠানোর মতো কোনো জিনিস নেই", "err"); return; }
  const lines = items.map((i) => {
    const mark = Number(i.transferred) === 1 ? "✓ খরচে গেছে" : Number(i.done) === 1 ? "☑ কেনা" : "☐";
    const price = Number(i.price) > 0 ? ` — ${fmt(i.price)}` : "";
    return `${mark} ${i.item}${i.qty ? ` × ${i.qty}` : ""}${price}`;
  });
  const text = `🧾 বাজারের লিস্ট (${fmtDateBn(diaryDate)})\n${lines.join("\n")}\nমোট কেনা: ${fmt(s.ready_total || 0)}`;
  try {
    if (navigator.share) { await navigator.share({ title: "বাজারের লিস্ট", text }); return; }
    throw new Error("no-share");
  } catch (e) {
    if (e && e.name === "AbortError") return;
    try {
      await navigator.clipboard.writeText(text);
      toast("লিস্ট কপি হয়েছে ✓ — যেখানে খুশি পেস্ট করে পাঠান");
    } catch { toast("শেয়ার করা যায়নি", "err"); }
  }
});

// টপবার স্ক্রল শ্যাডো (প্রফেশনাল পলিশ)
window.addEventListener("scroll", () => {
  const tb = document.querySelector(".topbar");
  if (tb) tb.classList.toggle("scrolled", window.scrollY > 8);
}, { passive: true });

// PWA: service worker register + আপডেট চেক
if ("serviceWorker" in navigator) {
  window.addEventListener("load", () =>
    navigator.serviceWorker.register("./sw.js").catch(() => {}));
  // অ্যাপে ফিরে এলেই নতুন ভার্সন আছে কিনা দেখে নিন (পুরনো cache আটকে থাকলে ছাড়বে)
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) {
      navigator.serviceWorker.getRegistration()
        .then((r) => { if (r) r.update().catch(() => {}); })
        .catch(() => {});
    }
  });
  // নতুন SW নিয়ন্ত্রণ নিলে একবার রিলোড — পুরনো HTML/JS মিশ্রণ সঙ্গে সঙ্গে দূর হয়
  let swReloaded = false;
  navigator.serviceWorker.addEventListener("controllerchange", () => {
    if (swReloaded) return;
    swReloaded = true;
    location.reload();
  });
}

// PWA: install button (Android/Chrome prompt, iOS guidance)
(() => {
  const btn = $("#installBtn");
  if (!btn) return;
  let deferred = null;
  const isStandalone =
    window.matchMedia("(display-mode: standalone)").matches || window.navigator.standalone;
  const isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent);

  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    deferred = e;
    if (!isStandalone) btn.hidden = false;
  });
  window.addEventListener("appinstalled", () => { btn.hidden = true; deferred = null; });

  if (isIOS && !window.navigator.standalone) btn.hidden = false;

  btn.addEventListener("click", async () => {
    if (deferred) {
      deferred.prompt();
      try { await deferred.userChoice; } catch {}
      deferred = null;
      btn.hidden = true;
    } else {
      toast('iPhone: Share (⬆) বাটনে চাপ দিয়ে "Add to Home Screen" সিলেক্ট করুন');
    }
  });
})();
