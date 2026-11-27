// PriceCheck Ledger — the deal finder itself. First load: deals, filters, sorting, watchlist,
// CSV export and the cross-store spotlight. The compare drawer and the audit/shortlist views
// load later, only when opened, through import().

import { deals } from './data/deals.js';
import { cardHtml, dealScore, moneySaved, pctOff, usd, checkedLabel } from './views.js';

const $ = (sel) => document.querySelector(sel);
const grid = $('#grid');
const spotlight = $('#spotlight');
const drawer = $('#drawer');
const subview = $('#subview');
const dealCount = $('#deal-count');
const resultsCount = $('#results-count');
const activeFilters = $('#active-filters');
const emptyMsg = $('#empty');

const WATCH_KEY = 'pricecheck-ledger-watchlist';
const COMPARE_KEY = 'pricecheck-ledger-compare';

function readSet(key) {
  try {
    return new Set(JSON.parse(localStorage.getItem(key) ?? '[]'));
  } catch {
    return new Set();
  }
}
function writeSet(key, set) {
  try {
    localStorage.setItem(key, JSON.stringify([...set]));
  } catch {
    /* private mode: the list just does not persist */
  }
}

const watchlist = readSet(WATCH_KEY);
const compareSet = readSet(COMPARE_KEY);

const state = {
  q: '',
  category: '',
  store: '',
  discount: 0,
  verdict: '',
  sort: 'score',
};

const SORTS = {
  score: (a, b) => dealScore(b) - dealScore(a),
  saved: (a, b) => moneySaved(b) - moneySaved(a),
  pct: (a, b) => pctOff(b) - pctOff(a),
  price: (a, b) => a.salePrice - b.salePrice,
  recent: (a, b) => new Date(b.checkedAt) - new Date(a.checkedAt),
};

function applyFilters(list) {
  const q = state.q.trim().toLowerCase();
  return list.filter((d) => {
    if (state.category && d.category !== state.category) return false;
    if (state.store && d.store !== state.store) return false;
    if (state.discount && pctOff(d) < state.discount) return false;
    if (state.verdict === 'lows' && d.verdict !== 'All-Time Low' && d.verdict !== 'Strong Price') return false;
    if (state.verdict === 'hide-weak' && (d.verdict === 'Routine Sale' || d.verdict === 'Inflated / Skip')) return false;
    if (q && !`${d.name} ${d.spec} ${d.store} ${d.category}`.toLowerCase().includes(q)) return false;
    return true;
  });
}

function filteredSorted() {
  return applyFilters(deals).sort(SORTS[state.sort]);
}

// ---- cross-store spotlight -------------------------------------------------
function normName(name) {
  return name.toLowerCase().replace(/[^a-z0-9]+/g, ' ').replace(/\s+/g, ' ').trim();
}

function crossStoreGroups() {
  const groups = new Map();
  for (const d of deals) {
    const key = normName(d.name);
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(d);
  }
  return [...groups.values()]
    .filter((g) => new Set(g.map((d) => d.store)).size > 1)
    .map((g) => g.slice().sort((a, b) => a.salePrice - b.salePrice))
    .sort((a, b) => dealScore(b[0]) - dealScore(a[0]));
}

function renderSpotlight() {
  const groups = crossStoreGroups();
  const top = [...deals].sort(SORTS.score);
  const cards = [];
  for (const g of groups.slice(0, 3)) {
    const best = g[0];
    const rows = g.map((d, i) => `<li class="${i === 0 ? 'best' : ''}"><span>${d.store}${i === 0 ? '<span class="tag-best">Lowest</span>' : ''}</span><span>${usd(d.salePrice)}</span></li>`).join('');
    cards.push(`<article class="spot-card">
      <h3>${best.name}</h3>
      <p class="spot-spec">${best.spec} · ${best.category}</p>
      <ul class="spot-rows">${rows}</ul>
      <p class="spot-note">Same model, checked at ${g.length} stores — ${best.store} wins by ${usd(g[1].salePrice - best.salePrice)} after no coupon.</p>
    </article>`);
  }
  for (const d of top) {
    if (cards.length >= 3) break;
    if (groups.some((g) => g.includes(d))) continue;
    cards.push(`<article class="spot-card">
      <h3>${d.name}</h3>
      <p class="spot-spec">${d.spec} · ${d.category}</p>
      <ul class="spot-rows"><li class="best"><span>${d.store}<span class="tag-best">Lowest found</span></span><span>${usd(d.salePrice)}</span></li></ul>
      <p class="spot-note">${pctOff(d)}% off ${usd(d.usualPrice)} — ${d.verdict.toLowerCase()}, checked ${checkedLabel(d.checkedAt)}.</p>
    </article>`);
  }
  spotlight.innerHTML = `<div class="spotlight-head">
    <h2>Spotlight — cross-store price check</h2>
    <p>Same product at more than one store? We show who is actually cheapest.</p>
  </div>
  <div class="spotlight-cards">${cards.join('')}</div>`;
}

// ---- grid ------------------------------------------------------------------
function renderGrid() {
  const shown = filteredSorted();
  grid.innerHTML = shown.map((d) => cardHtml(d, watchlist.has(d.id), compareSet.has(d.id))).join('');
  emptyMsg.hidden = shown.length !== 0;
  resultsCount.innerHTML = `<strong>${shown.length}</strong> of ${deals.length} deals`;
  const bits = [];
  if (state.q) bits.push(`“${state.q}”`);
  if (state.category) bits.push(state.category);
  if (state.store) bits.push(state.store);
  if (state.discount) bits.push(`${state.discount}%+ off`);
  if (state.verdict === 'lows') bits.push('true lows only');
  if (state.verdict === 'hide-weak') bits.push('routine / inflated hidden');
  activeFilters.innerHTML = bits.length
    ? `Filtered by ${bits.join(' · ')} <button type="button" class="clear-filters" id="clear-filters">Clear filters</button>`
    : '';
  const clear = $('#clear-filters');
  if (clear) clear.addEventListener('click', clearFilters);
}

function renderCounts() {
  const lows = deals.filter((d) => d.verdict === 'All-Time Low').length;
  dealCount.textContent = `${deals.length} Verified Deals · ${lows} All-Time Lows`;
  $('#shortlist-count').textContent = String(watchlist.size);
  $('#export-csv').disabled = watchlist.size === 0;
  $('#export-csv').textContent = watchlist.size === 0
    ? 'Export shortlist CSV'
    : `Export shortlist CSV (${watchlist.size})`;
}

function renderAll() {
  renderCounts();
  renderSpotlight();
  renderGrid();
}

function clearFilters() {
  state.q = '';
  state.category = '';
  state.store = '';
  state.discount = 0;
  state.verdict = '';
  $('#search').value = '';
  $('#filter-category').value = '';
  $('#filter-store').value = '';
  $('#filter-discount').value = '0';
  $('#filter-verdict').value = '';
  renderGrid();
}

// ---- watchlist + compare + CSV ---------------------------------------------
function toggleSave(id, btn) {
  if (watchlist.has(id)) watchlist.delete(id);
  else watchlist.add(id);
  writeSet(WATCH_KEY, watchlist);
  btn.setAttribute('aria-pressed', watchlist.has(id) ? 'true' : 'false');
  btn.textContent = watchlist.has(id) ? '★ Saved' : '☆ Save';
  renderCounts();
}

function toggleCompare(id, btn) {
  if (compareSet.has(id)) compareSet.delete(id);
  else {
    if (compareSet.size >= 3) {
      btn.textContent = 'Max 3 to compare';
      setTimeout(() => { btn.textContent = '✓ Comparing'; }, 1200);
      return;
    }
    compareSet.add(id);
  }
  writeSet(COMPARE_KEY, compareSet);
  btn.setAttribute('aria-pressed', compareSet.has(id) ? 'true' : 'false');
  btn.textContent = compareSet.has(id) ? '✓ Comparing' : '+ Compare';
}

function csvEscape(v) {
  const s = String(v);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function exportCsv(list, filename) {
  const head = ['Product', 'Store', 'Category', 'Sale price', 'Usual price', '% off', '$ saved', 'Verdict', 'Checked (UTC)', 'Source', 'Store link'];
  const rows = list.map((d) => [
    d.name, d.store, d.category, d.salePrice, d.usualPrice, pctOff(d),
    (d.usualPrice - d.salePrice).toFixed(2), d.verdict, d.checkedAt, d.sourceName, d.productUrl,
  ].map(csvEscape).join(','));
  const blob = new Blob([[head.join(','), ...rows].join('\n')], { type: 'text/csv' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

grid.addEventListener('click', (e) => {
  const save = e.target.closest('[data-save]');
  if (save) { toggleSave(save.dataset.save, save); return; }
  const cmp = e.target.closest('[data-compare]');
  if (cmp) toggleCompare(cmp.dataset.compare, cmp);
});

$('#export-csv').addEventListener('click', () => {
  const list = deals.filter((d) => watchlist.has(d.id));
  if (list.length) exportCsv(list, 'pricecheck-ledger-shortlist.csv');
});

// ---- filters ----------------------------------------------------------------
$('#search').addEventListener('input', (e) => { state.q = e.target.value; renderGrid(); });
$('#filter-category').addEventListener('change', (e) => { state.category = e.target.value; renderGrid(); });
$('#filter-store').addEventListener('change', (e) => { state.store = e.target.value; renderGrid(); });
$('#filter-discount').addEventListener('change', (e) => { state.discount = Number(e.target.value); renderGrid(); });
$('#filter-verdict').addEventListener('change', (e) => { state.verdict = e.target.value; renderGrid(); });
$('#sort').addEventListener('change', (e) => { state.sort = e.target.value; renderGrid(); });

// ---- routing (compare + audit load lazily) ----------------------------------
const mainSections = [document.querySelector('.command'), spotlight, document.querySelector('section[aria-label="Deals"]')];

function showMain() {
  drawer.hidden = true;
  drawer.innerHTML = '';
  subview.hidden = true;
  subview.innerHTML = '';
  for (const s of mainSections) s.hidden = false;
  document.querySelectorAll('.masthead-nav a').forEach((a) =>
    a.classList.toggle('active', a.dataset.nav === 'deals'));
}

async function route() {
  window.__shotReady = false;
  const hash = location.hash || '#/';
  const compareMatch = hash.match(/^#\/compare(?:\/([\w,-]+))?/);
  const auditMatch = hash.match(/^#\/audit/);
  const shortlistMatch = hash.match(/^#\/shortlist/);
  try {
    if (compareMatch) {
      showMain();
      const ids = compareMatch[1]
        ? compareMatch[1].split(',').filter(Boolean)
        : [...compareSet].slice(0, 3);
      const mod = await import('./compare.js');
      drawer.hidden = false;
      drawer.innerHTML = '';
      mod.renderCompare(drawer, deals.filter((d) => ids.includes(d.id)), ids, compareSet);
      drawer.scrollIntoView({ behavior: 'instant', block: 'start' });
      document.querySelectorAll('.masthead-nav a').forEach((a) =>
        a.classList.toggle('active', a.dataset.nav === 'compare'));
    } else if (auditMatch || shortlistMatch) {
      const mod = await import('./audit.js');
      for (const s of mainSections) s.hidden = true;
      drawer.hidden = true;
      drawer.innerHTML = '';
      subview.hidden = false;
      subview.innerHTML = '';
      if (auditMatch) mod.renderAudit(subview, deals);
      else mod.renderShortlist(subview, deals.filter((d) => watchlist.has(d.id)), watchlist);
      document.querySelectorAll('.masthead-nav a').forEach((a) =>
        a.classList.toggle('active', a.dataset.nav === auditMatch ? 'audit' : 'shortlist'));
    } else {
      showMain();
    }
  } finally {
    if (!compareMatch) window.scrollTo(0, 0);
    window.__shotReady = true;
  }
}

window.addEventListener('hashchange', route);

// ---- boot --------------------------------------------------------------------
{
  const stores = [...new Set(deals.map((d) => d.store))].sort();
  const storeSel = $('#filter-store');
  for (const s of stores) {
    const o = document.createElement('option');
    o.textContent = s;
    storeSel.appendChild(o);
  }
}
renderAll();
route();
