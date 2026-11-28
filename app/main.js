// PriceCheck Ledger V2 — deals grid, facet rail, KPI strip, shortlist, routing.
// First load: deals + filters + sorting + shortlist + spotlight. Compare, inspector
// and audit/shortlist views load later, only when opened, through import().

import { deals } from './data/deals.js';
import { cardHtml, rowHtml, dealScore, moneySaved, pctOff, usd, checkedLabel, escape } from './views.js';

const $ = (sel) => document.querySelector(sel);
const grid = $('#grid');
const spotlight = $('#spotlight');
const subview = $('#subview');
const layout = $('#layout');
const kpiStrip = $('#kpi-strip');
const resultsCount = $('#results-count');
const chipsBox = $('#active-chips');
const emptyMsg = $('#empty');

const WATCH_KEY = 'pricecheck-ledger-watchlist';

function readSet(key) {
  try { return new Set(JSON.parse(localStorage.getItem(key) ?? '[]')); } catch { return new Set(); }
}
function writeSet(key, set) {
  try { localStorage.setItem(key, JSON.stringify([...set])); } catch { /* private mode */ }
}

const watchlist = readSet(WATCH_KEY);

const state = {
  q: '',
  verdicts: new Set(),
  cats: new Set(),
  stores: new Set(),
  minDisc: 0,
  bracket: '',
  sort: 'score',
  view: 'grid',
  mode: '', // '' | 'bargains' | 'traps'
};

const SORTS = {
  score: (a, b) => dealScore(b) - dealScore(a),
  saved: (a, b) => moneySaved(b) - moneySaved(a),
  pct: (a, b) => pctOff(b) - pctOff(a),
  price: (a, b) => a.sale - b.sale,
  recent: (a, b) => new Date(b.at) - new Date(a.at),
};

function inBracket(d) {
  if (!state.bracket) return true;
  const p = d.sale;
  if (state.bracket === 'u50') return p < 50;
  if (state.bracket === '50-199') return p >= 50 && p < 200;
  if (state.bracket === '200-699') return p >= 200 && p < 700;
  return p >= 700;
}

function applyFilters(list) {
  const q = state.q.trim().toLowerCase();
  return list.filter((d) => {
    if (state.verdicts.size && !state.verdicts.has(d.v)) return false;
    if (state.cats.size && !state.cats.has(d.cat)) return false;
    if (state.stores.size && !state.stores.has(d.store)) return false;
    if (state.minDisc && pctOff(d) < state.minDisc) return false;
    if (!inBracket(d)) return false;
    if (state.mode === 'bargains' && d.v !== 'New Low' && d.v !== 'Strong Price') return false;
    if (state.mode === 'traps' && d.v !== 'Routine Sale' && d.v !== 'Inflated List') return false;
    if (q && !`${d.name} ${d.spec} ${d.store} ${d.cat}`.toLowerCase().includes(q)) return false;
    return true;
  });
}

function filteredSorted() {
  return applyFilters(deals).sort(SORTS[state.sort]);
}

// ---- KPI strip ---------------------------------------------------------------
function renderKpi() {
  const lows = deals.filter((d) => d.v === 'New Low').length;
  const stores = new Set(deals.map((d) => d.store)).size;
  const xs = deals.filter((d) => d.xs && d.xs.length).length;
  const traps = deals.filter((d) => d.v === 'Routine Sale' || d.v === 'Inflated List').length;
  const mathPass = deals.filter((d) => pctOff(d) === d.pct && moneySaved(d) === d.save).length;
  kpiStrip.innerHTML = `
    <div class="kpi"><div class="kpi-num">${deals.length}</div><div class="kpi-label">Deals checked</div></div>
    <div class="kpi"><div class="kpi-num">${stores}</div><div class="kpi-label">Stores</div></div>
    <div class="kpi"><div class="kpi-num">${lows}</div><div class="kpi-label">All-time / 90-day lows</div></div>
    <div class="kpi"><div class="kpi-num">${xs}</div><div class="kpi-label">Cross-store matchups</div></div>
    <div class="kpi"><div class="kpi-num">${traps}</div><div class="kpi-label">Traps flagged</div></div>
    <div class="kpi kpi-ok"><div class="kpi-num">${mathPass}/${deals.length} PASS ✓</div><div class="kpi-label">Math audit</div></div>`;
}

// ---- facet rail with live counts ---------------------------------------------
function renderRail() {
  const countBy = (key) => {
    const m = new Map();
    for (const d of deals) m.set(d[key], (m.get(d[key]) ?? 0) + 1);
    return m;
  };
  const catCounts = countBy('cat');
  const storeCounts = countBy('store');
  const verdictCounts = countBy('v');
  for (const [v, n] of verdictCounts) {
    const el = document.querySelector(`[data-count-verdict="${v}"]`);
    if (el) el.textContent = n;
  }
  const discCounts = { 10: 0, 25: 0, 40: 0, 50: 0 };
  const brCounts = { 'u50': 0, '50-199': 0, '200-699': 0, '700p': 0 };
  for (const d of deals) {
    const p = pctOff(d);
    for (const t of [10, 25, 40, 50]) if (p >= t) discCounts[t]++;
    const s = d.sale;
    brCounts[s < 50 ? 'u50' : s < 200 ? '50-199' : s < 700 ? '200-699' : '700p']++;
  }
  for (const [t, n] of Object.entries(discCounts)) {
    const el = document.querySelector(`[data-count-disc="${t}"]`);
    if (el) el.textContent = n;
  }
  for (const [b, n] of Object.entries(brCounts)) {
    const el = document.querySelector(`[data-count-bracket="${b}"]`);
    if (el) el.textContent = n;
  }
  $('#facet-category').innerHTML = [...catCounts.entries()].sort((a, b) => b[1] - a[1]).map(([c, n]) =>
    `<label class="facet-opt"><input type="checkbox" data-cat="${escape(c)}" ${state.cats.has(c) ? 'checked' : ''}> ${escape(c)} <span class="count">${n}</span></label>`).join('');
  $('#facet-store').innerHTML = [...storeCounts.entries()].sort((a, b) => b[1] - a[1]).map(([s, n]) =>
    `<label class="facet-opt"><input type="checkbox" data-store="${escape(s)}" ${state.stores.has(s) ? 'checked' : ''}> ${escape(s)} <span class="count">${n}</span></label>`).join('');
}

// ---- cross-store spotlight strip ---------------------------------------------
function normName(name) {
  return name.toLowerCase().replace(/[^a-z0-9]+/g, ' ').replace(/\s+/g, ' ').trim();
}

function renderSpotlight() {
  const items = [];
  const seen = new Set();
  // Same product listed at 2+ stores as separate rows.
  const groups = new Map();
  for (const d of deals) {
    const k = normName(d.name);
    if (!groups.has(k)) groups.set(k, []);
    groups.get(k).push(d);
  }
  const multi = [...groups.values()]
    .filter((g) => new Set(g.map((d) => d.store)).size > 1)
    .map((g) => g.slice().sort((a, b) => a.sale - b.sale))
    .sort((a, b) => dealScore(b[0]) - dealScore(a[0]));
  for (const g of multi.slice(0, 3)) {
    const best = g[0];
    items.push(`<span><b>${escape(best.name)}</b> — <span class="win">${escape(best.store)} ${usd(best.sale)}</span> beats ${escape(g[1].store)} ${usd(g[1].sale)}</span>`);
    seen.add(best.id);
  }
  // Deals with explicit cross-store prices.
  const xsDeals = [...deals].filter((d) => d.xs && d.xs.length && !seen.has(d.id)).sort((a, b) => dealScore(b) - dealScore(a));
  for (const d of xsDeals) {
    if (items.length >= 3) break;
    const all = [[d.store, d.sale], ...d.xs];
    const best = all.reduce((a, b) => (b[1] < a[1] ? b : a));
    items.push(`<span><b>${escape(d.name)}</b> — <span class="win">${escape(best[0])} ${usd(best[1])}</span> lowest of ${all.length} stores</span>`);
  }
  spotlight.innerHTML = `<h2>Cross-store check</h2><div class="spot-items">${items.join('')}</div>`;
}

// ---- grid + chips --------------------------------------------------------------
function chip(label, clear) {
  return `<span class="chip">${escape(label)}<button type="button" data-clear="${clear}" aria-label="Remove ${escape(label)}">×</button></span>`;
}

function renderGrid() {
  const shown = filteredSorted();
  grid.className = state.view === 'list' ? 'grid list' : 'grid';
  grid.innerHTML = shown.map((d) =>
    state.view === 'list' ? rowHtml(d, watchlist.has(d.id)) : cardHtml(d, watchlist.has(d.id))).join('');
  emptyMsg.hidden = shown.length !== 0;
  resultsCount.innerHTML = `<strong>${shown.length}</strong> of ${deals.length} deals`;
  const bits = [];
  if (state.q) bits.push(chip(`Search "${state.q}"`, 'q'));
  for (const v of state.verdicts) bits.push(chip(v, `v:${v}`));
  for (const c of state.cats) bits.push(chip(c, `c:${c}`));
  for (const s of state.stores) bits.push(chip(s, `s:${s}`));
  if (state.minDisc) bits.push(chip(`${state.minDisc}%+ off`, 'disc'));
  if (state.bracket) bits.push(chip({ 'u50': 'Under $50', '50-199': '$50–$199', '200-699': '$200–$699', '700p': '$700+' }[state.bracket], 'bracket'));
  if (state.mode === 'bargains') bits.push(chip('Real Bargains Only', 'mode'));
  if (state.mode === 'traps') bits.push(chip('Only Traps', 'mode'));
  if (bits.length) bits.push(`<span class="chip clear">Clear all<button type="button" data-clear="all" aria-label="Clear all filters">×</button></span>`);
  chipsBox.innerHTML = bits.join('');
}

function renderCounts() {
  $('#shortlist-count').textContent = String(watchlist.size);
}

function renderAll() {
  renderKpi();
  renderRail();
  renderSpotlight();
  renderGrid();
  renderCounts();
}

function clearFilters() {
  state.q = '';
  state.verdicts.clear();
  state.cats.clear();
  state.stores.clear();
  state.minDisc = 0;
  state.bracket = '';
  state.mode = '';
  $('#search').value = '';
  document.querySelectorAll('#rail input[type="checkbox"]').forEach((c) => { c.checked = false; });
  document.querySelector('input[name="mindisc"][value="0"]').checked = true;
  document.querySelector('input[name="bracket"][value=""]').checked = true;
  setModeButtons();
  renderGrid();
}

function setModeButtons() {
  $('#toggle-bargains').setAttribute('aria-pressed', state.mode === 'bargains' ? 'true' : 'false');
  $('#toggle-traps').setAttribute('aria-pressed', state.mode === 'traps' ? 'true' : 'false');
}

// ---- shortlist + exports -------------------------------------------------------
function toggleSave(id, btn) {
  if (watchlist.has(id)) watchlist.delete(id);
  else watchlist.add(id);
  writeSet(WATCH_KEY, watchlist);
  btn.setAttribute('aria-pressed', watchlist.has(id) ? 'true' : 'false');
  btn.textContent = watchlist.has(id) ? '★ Saved' : '☆ Save';
  renderCounts();
}

function csvEscape(v) {
  const s = String(v);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function exportCsv(list, filename) {
  const head = ['Product', 'Store', 'Category', 'Sale price', 'Usual price', '% off', '$ saved', 'Verdict', 'Deal score', 'Checked (UTC)', 'Source', 'Store link'];
  const rows = list.map((d) => [
    d.name, d.store, d.cat, d.sale, d.usual, pctOff(d),
    moneySaved(d).toFixed(2), d.v, dealScore(d), d.at, d.src, d.url,
  ].map(csvEscape).join(','));
  download(new Blob([[head.join(','), ...rows].join('\n')], { type: 'text/csv' }), filename);
}

export function exportJson(list, filename) {
  download(new Blob([JSON.stringify(list, null, 2)], { type: 'application/json' }), filename);
}

function download(blob, filename) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

// ---- events ----------------------------------------------------------------------
grid.addEventListener('click', (e) => {
  const save = e.target.closest('[data-save]');
  if (save) { toggleSave(save.dataset.save, save); return; }
  const insp = e.target.closest('[data-inspect]');
  if (insp) { location.hash = `#/deal/${insp.dataset.inspect}`; }
});

chipsBox.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-clear]');
  if (!btn) return;
  const key = btn.dataset.clear;
  if (key === 'all') { clearFilters(); return; }
  if (key === 'q') { state.q = ''; $('#search').value = ''; }
  else if (key.startsWith('v:')) { state.verdicts.delete(key.slice(2)); document.querySelector(`[data-verdict="${key.slice(2)}"]`).checked = false; }
  else if (key.startsWith('c:')) { state.cats.delete(key.slice(2)); }
  else if (key.startsWith('s:')) { state.stores.delete(key.slice(2)); }
  else if (key === 'disc') { state.minDisc = 0; document.querySelector('input[name="mindisc"][value="0"]').checked = true; }
  else if (key === 'bracket') { state.bracket = ''; document.querySelector('input[name="bracket"][value=""]').checked = true; }
  else if (key === 'mode') { state.mode = ''; setModeButtons(); }
  renderRail();
  renderGrid();
});

$('#search').addEventListener('input', (e) => { state.q = e.target.value; renderGrid(); });
$('#rail').addEventListener('change', (e) => {
  const t = e.target;
  if (t.dataset.verdict) {
    if (t.checked) state.verdicts.add(t.dataset.verdict); else state.verdicts.delete(t.dataset.verdict);
  } else if (t.dataset.cat) {
    if (t.checked) state.cats.add(t.dataset.cat); else state.cats.delete(t.dataset.cat);
  } else if (t.dataset.store) {
    if (t.checked) state.stores.add(t.dataset.store); else state.stores.delete(t.dataset.store);
  } else if (t.name === 'mindisc') {
    state.minDisc = Number(t.value);
  } else if (t.name === 'bracket') {
    state.bracket = t.value;
  }
  renderGrid();
});
$('#rail-clear').addEventListener('click', clearFilters);
$('#rail-toggle').addEventListener('click', () => {
  const rail = $('#rail');
  const open = rail.classList.toggle('open');
  $('#rail-toggle').setAttribute('aria-expanded', open ? 'true' : 'false');
  $('#rail-toggle').textContent = open ? 'Hide filters' : 'Filters';
});
$('#toggle-bargains').addEventListener('click', () => {
  state.mode = state.mode === 'bargains' ? '' : 'bargains';
  setModeButtons();
  renderGrid();
});
$('#toggle-traps').addEventListener('click', () => {
  state.mode = state.mode === 'traps' ? '' : 'traps';
  setModeButtons();
  renderGrid();
});
$('#sort').addEventListener('change', (e) => { state.sort = e.target.value; renderGrid(); });
$('#view-grid').addEventListener('click', () => {
  state.view = 'grid';
  $('#view-grid').classList.add('active');
  $('#view-list').classList.remove('active');
  $('#view-grid').setAttribute('aria-pressed', 'true');
  $('#view-list').setAttribute('aria-pressed', 'false');
  renderGrid();
});
$('#view-list').addEventListener('click', () => {
  state.view = 'list';
  $('#view-list').classList.add('active');
  $('#view-grid').classList.remove('active');
  $('#view-list').setAttribute('aria-pressed', 'true');
  $('#view-grid').setAttribute('aria-pressed', 'false');
  renderGrid();
});

// ---- routing -----------------------------------------------------------------------
function showMain() {
  subview.hidden = true;
  subview.innerHTML = '';
  layout.hidden = false;
  $('#rail-toggle').hidden = false;
  kpiStrip.hidden = false;
  spotlight.hidden = false;
  document.querySelectorAll('.masthead-nav a').forEach((a) =>
    a.classList.toggle('active', a.dataset.nav === 'deals'));
}

function showSubview(nav) {
  layout.hidden = true;
  $('#rail-toggle').hidden = true;
  kpiStrip.hidden = true;
  subview.hidden = false;
  subview.innerHTML = '';
  document.querySelectorAll('.masthead-nav a').forEach((a) =>
    a.classList.toggle('active', a.dataset.nav === nav));
}

async function route() {
  window.__shotReady = false;
  const hash = location.hash || '#/';
  try {
    const dealMatch = hash.match(/^#\/deal\/([\w-]+)/);
    if (hash.startsWith('#/compare')) {
      showSubview('compare');
      const mod = await import('./compare.js');
      mod.renderCompare(subview, deals);
    } else if (hash.startsWith('#/traps')) {
      showMain();
      document.querySelectorAll('.masthead-nav a').forEach((a) =>
        a.classList.toggle('active', a.dataset.nav === 'traps'));
      clearFilters();
      state.mode = 'traps';
      state.sort = 'pct';
      $('#sort').value = 'pct';
      setModeButtons();
      renderGrid();
    } else if (hash.startsWith('#/audit')) {
      showSubview('audit');
      const mod = await import('./audit.js');
      mod.renderAudit(subview, deals);
    } else if (hash.startsWith('#/shortlist')) {
      showSubview('shortlist');
      const mod = await import('./audit.js');
      mod.renderShortlist(subview, deals.filter((d) => watchlist.has(d.id)), watchlist);
    } else if (dealMatch) {
      showSubview('deals');
      const mod = await import('./detail.js');
      mod.renderDetail(subview, deals, dealMatch[1], watchlist);
    } else {
      showMain();
    }
  } finally {
    window.scrollTo(0, 0);
    window.__shotReady = true;
  }
}

window.addEventListener('hashchange', route);

renderAll();
route();
