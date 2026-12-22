// মাস — frontend logic (vanilla JS, no build step)

const $ = (sel) => document.querySelector(sel);

const state = {
  month: toMonthKey(new Date()),
  filterType: "",
  search: "",
};

// ---------- helpers ----------
function toMonthKey(d) {
  return d.toISOString().slice(0, 7); // YYYY-MM
}
function todayStr() {
  return new Date().toISOString().slice(0, 10);
}
function fmt(n) {
  const v = Number(n) || 0;
  return "৳" + v.toLocaleString("en-IN", { maximumFractionDigits: 2 });
}
function esc(s) {
  return String(s ?? "").replace(/[&<>"']/g, (c) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])
  );
}
function debounce(fn, ms = 250) {
  let t;
  return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); };
}

// ---------- data loading ----------
async function loadAll() {
  await Promise.all([loadSummary(), loadTransactions()]);
}

async function loadSummary() {
  try {
    const res = await fetch(`/api/summary?month=${state.month}`);
    const s = await res.json();
    $("#sumIncome").textContent = fmt(s.income);
    $("#sumExpense").textContent = fmt(s.expense);
    $("#sumBalance").textContent = fmt(s.balance);
    renderChart(s.byDay || []);
  } catch (e) {
    console.error(e);
  }
}

async function loadTransactions() {
  const params = new URLSearchParams({ month: state.month });
  if (state.filterType) params.set("type", state.filterType);
  try {
    const res = await fetch(`/api/transactions?${params}`);
    let rows = await res.json();

    if (state.search) {
      const q = state.search.toLowerCase();
      rows = rows.filter(
        (r) =>
          (r.category || "").toLowerCase().includes(q) ||
          (r.note || "").toLowerCase().includes(q)
      );
    }
    renderTable(rows);
  } catch (e) {
    console.error(e);
  }
}

// ---------- rendering ----------
function renderChart(days) {
  const el = $("#dailyChart");
  if (!days.length) {
    el.innerHTML = '<p class="empty">কোনো রেকর্ড নেই</p>';
    return;
  }
  const max = Math.max(...days.flatMap((d) => [d.income, d.expense]), 1);
  el.innerHTML = days
    .map((d) => {
      const incW = (d.income / max) * 100;
      const expW = (d.expense / max) * 100;
      return `
      <div class="day-row">
        <div class="day-label">${esc(d.txn_date)}</div>
        <div class="bars">
          <div class="bar-track"><div class="bar-fill income" style="width:${incW}%"></div></div>
          <div class="bar-track"><div class="bar-fill expense" style="width:${expW}%"></div></div>
          <div class="day-total">আয় ${fmt(d.income)} · খরচ ${fmt(d.expense)}</div>
        </div>
      </div>`;
    })
    .join("");
}

function renderTable(rows) {
  const body = $("#txnBody");
  const countLine = $("#countLine");
  if (!rows.length) {
    body.innerHTML = '<tr><td colspan="6" class="empty">কোনো রেকর্ড নেই</td></tr>';
    countLine.textContent = "";
    return;
  }
  body.innerHTML = rows
    .map((r) => {
      const isInc = r.type === "income";
      const amtCls = isInc ? "amt-income" : "amt-expense";
      const sign = isInc ? "+" : "-";
      return `
      <tr>
        <td>${esc(r.txn_date)}</td>
        <td><span class="tag ${r.type}">${isInc ? "আয়" : "খরচ"}</span></td>
        <td>${esc(r.category) || "—"}</td>
        <td>${esc(r.note) || "—"}</td>
        <td class="num ${amtCls}">${sign}${fmt(r.amount).slice(1)}</td>
        <td class="num"><button class="del-btn" data-id="${r.id}" title="মুছুন">✕</button></td>
      </tr>`;
    })
    .join("");
  countLine.textContent = `মোট ${rows.length} টি লেনদেন দেখানো হচ্ছে`;
}

// ---------- events ----------
$("#txnForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const msg = $("#formMsg");
  msg.textContent = "";
  msg.className = "form-msg";

  const payload = {
    type: document.querySelector('input[name="type"]:checked').value,
    amount: $("#amount").value,
    category: $("#category").value,
    note: $("#note").value,
    txn_date: $("#txn_date").value,
  };

  const btn = $("#submitBtn");
  btn.disabled = true;
  try {
    const res = await fetch("/api/transactions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || "সেভ করতে সমস্যা হয়েছে");
    }
    msg.textContent = "সফলভাবে সেভ হয়েছে ✓";
    msg.className = "form-msg ok";
    e.target.reset();
    $("#txn_date").value = todayStr();
    await loadAll();
  } catch (err) {
    msg.textContent = err.message;
    msg.className = "form-msg err";
  } finally {
    btn.disabled = false;
  }
});

$("#txnBody").addEventListener("click", async (e) => {
  const btn = e.target.closest(".del-btn");
  if (!btn) return;
  const id = btn.dataset.id;
  if (!confirm("এই এন্ট্রিটি মুছে দিতে চান?")) return;
  btn.disabled = true;
  try {
    const res = await fetch(`/api/transactions/${id}`, { method: "DELETE" });
    if (!res.ok) throw new Error("মুছতে সমস্যা");
    await loadAll();
  } catch (err) {
    alert(err.message);
    btn.disabled = false;
  }
});

$("#month").addEventListener("change", (e) => {
  state.month = e.target.value || toMonthKey(new Date());
  loadAll();
});
$("#filterType").addEventListener("change", (e) => {
  state.filterType = e.target.value;
  loadTransactions();
});
$("#search").addEventListener("input", debounce((e) => {
  state.search = e.target.value.trim();
  loadTransactions();
}, 250));

// ---------- init ----------
$("#month").value = state.month;
$("#txn_date").value = todayStr();
loadAll();
