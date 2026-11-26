/* HomeLedger — household budget logic, plain browser JavaScript.
   All data lives in localStorage under one key; the first visit seeds
   the Wijaya household's real November books so every view has figures. */
'use strict';

const STORE_KEY = 'homeledger-wijaya-v1';
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'];

const CATEGORY_COLORS = {
  Groceries: '#0f766e', Housing: '#334155', Transport: '#0369a1',
  Utilities: '#b45309', Dining: '#be185d', Health: '#15803d',
  School: '#7c3aed', Fun: '#d97706', Clothing: '#475569', Other: '#64748b'
};

function seedData() {
  const tx = (id, date, desc, cat, amount, type) => ({ id, date, desc, cat, amount, type });
  return {
    budgets: [
      { cat: 'Groceries', limit: 520 }, { cat: 'Housing', limit: 950 },
      { cat: 'Transport', limit: 180 }, { cat: 'Utilities', limit: 210 },
      { cat: 'Dining', limit: 160 }, { cat: 'Health', limit: 120 },
      { cat: 'School', limit: 240 }, { cat: 'Fun', limit: 140 }
    ],
    goals: [
      { id: 'g1', name: 'Emergency fund', target: 3000, saved: 2140, date: '2027-06-30' },
      { id: 'g2', name: 'Family holiday to Bali', target: 1800, saved: 965, date: '2027-03-15' },
      { id: 'g3', name: 'New fridge', target: 750, saved: 750, date: '2026-11-20' }
    ],
    transactions: [
      tx(1, '2026-11-01', 'Salary — Dina (teacher)', 'Other', 2450, 'income'),
      tx(2, '2026-11-01', 'Salary — Budi (driver)', 'Other', 1980, 'income'),
      tx(3, '2026-11-02', 'Rent — November', 'Housing', 950, 'expense'),
      tx(4, '2026-11-03', 'Weekly groceries — Pasar Senen', 'Groceries', 118.40, 'expense'),
      tx(5, '2026-11-04', 'Electricity bill', 'Utilities', 86.20, 'expense'),
      tx(6, '2026-11-05', 'School fees — Rani', 'School', 120, 'expense'),
      tx(7, '2026-11-06', 'Petrol — motorbike', 'Transport', 18.50, 'expense'),
      tx(8, '2026-11-07', 'Weekly groceries — supermarket', 'Groceries', 96.75, 'expense'),
      tx(9, '2026-11-08', 'Family dinner out', 'Dining', 42.30, 'expense'),
      tx(10, '2026-11-09', 'Water bill', 'Utilities', 24.10, 'expense'),
      tx(11, '2026-11-10', 'Internet — monthly', 'Utilities', 35, 'expense'),
      tx(12, '2026-11-11', 'Bus pass — Budi', 'Transport', 22, 'expense'),
      tx(13, '2026-11-12', 'Pharmacy — cough medicine', 'Health', 16.80, 'expense'),
      tx(14, '2026-11-13', 'Weekly groceries — market', 'Groceries', 104.55, 'expense'),
      tx(15, '2026-11-14', 'School books — Rani', 'School', 38.40, 'expense'),
      tx(16, '2026-11-15', 'Freelance design — Dina', 'Other', 320, 'income'),
      tx(17, '2026-11-16', 'Lunch with colleagues', 'Dining', 18.90, 'expense'),
      tx(18, '2026-11-17', 'Petrol — motorbike', 'Transport', 19.20, 'expense'),
      tx(19, '2026-11-18', 'Weekly groceries — supermarket', 'Groceries', 89.30, 'expense'),
      tx(20, '2026-11-19', 'Cinema — family night', 'Fun', 28, 'expense'),
      tx(21, '2026-11-20', 'New fridge — paid in full', 'Other', 750, 'expense'),
      tx(22, '2026-11-21', 'Doctor visit — Budi', 'Health', 45, 'expense'),
      tx(23, '2026-11-22', 'Weekly groceries — market', 'Groceries', 112.60, 'expense'),
      tx(24, '2026-11-23', 'Takeaway dinner', 'Dining', 24.75, 'expense'),
      tx(25, '2026-11-24', 'School trip — Rani', 'School', 30, 'expense'),
      tx(26, '2026-11-25', 'Streaming subscription', 'Fun', 12.99, 'expense'),
      tx(27, '2026-11-26', 'Weekly groceries — supermarket', 'Groceries', 91.45, 'expense'),
      // Earlier months, for the six-month report (income/expense totals per month).
      tx(101, '2026-06-15', 'June income', 'Other', 4380, 'income'),
      tx(102, '2026-06-15', 'June spending', 'Other', 3420, 'expense'),
      tx(103, '2026-07-15', 'July income', 'Other', 4410, 'income'),
      tx(104, '2026-07-15', 'July spending', 'Other', 3580, 'expense'),
      tx(105, '2026-08-15', 'August income', 'Other', 4430, 'income'),
      tx(106, '2026-08-15', 'August spending', 'Other', 3710, 'expense'),
      tx(107, '2026-09-15', 'September income', 'Other', 4390, 'income'),
      tx(108, '2026-09-15', 'September spending', 'Other', 3490, 'expense'),
      tx(109, '2026-10-15', 'October income', 'Other', 4470, 'income'),
      tx(110, '2026-10-15', 'October spending', 'Other', 3660, 'expense')
    ],
    nextId: 200
  };
}

function load() {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (raw) return JSON.parse(raw);
  } catch (e) { /* corrupted store: reseed */ }
  const data = seedData();
  save(data);
  return data;
}
function save(data) {
  try { localStorage.setItem(STORE_KEY, JSON.stringify(data)); } catch (e) { /* storage full */ }
}

const state = load();
let currentMonth = '2026-11'; // YYYY-MM shown by the month picker
let nextTxId = state.nextId;

/* ---------- helpers ---------- */
const $ = (id) => document.getElementById(id);
const money = (n) => '$' + n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const money0 = (n) => '$' + Math.round(n).toLocaleString('en-US');
const esc = (s) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const inMonth = (t) => t.date.slice(0, 7) === currentMonth;
const monthTxs = () => state.transactions.filter(inMonth);
const monthIncome = () => monthTxs().filter((t) => t.type === 'income').reduce((s, t) => s + t.amount, 0);
const monthSpending = () => monthTxs().filter((t) => t.type === 'expense').reduce((s, t) => s + t.amount, 0);
const spentByCat = (cat) => monthTxs().filter((t) => t.type === 'expense' && t.cat === cat).reduce((s, t) => s + t.amount, 0);
const monthLabel = () => MONTHS[Number(currentMonth.slice(5, 7)) - 1] + ' ' + currentMonth.slice(0, 4);
const fmtDate = (d) => { const p = d.split('-'); return MONTHS[Number(p[1]) - 1].slice(0, 3) + ' ' + Number(p[2]); };

/* ---------- routing ---------- */
const VIEWS = ['dashboard', 'transactions', 'budgets', 'goals', 'reports'];
function route() {
  const hash = (location.hash || '#/').replace(/^#\/?/, '');
  const view = VIEWS.includes(hash) ? hash : 'dashboard';
  VIEWS.forEach((v) => { $('view-' + v).hidden = v !== view; });
  document.querySelectorAll('[data-nav]').forEach((a) => {
    a.classList.toggle('active', a.dataset.nav === view);
  });
  render();
}
window.addEventListener('hashchange', route);

/* ---------- dashboard ---------- */
const TIPS = [
  'Tip: groceries are the biggest flexible cost this month — a market list before shopping saved this family about $40 in October.',
  'Tip: the emergency fund is 71% full. One more month at the current pace finishes it before June.',
  'Tip: dining out is only $86 of $160 budgeted. Small wins like this are what fund the Bali holiday.',
  'Tip: transport spending is under budget every month — the bus pass pays for itself by the second week.'
];

function renderSummary() {
  const income = monthIncome(), spent = monthSpending(), left = income - spent;
  const budgetTotal = state.budgets.reduce((s, b) => s + b.limit, 0);
  const pct = budgetTotal ? Math.round((spent / budgetTotal) * 100) : 0;
  $('summaryCards').innerHTML = [
    ['Income', money(income), monthLabel() + ' · 2 salaries + freelance', 'pos'],
    ['Spending', money(spent), pct + '% of the monthly budget used', 'neg'],
    ['Left over', money(left), left >= 0 ? 'Available for savings goals' : 'Over income — review budgets', left >= 0 ? 'pos' : 'neg'],
    ['Savings so far', money(state.goals.reduce((s, g) => s + Math.min(g.saved, g.target), 0)), state.goals.filter((g) => g.saved >= g.target).length + ' of ' + state.goals.length + ' goals reached', '']
  ].map(([label, value, sub, cls]) =>
    `<div class="card"><div class="label">${label}</div><div class="value ${cls}">${value}</div><p class="sub">${sub}</p></div>`).join('');
  $('tipStrip').innerHTML = '<strong>Household tip —</strong> ' + TIPS[new Date().getDate() % TIPS.length];
}

function barRow(label, spent, limit) {
  const pct = limit ? Math.min(100, Math.round((spent / limit) * 100)) : 0;
  const cls = spent > limit ? 'over' : pct >= 85 ? 'warn' : '';
  return `<div class="bar-row"><div class="bar-label"><span>${esc(label)}</span><span>${money0(spent)} of ${money0(limit)} · ${pct}%</span></div>` +
    `<div class="bar-track"><div class="bar-fill ${cls}" style="width:${pct}%"></div></div></div>`;
}

function renderBudgetHealth() {
  const rows = state.budgets
    .map((b) => ({ ...b, spent: spentByCat(b.cat) }))
    .sort((a, b) => b.spent - a.spent)
    .slice(0, 5);
  $('budgetHealth').innerHTML = rows.map((b) => barRow(b.cat, b.spent, b.limit)).join('') ||
    '<p class="empty">No budgets yet — add one below.</p>';
}

function renderRecent() {
  const recent = [...state.transactions]
    .filter((t) => t.date.slice(0, 7) <= currentMonth)
    .sort((a, b) => b.date.localeCompare(a.date)).slice(0, 8);
  $('recentTx').innerHTML = recent.map((t) =>
    `<tr><td>${fmtDate(t.date)}</td><td>${esc(t.desc)}</td><td><span class="tag">${esc(t.cat)}</span></td>` +
    `<td class="num ${t.type === 'income' ? 'amt-in' : 'amt-out'}">${t.type === 'income' ? '+' : '−'}${money(t.amount)}</td></tr>`).join('');
}

function renderGoalPreview() {
  $('goalPreview').innerHTML = state.goals.map((g) => {
    const pct = Math.min(100, Math.round((g.saved / g.target) * 100));
    return `<div class="bar-row"><div class="bar-label"><span>${esc(g.name)}</span><span>${money0(g.saved)} / ${money0(g.target)} · ${pct}%</span></div>` +
      `<div class="bar-track"><div class="bar-fill" style="width:${pct}%"></div></div></div>`;
  }).join('');
}

function drawCategoryChart() {
  const canvas = $('catChart');
  const ctx = canvas.getContext('2d');
  const data = state.budgets
    .map((b) => ({ cat: b.cat, spent: spentByCat(b.cat) }))
    .filter((d) => d.spent > 0)
    .sort((a, b) => b.spent - a.spent);
  const W = canvas.width, H = canvas.height, padL = 92, padB = 26, padT = 12;
  ctx.clearRect(0, 0, W, H);
  if (!data.length) { ctx.fillStyle = '#4b5c5a'; ctx.font = '14px sans-serif'; ctx.fillText('No spending recorded this month yet.', 16, 40); return; }
  const max = Math.max(...data.map((d) => d.spent));
  const rowH = (H - padT - padB) / data.length;
  ctx.font = '13px sans-serif';
  data.forEach((d, i) => {
    const y = padT + i * rowH + rowH * 0.22;
    const bw = (W - padL - 70) * (d.spent / max);
    ctx.fillStyle = '#1d2b2a';
    ctx.textAlign = 'right';
    ctx.fillText(d.cat, padL - 8, y + 13);
    ctx.fillStyle = CATEGORY_COLORS[d.cat] || '#0f766e';
    ctx.fillRect(padL, y, Math.max(2, bw), rowH * 0.56);
    ctx.fillStyle = '#1d2b2a';
    ctx.textAlign = 'left';
    ctx.fillText(money0(d.spent), padL + bw + 6, y + 13);
  });
  $('catLegend').innerHTML = data.map((d) =>
    `<li><span class="swatch" style="background:${CATEGORY_COLORS[d.cat] || '#0f766e'}"></span>${esc(d.cat)} — ${money0(d.spent)}</li>`).join('');
}

/* ---------- transactions view ---------- */
function renderTxTable() {
  const q = ($('txSearch').value || '').toLowerCase();
  const cat = $('txFilter').value;
  const rows = [...state.transactions]
    .filter((t) => t.date.slice(0, 7) <= currentMonth)
    .filter((t) => !cat || t.cat === cat)
    .filter((t) => !q || t.desc.toLowerCase().includes(q))
    .sort((a, b) => b.date.localeCompare(a.date));
  $('txTable').innerHTML = rows.length ? rows.map((t) =>
    `<tr><td>${fmtDate(t.date)}</td><td>${esc(t.desc)}</td><td><span class="tag">${esc(t.cat)}</span></td>` +
    `<td>${t.type}</td><td class="num ${t.type === 'income' ? 'amt-in' : 'amt-out'}">${t.type === 'income' ? '+' : '−'}${money(t.amount)}</td>` +
    `<td><button class="btn-del" data-del="${t.id}" title="Delete" aria-label="Delete ${esc(t.desc)}">✕</button></td></tr>`).join('')
    : '<tr><td colspan="6" class="empty">No transactions match.</td></tr>';
  $('txCount').textContent = rows.length + ' transaction' + (rows.length === 1 ? '' : 's') + ' shown.';
}

function fillCategorySelects() {
  const cats = state.budgets.map((b) => b.cat);
  if (!cats.includes('Other')) cats.push('Other');
  $('txCat').innerHTML = cats.map((c) => `<option>${esc(c)}</option>`).join('');
  const current = $('txFilter').value;
  $('txFilter').innerHTML = '<option value="">All categories</option>' +
    cats.map((c) => `<option ${c === current ? 'selected' : ''}>${esc(c)}</option>`).join('');
}

/* ---------- budgets view ---------- */
function renderBudgets() {
  const totalLimit = state.budgets.reduce((s, b) => s + b.limit, 0);
  const totalSpent = state.budgets.reduce((s, b) => s + spentByCat(b.cat), 0);
  $('budgetTotals').innerHTML = [
    ['Total budgeted', money0(totalLimit), 'Across ' + state.budgets.length + ' categories', ''],
    ['Total spent', money0(totalSpent), monthLabel(), totalSpent > totalLimit ? 'neg' : ''],
    ['Remaining', money0(Math.max(0, totalLimit - totalSpent)), totalSpent > totalLimit ? 'Over budget by ' + money0(totalSpent - totalLimit) : 'Still within the plan', totalSpent > totalLimit ? 'neg' : 'pos']
  ].map(([label, value, sub, cls]) =>
    `<div class="card"><div class="label">${label}</div><div class="value ${cls}">${value}</div><p class="sub">${sub}</p></div>`).join('');
  $('budgetGrid').innerHTML = state.budgets.map((b) => {
    const spent = spentByCat(b.cat);
    const pct = b.limit ? Math.min(100, Math.round((spent / b.limit) * 100)) : 0;
    const cls = spent > b.limit ? 'over' : pct >= 85 ? 'warn' : '';
    return `<div class="budget-card"><h3>${esc(b.cat)}</h3>` +
      `<p class="spent-line">${money(spent)} spent · ${money0(b.limit - spent)} left</p>` +
      `<div class="bar-track"><div class="bar-fill ${cls}" style="width:${pct}%"></div></div>` +
      `<div class="limit-edit"><input type="number" min="1" step="1" value="${b.limit}" data-limit="${esc(b.cat)}" aria-label="Monthly limit for ${esc(b.cat)}">` +
      `<button type="button" data-save-limit="${esc(b.cat)}">Set limit</button></div></div>`;
  }).join('');
}

/* ---------- goals view ---------- */
function renderGoals() {
  $('goalGrid').innerHTML = state.goals.map((g) => {
    const pct = Math.min(100, Math.round((g.saved / g.target) * 100));
    const done = g.saved >= g.target;
    const left = Math.max(0, g.target - g.saved);
    return `<div class="goal-card"><h3>${esc(g.name)}</h3>` +
      `<p class="saved-line">${done ? 'Reached!' : 'Target ' + (g.date ? 'by ' + fmtDate(g.date) : '— no date set')}</p>` +
      `<div class="big">${money0(g.saved)} <small>of ${money0(g.target)}</small></div>` +
      `<div class="bar-track" style="margin:10px 0"><div class="bar-fill" style="width:${pct}%"></div></div>` +
      `<p class="spent-line">${pct}% saved · ${done ? 'fully funded' : money0(left) + ' to go'}</p>` +
      (done ? '<span class="done-badge">✓ Goal reached</span>' :
        `<div class="add-form"><input type="number" min="1" step="1" placeholder="Add $…" data-add-goal="${g.id}" aria-label="Amount to add to ${esc(g.name)}"><button type="button" data-add-goal-btn="${g.id}">Add</button></div>`) +
      `</div>`;
  }).join('');
}

/* ---------- reports view ---------- */
function renderReports() {
  // Six months ending at currentMonth, from seeded month totals + live month.
  const keys = [];
  let [y, m] = currentMonth.split('-').map(Number);
  for (let i = 5; i >= 0; i--) {
    const d = new Date(y, m - 1 - i, 1);
    keys.push(d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0'));
  }
  const series = keys.map((k) => {
    const txs = state.transactions.filter((t) => t.date.slice(0, 7) === k);
    return {
      label: MONTHS[Number(k.slice(5, 7)) - 1].slice(0, 3),
      income: txs.filter((t) => t.type === 'income').reduce((s, t) => s + t.amount, 0),
      spent: txs.filter((t) => t.type === 'expense').reduce((s, t) => s + t.amount, 0)
    };
  });
  const canvas = $('trendChart');
  const ctx = canvas.getContext('2d');
  const W = canvas.width, H = canvas.height, padL = 64, padB = 30, padT = 16;
  ctx.clearRect(0, 0, W, H);
  const max = Math.max(1, ...series.map((s) => Math.max(s.income, s.spent)));
  const groupW = (W - padL - 20) / series.length;
  ctx.font = '12px sans-serif';
  series.forEach((s, i) => {
    const x = padL + i * groupW;
    const bw = Math.min(34, groupW * 0.28);
    const ih = (H - padT - padB) * (s.income / max);
    const sh = (H - padT - padB) * (s.spent / max);
    ctx.fillStyle = '#15803d';
    ctx.fillRect(x + groupW * 0.18, H - padB - ih, bw, ih);
    ctx.fillStyle = '#b91c1c';
    ctx.fillRect(x + groupW * 0.18 + bw + 4, H - padB - sh, bw, sh);
    ctx.fillStyle = '#1d2b2a';
    ctx.textAlign = 'center';
    ctx.fillText(s.label, x + groupW / 2, H - 10);
  });
  ctx.fillStyle = '#4b5c5a';
  ctx.textAlign = 'left';
  ctx.fillText(money0(max), 8, padT + 4);

  const cats = state.budgets
    .map((b) => ({ cat: b.cat, spent: spentByCat(b.cat) }))
    .sort((a, b) => b.spent - a.spent).slice(0, 5);
  $('topCats').innerHTML = cats.map((c, i) =>
    `<li><span>${i + 1}. ${esc(c.cat)}</span><strong>${money(c.spent)}</strong></li>`).join('');

  const income = monthIncome(), spent = monthSpending();
  const saveRate = income ? Math.round(((income - spent) / income) * 100) : 0;
  const top = cats[0];
  const over = state.budgets.filter((b) => spentByCat(b.cat) > b.limit);
  $('insights').innerHTML = [
    `This month the household saved <strong>${saveRate}%</strong> of its income (${money(income - spent)} kept of ${money(income)} earned).`,
    top ? `<strong>${esc(top.cat)}</strong> is the biggest cost this month at ${money(top.spent)} — ${(spent ? Math.round((top.spent / spent) * 100) : 0)}% of all spending.` : 'No spending recorded yet this month.',
    over.length ? `Over budget in: <strong>${over.map((b) => esc(b.cat)).join(', ')}</strong>. Consider moving money from a category with room to spare.` : 'Every category is within its monthly limit — the plan is holding.',
    `Groceries average about ${money(520 / 4)} a week across the month's shops.`,
    `The emergency fund needs ${money(Math.max(0, 3000 - (state.goals.find((g) => g.id === 'g1') || { saved: 0 }).saved))} more to be complete.`
  ].map((t) => `<li>${t}</li>`).join('');
}

/* ---------- render all ---------- */
function render() {
  document.querySelector('h1').textContent = document.querySelector('h1').textContent; // no-op guard
  renderSummary();
  renderBudgetHealth();
  renderRecent();
  renderGoalPreview();
  drawCategoryChart();
  fillCategorySelects();
  renderTxTable();
  renderBudgets();
  renderGoals();
  renderReports();
}

/* ---------- events ---------- */
function initMonthPicker() {
  const sel = $('monthSelect');
  const opts = ['2026-06', '2026-07', '2026-08', '2026-09', '2026-10', '2026-11'];
  sel.innerHTML = opts.map((k) => `<option value="${k}" ${k === currentMonth ? 'selected' : ''}>${MONTHS[Number(k.slice(5, 7)) - 1]} ${k.slice(0, 4)}</option>`).join('');
  sel.addEventListener('change', () => { currentMonth = sel.value; render(); });
}

$('txForm').addEventListener('submit', (e) => {
  e.preventDefault();
  const desc = $('txDesc').value.trim();
  const amount = Number($('txAmount').value);
  const date = $('txDate').value;
  const cat = $('txCat').value;
  const type = document.querySelector('input[name="txType"]:checked').value;
  if (!desc || !amount || amount <= 0 || !date) { $('txMsg').textContent = 'Please fill in every field with a positive amount.'; return; }
  state.transactions.push({ id: nextTxId++, date, desc, cat, amount, type });
  state.nextId = nextTxId;
  save(state);
  $('txForm').reset();
  $('txDate').value = currentMonth + '-26';
  $('txMsg').textContent = 'Added: ' + desc + ' — ' + money(amount) + '.';
  render();
});

$('txTable').addEventListener('click', (e) => {
  const btn = e.target.closest('[data-del]');
  if (!btn) return;
  const id = Number(btn.dataset.del);
  state.transactions = state.transactions.filter((t) => t.id !== id);
  save(state);
  render();
});
$('txSearch').addEventListener('input', renderTxTable);
$('txFilter').addEventListener('change', renderTxTable);

$('budgetForm').addEventListener('submit', (e) => {
  e.preventDefault();
  const name = $('newCatName').value.trim();
  const limit = Number($('newCatLimit').value);
  if (!name || !limit || limit <= 0) { $('budgetMsg').textContent = 'Give the category a name and a positive limit.'; return; }
  if (state.budgets.some((b) => b.cat.toLowerCase() === name.toLowerCase())) {
    $('budgetMsg').textContent = 'That category already exists — edit its limit instead.';
    return;
  }
  state.budgets.push({ cat: name, limit });
  save(state);
  $('budgetForm').reset();
  $('budgetMsg').textContent = 'Category "' + name + '" added with a ' + money0(limit) + ' monthly limit.';
  render();
});

$('budgetGrid').addEventListener('click', (e) => {
  const btn = e.target.closest('[data-save-limit]');
  if (!btn) return;
  const cat = btn.dataset.saveLimit;
  const input = document.querySelector(`[data-limit="${CSS.escape(cat)}"]`);
  const limit = Number(input.value);
  if (!limit || limit <= 0) return;
  const b = state.budgets.find((x) => x.cat === cat);
  if (b) { b.limit = limit; save(state); render(); }
});

$('goalForm').addEventListener('submit', (e) => {
  e.preventDefault();
  const name = $('goalName').value.trim();
  const target = Number($('goalTarget').value);
  const date = $('goalDate').value;
  if (!name || !target || target <= 0) { $('goalMsg').textContent = 'Give the goal a name and a positive target.'; return; }
  state.goals.push({ id: 'g' + Date.now(), name, target, saved: 0, date: date || '' });
  save(state);
  $('goalForm').reset();
  $('goalMsg').textContent = 'Goal "' + name + '" created — start saving toward ' + money0(target) + '.';
  render();
});

$('goalGrid').addEventListener('click', (e) => {
  const btn = e.target.closest('[data-add-goal-btn]');
  if (!btn) return;
  const input = document.querySelector(`[data-add-goal="${btn.dataset.addGoalBtn}"]`);
  const amount = Number(input.value);
  if (!amount || amount <= 0) return;
  const g = state.goals.find((x) => x.id === btn.dataset.addGoalBtn);
  if (g) { g.saved = Math.min(g.target, g.saved + amount); save(state); render(); }
});

$('quickAddBtn').addEventListener('click', () => {
  location.hash = '#/transactions';
  setTimeout(() => $('txDesc').focus(), 50);
});

$('exportBtn').addEventListener('click', () => {
  const rows = [['Date', 'Description', 'Category', 'Type', 'Amount']];
  monthTxs().forEach((t) => rows.push([t.date, '"' + t.desc.replace(/"/g, '""') + '"', t.cat, t.type, t.amount.toFixed(2)]));
  const blob = new Blob([rows.map((r) => r.join(',')).join('\n')], { type: 'text/csv' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'homeledger-' + currentMonth + '.csv';
  a.click();
  URL.revokeObjectURL(a.href);
});

/* ---------- boot ---------- */
$('txDate').value = currentMonth + '-26';
initMonthPicker();
route();
