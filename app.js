// মাস — frontend logic (vanilla JS)
// এই ফ্রন্টএন্ড GitHub Pages (https://dawah-x.github.io/Month/) থেকে সার্ভ হয়;
// ডেটা/API থাকে Cloudflare Worker-এ (D1 সহ) — নিচের API_BASE ঠিকানায়।
const API_BASE = "https://month.YOUR_SUBDOMAIN.workers.dev";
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

const $ = (s) => document.querySelector(s);
const state = { month: toMonthKey(new Date()), filterType: "", filterSection: "", search: "", editing: null };

function toMonthKey(d) { return d.toISOString().slice(0, 7); }
function todayStr() { return new Date().toISOString().slice(0, 10); }
function fmt(n) { return "৳" + (Number(n) || 0).toLocaleString("en-IN", { maximumFractionDigits: 2 }); }
function esc(s) {
  return String(s ?? "").replace(/[&<>"']/g, (c) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}
function debounce(fn, ms = 250) { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; }
function toast(msg) {
  const t = $("#toast"); t.textContent = msg; t.classList.add("show");
  setTimeout(() => t.classList.remove("show"), 2200);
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
    const s = await (await apiFetch(`/api/summary?month=${state.month}`)).json();
    $("#sumIncome").textContent = fmt(s.income);
    $("#sumExpense").textContent = fmt(s.expense);
    $("#sumBalance").textContent = fmt(s.balance);
    $("#sumRate").textContent = s.savingsRate + "%";
    renderBySection(s.bySection || []);
    renderIncomeCats(s.incomeByCategory || []);
    renderDaily(s.byDay || []);
    $("#monthLabel").textContent = state.month;
  } catch (e) { console.error(e); }
}

async function loadTrend() {
  try {
    const data = await (await apiFetch("/api/trend?months=6")).json();
    renderTrend(data);
  } catch (e) { console.error(e); }
}

async function loadTransactions() {
  const p = new URLSearchParams({ month: state.month });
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
    renderTable(rows);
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

function renderTable(rows) {
  const body = $("#txnBody");
  if (!rows.length) {
    body.innerHTML = '<tr><td colspan="5" class="empty">কোনো রেকর্ড নেই</td></tr>';
    $("#countLine").textContent = ""; return;
  }
  body.innerHTML = rows.map((r) => {
    const inc = r.type === "income";
    const sign = inc ? "+" : "-";
    return `<tr data-id="${r.id}">
      <td>${esc(r.txn_date.slice(5))}</td>
      <td class="row-sec">${esc(r.section) || "—"}</td>
      <td>${esc(r.category) || "—"}<br><span class="row-sec">${esc(r.note) || ""}</span></td>
      <td class="num ${inc ? "amt-income" : "amt-expense"}">${sign}${fmt(r.amount).slice(1)}</td>
      <td class="num">
        <button class="edit-btn" data-edit="${r.id}" title="এডিট">✎</button>
        <button class="del-btn" data-del="${r.id}" title="মুছুন">✕</button>
      </td></tr>`;
  }).join("");
  $("#countLine").textContent = `মোট ${rows.length} টি লেনদেন`;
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

$("#txnBody").addEventListener("click", async (e) => {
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
      const row = await (await apiFetch(`/api/transactions?month=${state.month}`)).json();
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

$("#month").addEventListener("change", (e) => { state.month = e.target.value || toMonthKey(new Date()); loadAll(); });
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
    const rows = await (await apiFetch(`/api/transactions?month=${state.month}`)).json();
    if (!rows.length) { toast("এক্সপোর্ট করার ডেটা নেই"); return; }
    const head = "তারিখ,ধরন,সেকশন,ক্যাটাগরি,পরিমাণ,নোট\n";
    const body = rows.map((r) =>
      [r.txn_date, r.type, r.section || "", r.category || "", r.amount, (r.note || "").replace(/,/g, " ")]
        .map((v) => `"${v}"`).join(",")).join("\n");
    const blob = new Blob([head + body], { type: "text/csv;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `month-${state.month}.csv`; a.click();
    toast("CSV ডাউনলোড হয়েছে");
  } catch { /* 401 handled by apiFetch redirect */ }
});

$("#logoutBtn").addEventListener("click", async () => {
  try { await apiFetch("/api/logout", { method: "POST" }); } catch {}
  localStorage.removeItem(TOKEN_KEY);
  location.replace("./login.html");
});

// ---------- init ----------
$("#month").value = state.month;
resetForm();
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
