// মাস — frontend logic (vanilla JS)
// এই ফ্রন্টএন্ড GitHub Pages (https://dawah-x.github.io/Month/) থেকে সার্ভ হয়;
// ডেটা/API থাকে Cloudflare Worker-এ (D1 সহ) — নিচের API_BASE ঠিকানায়।
const API_BASE = "https://month.ead123628.workers.dev";
const TOKEN_KEY = "month_token";

// পরিবারের সব ইনকাম ও এক্সপেন্স সেকশন + ক্যাটাগরি
const TAXONOMY = {
  income: {
    "আয়ের উৎস": ["বেতন", "ব্যবসা", "ফ্রিল্যান্স", "বোনাস", "ভাড়া থেকে আয়", "সুদ/বিনিয়োগ", "অনুদান/উপহার", "অন্যান্য আয়"],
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

const $ = (s) => document.querySelector(s);
const state = {
  rangeFrom: "", rangeTo: "", preset: "month",
  filterType: "", filterSection: "", search: "", editing: null,
};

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
function toast(msg) {
  const t = $("#toast"); t.textContent = msg; t.classList.add("show");
  setTimeout(() => t.classList.remove("show"), 2200);
}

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
async function loadAll() { await Promise.all([loadSummary(), loadTrend(), loadTransactions()]); }

async function loadSummary() {
  try {
    const s = await (await apiFetch(`/api/summary?${rangeParams()}`)).json();
    $("#sumIncome").textContent = fmt(s.income);
    $("#sumExpense").textContent = fmt(s.expense);
    $("#sumBalance").textContent = fmt(s.balance);
    $("#sumRate").textContent = s.savingsRate + "%";
    renderBySection(s.bySection || []);
    renderIncomeCats(s.incomeByCategory || []);
    renderDaily((s.byDay || []).slice(0, 31));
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

// ---------- render ----------
function renderBySection(rows) {
  const el = $("#bySection");
  if (!rows.length) { el.innerHTML = '<p class="empty">কোনো খরচ নেই</p>'; return; }
  const max = Math.max(...rows.map((r) => r.total), 1);
  el.innerHTML = rows.map((r) => `
    <div class="bar-row">
      <span>${esc(r.section)}</span>
      <div class="bar-track"><div class="bar-fill" style="width:${(r.total / max) * 100}%"></div></div>
      <span class="bar-amt">${fmt(r.total)}</span>
    </div>`).join("");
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
  const btn = $("#submitBtn"); btn.disabled = true;
  try {
    const url = state.editing ? `/api/transactions/${state.editing}` : "/api/transactions";
    const method = state.editing ? "PUT" : "POST";
    const res = await apiFetch(url, {
      method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload),
    });
    if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error || "সেভ ব্যর্থ");
    msg.textContent = state.editing ? "আপডেট হয়েছে ✓" : "সফলভাবে সেভ হয়েছে ✓";
    msg.className = "form-msg ok";
    resetForm();
    await loadAll();
    document.querySelector('.navbtn[data-tab="dashboard"]').click();
  } catch (err) { msg.textContent = err.message; msg.className = "form-msg err"; }
  finally { btn.disabled = false; }
});

$("#cancelEdit").addEventListener("click", resetForm);

function resetForm() {
  state.editing = null;
  $("#editId").value = "";
  $("#formTitle").textContent = "নতুন এন্ট্রি যোগ করুন";
  $("#submitBtn").textContent = "সেভ করুন";
  $("#cancelEdit").hidden = true;
  $("#txnForm").reset();
  $('input[name="type"][value="income"]').checked = true;
  fillSections("income");
  $("#txn_date").value = todayStr();
}

$("#txnList").addEventListener("click", async (e) => {
  const del = e.target.closest(".del-btn");
  const edit = e.target.closest(".edit-btn");
  if (del) {
    if (!confirm("এই এন্ট্রিটি মুছে দিতে চান?")) return;
    try {
      const r = await apiFetch(`/api/transactions/${del.dataset.del}`, { method: "DELETE" });
      if (r.ok) { toast("মুছে ফেলা হয়েছে"); await loadAll(); }
      else alert("মুছতে সমস্যা");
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

$("#exportBtn").addEventListener("click", async () => {
  try {
    const rows = await (await apiFetch(`/api/transactions?${rangeParams()}`)).json();
    if (!rows.length) { toast("এক্সপোর্ট করার ডেটা নেই"); return; }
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
    toast("CSV ডাউনলোড হয়েছে");
  } catch { /* 401 handled by apiFetch redirect */ }
});

$("#logoutBtn").addEventListener("click", async () => {
  try { await apiFetch("/api/logout", { method: "POST" }); } catch {}
  localStorage.removeItem(TOKEN_KEY);
  location.replace("./login.html");
});

// ---------- init ----------
resetForm();
{ const r = monthRangeOf(currentMonthKey(0)); setRange(r.from, r.to, "month"); }
if (!getToken()) {
  // পাসওয়ার্ড গেট: টোকেন না থাকলে লগইন পেজে পাঠাও
  location.replace("./login.html");
} else {
  loadAll();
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
