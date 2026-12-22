// মাস — frontend logic (vanilla JS)
// এই ফ্রন্টএন্ড GitHub Pages (https://dawah-x.github.io/Month/) থেকে সার্ভ হয়;
// ডেটা/API থাকে Cloudflare Worker-এ (D1 সহ) — নিচের API_BASE ঠিকানায়।
const API_BASE = "https://month.ead123628.workers.dev";
const TOKEN_KEY = "month_token";

// পরিবারের সব ইনকাম ও এক্সপেন্স সেকশন + ক্যাটাগরি
const TAXONOMY = {
  income: {
    "আয়ের উৎস": ["বেতন", "ব্যবসা", "ফ্রিল্যান্স", "বোনাস", "ভাড়া থেকে আয়", "সুদ/বিনিয়োগ", "ঘরোয়া বিক্রয়", "অনুদান/উপহার", "অন্যান্য আয়"],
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
    "ঋণ": ["ঋণ পরিশোধ", "কিস্তি"],
    "বিশেষ অনুষ্ঠান": ["ঈদ/পূজা", "জন্মদিন", "বিয়ে", "শোক/কন্ডোলেন্স"],
    "ব্যক্তিগত": ["পার্সোনাল কেয়ার", "সেলুন", "জিম"],
    "অন্যান্য": ["অন্যান্য খরচ"],
  },
};

const BN_MONTHS = ["জানুয়ারি", "ফেব্রুয়ারি", "মার্চ", "এপ্রিল", "মে", "জুন", "জুলাই", "আগস্ট", "সেপ্টেম্বর", "অক্টোবর", "নভেম্বর", "ডিসেম্বর"];
const PALETTE = ["#6366f1", "#0ea5e9", "#10b981", "#f59e0b", "#ef4444", "#8b5cf6", "#ec4899", "#14b8a6", "#f97316", "#64748b", "#84cc16", "#06b6d4", "#eab308", "#f43f5e"];

const $ = (s) => document.querySelector(s);
const state = {
  rangeFrom: "", rangeTo: "", preset: "month",
  filterType: "", filterSection: "", search: "", editing: null,
  lastSummary: null,
  budget: { total: 0, sections: {} },
};
let diaryDate = todayStr();

function toMonthKey(d) { return d.toISOString().slice(0, 7); }
function todayStr() { return new Date().toISOString().slice(0, 10); }
function fmt(n) { return "৳" + (Number(n) || 0).toLocaleString("en-IN", { maximumFractionDigits: 2 }); }
function fmtDateBn(iso) {
  const [y, m, d] = iso.split("-").map(Number);
  return `${d} ${BN_MONTHS[m - 1]} ${y}`;
}
function esc(s) {
  return String(s ?? "").replace(/[&<>"']/g, (c) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}
function debounce(fn, ms = 250) { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; }
function buzz(ms = 8) { try { if (navigator.vibrate) navigator.vibrate(ms); } catch {} }
function toast(msg, type) {
  const t = $("#toast");
  t.textContent = msg;
  t.className = "toast" + (type === "err" ? " err" : "") + " show";
  setTimeout(() => t.classList.remove("show"), 2200);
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
  el.hidden = false;
  requestAnimationFrame(() => el.classList.add("show"));
}
function closeSheet(sel) {
  const el = $(sel);
  el.classList.remove("show");
  setTimeout(() => { el.hidden = true; }, 180);
}

let confirmResolver = null;
function askConfirm(text) {
  return new Promise((resolve) => {
    confirmResolver = resolve;
    $("#confirmText").textContent = text || "এই এন্ট্রিটি চিরতরে মুছে যাবে।";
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
  if (f && t && f.slice(0, 7) === t.slice(0, 7))
    return `${BN_MONTHS[Number(f.slice(5, 7)) - 1]} ${f.slice(0, 4)} এর হিসাব`;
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
function getToken() { return localStorage.getItem(TOKEN_KEY) || ""; }

async function apiFetch(path, options = {}) {
  const headers = { ...(options.headers || {}) };
  const t = getToken();
  if (t) headers["Authorization"] = "Bearer " + t;
  const res = await fetch(API_BASE + path, { ...options, headers });
  if (res.status === 401) {
    localStorage.removeItem(TOKEN_KEY);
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
    const o = document.createElement("option"); o.value = s; o.textContent = s;
    if (s === selected) o.selected = true; sel.appendChild(o);
  });
  fillCategories(type, sel.value);
}
function fillCategories(type, section, selected) {
  const sel = $("#category"); sel.innerHTML = "";
  categoriesFor(type, section).forEach((c) => {
    const o = document.createElement("option"); o.value = c; o.textContent = c;
    if (c === selected) o.selected = true; sel.appendChild(o);
  });
}

// ---------- data ----------
async function loadAll() {
  await Promise.all([
    loadSummary(), loadTrend(), loadTransactions(),
    loadToday(), loadTodayMenu(), loadSettings(), loadSales(),
  ]);
  renderBudget();
  if (state.lastSummary) renderDonut(state.lastSummary.bySection || []);
}

async function loadSummary() {
  try {
    const s = await (await apiFetch(`/api/summary?${rangeParams()}`)).json();
    state.lastSummary = s;
    animateNum($("#sumBalance"), s.balance);
    animateNum($("#sumIncome"), s.income);
    animateNum($("#sumExpense"), s.expense);
    animateNum($("#sumRate"), s.savingsRate, (v) => Math.round(v) + "%");
    renderDonut(s.bySection || []);
    renderIncomeCats(s.incomeByCategory || []);
    renderDaily((s.byDay || []).slice(0, 31));
  } catch (e) { console.error(e); }
}

async function loadToday() {
  try {
    const t = todayStr();
    const s = await (await apiFetch(`/api/summary?from=${t}&to=${t}`)).json();
    $("#todayIncome").textContent = fmt(s.income);
    $("#todayExpense").textContent = fmt(s.expense);
    const netEl = $("#todayNet");
    const net = s.balance;
    netEl.textContent = (net >= 0 ? "+" : "-") + fmt(Math.abs(net)).slice(1);
    netEl.className = net >= 0 ? "amt-income" : "amt-expense";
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
      (extras ? `<div class="menu-line"><span>🍳 অতিরিক্ত</span><span>${extras}টি রান্না</span></div>` : "");
  } catch (e) { console.error(e); }
}

async function loadSettings() {
  try {
    const d = await (await apiFetch("/api/settings")).json();
    state.budget.total = Number(d.monthly_budget || 0) || 0;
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
  try {
    let rows = await (await apiFetch(`/api/transactions?${p}`)).json();
    if (state.search) {
      const q = state.search.toLowerCase();
      rows = rows.filter((r) =>
        (r.section || "").toLowerCase().includes(q) ||
        (r.category || "").toLowerCase().includes(q) ||
        (r.note || "").toLowerCase().includes(q));
    }
    renderGrouped(rows);
  } catch (e) { console.error(e); }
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
}

function renderExtras(extras) {
  const el = $("#extraList");
  if (!extras.length) { el.innerHTML = '<p class="empty">কোনো অতিরিক্ত রান্না নেই</p>'; return; }
  el.innerHTML = extras.map((x) =>
    `<div class="mini-row"><span>🍳 ${esc(x.title)}${x.note ? ` <span class="row-sec">${esc(x.note)}</span>` : ""}</span><button class="del-btn" data-extra-del="${x.id}" title="মুছুন">✕</button></div>`).join("");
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

async function loadRecentMeals() {
  try {
    const to = todayStr();
    const d = new Date();
    d.setDate(d.getDate() - 6);
    const from = d.toISOString().slice(0, 10);
    const rows = await (await apiFetch(`/api/meals?from=${from}&to=${to}`)).json();
    const el = $("#recentMeals");
    const filled = rows.filter((r) => r.breakfast || r.lunch || r.dinner);
    if (!filled.length) { el.innerHTML = '<p class="empty">গত ৭ দিনে কোনো মেনু লেখা হয়নি</p>'; return; }
    el.innerHTML = filled.map((r) => {
      const parts = [];
      if (r.breakfast) parts.push("সকাল: " + r.breakfast);
      if (r.lunch) parts.push("দুপুর: " + r.lunch);
      if (r.dinner) parts.push("রাত: " + r.dinner);
      return `<button class="recent-row" data-meal-date="${esc(r.date)}"><span class="recent-date">${esc(fmtDateBn(r.date))}</span><span class="recent-text">${esc(parts.join(" · "))}</span></button>`;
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
    return `<div class="legend-row">
      <span class="dot" style="background:${PALETTE[i % PALETTE.length]}"></span>
      <span class="legend-name">${esc(r.section)}</span>
      <span class="legend-pct ${over ? "over" : ""}">${pct}%</span>
      <span class="legend-amt">${fmt(r.total)}${b > 0 ? ` <span class="legend-budget">/ ${fmt(b)}</span>` : ""}</span>
    </div>`;
  }).join("");
  el.innerHTML = `
    <svg viewBox="0 0 180 180" class="donut" role="img" aria-label="সেকশন ওয়াইজ খরচের চার্ট">
      ${seg}
      <text x="50%" y="47%" text-anchor="middle" class="donut-num">${fmt(total)}</text>
      <text x="50%" y="58%" text-anchor="middle" class="donut-lbl">মোট খরচ</text>
    </svg>
    <div class="donut-legend">${legend}</div>`;
}

function renderBudget() {
  const body = $("#budgetBody");
  if (!body) return;
  const total = state.budget.total || 0;
  const secs = state.budget.sections || {};
  const keys = Object.keys(secs).filter((k) => Number(secs[k]) > 0);
  if (!total && !keys.length) {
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
        <span class="${over ? "amt-expense" : "amt-income"}"><b>${Math.round((spend / total) * 100)}%</b>${over ? " · বেশি খরচ!" : ""}</span>
      </div>
      <div class="budget-bar"><div class="budget-fill ${over ? "over" : ""}" style="width:${pct}%"></div></div>`;
  }
  if (keys.length) {
    html += '<div class="budget-sec-list">' + keys.map((k) => {
      const s = bySec[k] || 0, b = Number(secs[k]);
      const p = Math.min((s / b) * 100, 100);
      const over = s > b;
      return `<div class="budget-sec-row">
        <span class="legend-name">${esc(k)}</span>
        <div class="budget-bar sm"><div class="budget-fill ${over ? "over" : ""}" style="width:${p}%"></div></div>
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
      <div class="trend-m">${d.month.slice(2)}</div>
    </div>`).join("");
}

function renderDaily(days) {
  const el = $("#dailyChart");
  if (!days.length) { el.innerHTML = '<p class="empty">কোনো রেকর্ড নেই</p>'; return; }
  const max = Math.max(...days.flatMap((d) => [d.income, d.expense]), 1);
  el.innerHTML = days.map((d) => `
    <div class="day-row">
      <div class="day-label">${esc(d.txn_date.slice(5))}</div>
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
  return `<tr data-id="${r.id}">
    <td class="row-sec">${esc(r.section) || "—"}</td>
    <td>${esc(r.category) || "—"}<br><span class="row-sec">${esc(r.note) || ""}</span></td>
    <td class="num ${inc ? "amt-income" : "amt-expense"}">${sign}${fmt(r.amount).slice(1)}</td>
    <td class="num">
      <button class="edit-btn" data-edit="${r.id}" title="এডিট">✎</button>
      <button class="del-btn" data-del="${r.id}" title="মুছুন">✕</button>
    </td></tr>`;
}

// প্রতিদিন আলাদা গ্রুপে লিস্ট (দিনের হেডারে ওই দিনের আয়/খরচ/নেট)
function renderGrouped(rows) {
  const wrap = $("#txnList");
  if (!rows.length) {
    wrap.innerHTML = '<p class="empty">কোনো রেকর্ড নেই</p>';
    $("#countLine").textContent = "";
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
        <span class="day-title">${esc(fmtDateBn(date))}</span>
        <span class="day-nums">আয় <span class="amt-income">${fmt(inc)}</span> · খরচ <span class="amt-expense">${fmt(exp)}</span> · নেট <span class="${net >= 0 ? "amt-income" : "amt-expense"}">${net >= 0 ? "+" : "-"}${fmt(Math.abs(net)).slice(1)}</span></span>
      </div>
      <div class="table-wrap">
        <table>
          <thead><tr><th>সেকশন</th><th>ক্যাটাগরি</th><th class="num">পরিমাণ</th><th></th></tr></thead>
          <tbody>${items.map(rowHtml).join("")}</tbody>
        </table>
      </div>
    </div>`;
  });
  wrap.innerHTML = html;
  $("#countLine").textContent = `মোট ${rows.length} টি লেনদেন · ${groups.size} দিন`;
}

// ---------- events ----------
document.querySelectorAll(".navbtn").forEach((b) =>
  b.addEventListener("click", () => {
    document.querySelectorAll(".navbtn").forEach((x) => x.classList.remove("active"));
    document.querySelectorAll(".tab").forEach((x) => x.classList.remove("active"));
    b.classList.add("active");
    $("#tab-" + b.dataset.tab).classList.add("active");
    buzz(5);
    if (b.dataset.tab === "diary") { loadDiaryDay(); loadRecentMeals(); }
  }));

$('input[name="type"]').addEventListener("change", (e) => fillSections(e.target.value));
$("#section").addEventListener("change", (e) => fillCategories($('input[name="type"]:checked').value, e.target.value));

$("#txnForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const msg = $("#formMsg"); msg.textContent = ""; msg.className = "form-msg";
  const payload = {
    type: $('input[name="type"]:checked').value,
    section: $("#section").value,
    category: $("#category").value,
    amount: $("#amount").value,
    note: $("#note").value,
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
    if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error || "সেভ ব্যর্থ");
    msg.textContent = state.editing ? "আপডেট হয়েছে ✓" : "সফলভাবে সেভ হয়েছে ✓";
    msg.className = "form-msg ok";
    buzz(15);
    if (!state.editing) {
      try {
        localStorage.setItem("month_last_entry", JSON.stringify({
          type: payload.type, section: payload.section, category: payload.category,
        }));
      } catch {}
    }
    resetForm();
    await loadAll();
    document.querySelector('.navbtn[data-tab="dashboard"]').click();
  } catch (err) {
    msg.textContent = err.message === "unauthorized" ? "" : err.message;
    msg.className = "form-msg err";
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
    if (last.category && categoriesFor(last.type, last.section).includes(last.category))
      $("#category").value = last.category;
  } else {
    $('input[name="type"][value="income"]').checked = true;
    fillSections("income");
  }
  $("#txn_date").value = todayStr();
}

$("#txnList").addEventListener("click", async (e) => {
  const del = e.target.closest(".del-btn");
  const edit = e.target.closest(".edit-btn");
  if (del) {
    if (!(await askConfirm())) return;
    try {
      const r = await apiFetch(`/api/transactions/${del.dataset.del}`, { method: "DELETE" });
      if (r.ok) { toast("মুছে ফেলা হয়েছে ✓"); buzz(25); await loadAll(); }
      else toast("মুছতে সমস্যা হয়েছে", "err");
    } catch { /* 401 handled by apiFetch redirect */ }
  }
  if (edit) {
    try {
      const row = await (await apiFetch(`/api/transactions?${rangeParams()}`)).json();
      const item = row.find((x) => String(x.id) === edit.dataset.edit);
      if (!item) return;
      state.editing = item.id;
      $("#formTitle").textContent = "এডিট করুন";
      $("#submitBtn").textContent = "আপডেট করুন";
      $("#cancelEdit").hidden = false;
      $(`input[name="type"][value="${item.type}"]`).checked = true;
      fillSections(item.type, item.section);
      $("#category").value = item.category || "";
      $("#amount").value = item.amount;
      $("#note").value = item.note || "";
      $("#txn_date").value = item.txn_date;
      document.querySelector('.navbtn[data-tab="add"]').click();
    } catch { /* 401 handled by apiFetch redirect */ }
  }
});

// ---------- period controls ----------
document.querySelectorAll(".pchip").forEach((c) =>
  c.addEventListener("click", () => {
    const p = c.dataset.preset;
    if (p === "today") { const t = todayStr(); setRange(t, t, "today"); }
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
$("#filterSection").addEventListener("change", (e) => { state.filterSection = e.target.value; loadTransactions(); });
$("#search").addEventListener("input", debounce((e) => { state.search = e.target.value.trim(); loadTransactions(); }, 250));

// fill section filter
(function fillSectionFilter() {
  const sel = $("#filterSection");
  Object.keys(TAXONOMY.expense).forEach((s) => {
    const o = document.createElement("option"); o.value = s; o.textContent = s; sel.appendChild(o);
  });
})();

// budget modal: section inputs
(function buildBudgetInputs() {
  const wrap = $("#budgetSections");
  if (!wrap) return;
  wrap.innerHTML = Object.keys(TAXONOMY.expense).map((s) =>
    `<div class="field budget-sec-field"><label>${esc(s)}</label><input type="number" inputmode="decimal" min="0" placeholder="৳0" data-budget-sec="${esc(s)}"></div>`).join("");
})();

$("#budgetEditBtn").addEventListener("click", () => {
  $("#budgetTotal").value = state.budget.total || "";
  document.querySelectorAll("[data-budget-sec]").forEach((inp) => {
    inp.value = state.budget.sections[inp.dataset.budgetSec] || "";
  });
  openSheet("#budgetSheet");
});

$("#budgetSave").addEventListener("click", async () => {
  const total = Number($("#budgetTotal").value || 0);
  const secs = {};
  document.querySelectorAll("[data-budget-sec]").forEach((inp) => {
    const v = Number(inp.value || 0);
    if (v > 0) secs[inp.dataset.budgetSec] = v;
  });
  const btn = $("#budgetSave");
  btn.disabled = true; btn.textContent = "সেভ হচ্ছে…";
  try {
    const res = await apiFetch("/api/settings", {
      method: "PUT", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ monthly_budget: String(total || ""), section_budgets: JSON.stringify(secs) }),
    });
    if (!res.ok) throw new Error("save failed");
    state.budget.total = total;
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
  const text = `মাস — ${periodLabelText()}\nআয়: ${fmt(s.income || 0)}\nখরচ: ${fmt(s.expense || 0)}\nব্যালেন্স: ${fmt(s.balance || 0)}`;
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
        .map((v) => `"${v}"`).join(",")).join("\n");
    const blob = new Blob([head + body], { type: "text/csv;charset=utf-8" });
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
  localStorage.removeItem(TOKEN_KEY);
  location.replace("./login.html");
});

// ---------- diary events ----------
$("#diaryDate").addEventListener("change", (e) => {
  if (e.target.value) { diaryDate = e.target.value; loadDiaryDay(); }
});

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
  const price = Number($("#bazarPrice").value || 0);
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
  const amount = Number($("#saleAmount").value || 0);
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
  diaryDate = row.dataset.mealDate;
  $("#diaryDate").value = diaryDate;
  loadDiaryDay();
});

$("#menuEditBtn").addEventListener("click", () => {
  diaryDate = todayStr();
  $("#diaryDate").value = diaryDate;
  document.querySelector('.navbtn[data-tab="diary"]').click();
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

// ---------- init ----------
applyTheme(document.documentElement.dataset.theme === "dark" ? "dark" : "light");
resetForm();
{ const r = monthRangeOf(currentMonthKey(0)); setRange(r.from, r.to, "month"); }
$("#diaryDate").value = diaryDate;
if (!getToken()) {
  // পাসওয়ার্ড গেট: টোকেন না থাকলে লগইন পেজে পাঠাও
  location.replace("./login.html");
} else {
  loadAll();
  if (location.hash === "#add") document.querySelector('.navbtn[data-tab="add"]').click();
  else if (location.hash === "#list") document.querySelector('.navbtn[data-tab="list"]').click();
  else if (location.hash === "#diary") document.querySelector('.navbtn[data-tab="diary"]').click();
  if (location.hash) history.replaceState(null, "", location.pathname);
}

// PWA: service worker register
if ("serviceWorker" in navigator) {
  window.addEventListener("load", () =>
    navigator.serviceWorker.register("./sw.js").catch(() => {}));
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
