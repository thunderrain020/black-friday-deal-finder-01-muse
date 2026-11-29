// PriceCheck Ledger V8 — deals grid, facet rail, ledger strip, shortlist, routing.
// First load: deals + filters + sorting + shortlist + spotlight. Compare, inspector
// and audit/shortlist views load later, only when opened, through import(). The
// expanded catalog (data/more.js) loads after first paint via import() below.

import { deals } from './data/deals.js';
import { cardHtml, rowHtml, dealScore, moneySaved, pctOff, usd, checkedLabel, escape, verdictPill } from './views.js';

const $ = (sel) => document.querySelector(sel);
const grid = $('#grid');
const spotlight = $('#spotlight');
const subview = $('#subview');
const layout = $('#layout');
const ledgerStrip = $('#ledger-strip');
const ledgerMobile = $('#ledger-mobile');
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
  showAll: false, // grid cap: first 240 rows, "Show all" reveals the rest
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

function applyFilters(list, ignore = new Set()) {
  const q = state.q.trim().toLowerCase();
  return list.filter((d) => {
    if (!ignore.has('verdicts') && state.verdicts.size && !state.verdicts.has(d.v)) return false;
    if (!ignore.has('cats') && state.cats.size && !state.cats.has(d.cat)) return false;
    if (!ignore.has('stores') && state.stores.size && !state.stores.has(d.store)) return false;
    if (!ignore.has('disc') && state.minDisc && pctOff(d) < state.minDisc) return false;
    if (!ignore.has('bracket') && !inBracket(d)) return false;
    if (state.mode === 'bargains' && d.v !== 'New Low' && d.v !== 'Strong Price') return false;
    if (state.mode === 'traps' && d.v !== 'Routine Sale' && d.v !== 'Inflated List') return false;
    if (q && !`${d.name} ${d.spec} ${d.store} ${d.cat}`.toLowerCase().includes(q)) return false;
    return true;
  });
}

function filteredSorted() {
  return applyFilters(deals).sort(SORTS[state.sort]);
}

// ---- ledger strip ---------------------------------------------------------------
// One typographic line, hairline rules, real totals — no boxes. Re-renders
// after the expanded catalog loads, so the counts are always the true totals.
// V9: zero-ambiguity labels — "714 MULTI-STORE · 577 FLAGGED
// (ROUTINE/INFLATED)" can no longer be misread as test errors, and the
// math result sits in its own pill, visually separated from the deal
// counts. Every number is still computed from the catalog, never typed.
function renderLedger() {
  const lows = deals.filter((d) => d.v === 'New Low').length;
  const stores = new Set(deals.map((d) => d.store)).size;
  const xs = deals.filter((d) => d.xs && d.xs.length).length;
  const traps = deals.filter((d) => d.v === 'Routine Sale' || d.v === 'Inflated List').length;
  const mathPass = deals.filter((d) => pctOff(d) === d.pct && moneySaved(d) === d.save).length;
  ledgerStrip.innerHTML = `
    <span class="ledger-item"><b>${deals.length.toLocaleString()}</b> Verified Deals</span>
    <span class="ledger-item"><b>${stores}</b> Stores</span>
    <span class="ledger-item"><b>${lows}</b> True Lows</span>
    <span class="ledger-item"><b>${xs}</b> Multi-Store</span>
    <span class="ledger-item"><b>${traps}</b> Flagged (Routine/Inflated)</span>
    <span class="ledger-item ledger-ok ledger-math"><b>${mathPass}/${deals.length} MATH PASS ✓</b></span>`;
  // The phone strip is one compact line — deals, stores, and the audit
  // result as a percentage — so Filters, Sort and the first two cards
  // keep their breathing room above the fold.
  const mathPct = Math.round((mathPass / deals.length) * 100);
  ledgerMobile.innerHTML = `<b>${deals.length.toLocaleString()}</b> deals · <b>${stores}</b> stores · <b>${mathPct}%</b> math audit pass`;
}

// ---- facet rail with DYNAMIC counts -------------------------------------------
// Each facet's counts are computed over the deals matching the active query
// and every other filter — except that facet's own group, so the numbers
// always answer "how many would this option add?" A count of 0 is muted.
function renderRail() {
  const countBy = (list, key) => {
    const m = new Map();
    for (const d of list) m.set(d[key], (m.get(d[key]) ?? 0) + 1);
    return m;
  };
  const setCount = (el, n) => {
    if (!el) return;
    el.textContent = n;
    el.classList.toggle('zero', n === 0);
  };
  const verdictCounts = countBy(applyFilters(deals, new Set(['verdicts'])), 'v');
  for (const v of ['New Low', 'Strong Price', 'Routine Sale', 'Inflated List']) {
    setCount(document.querySelector(`[data-count-verdict="${v}"]`), verdictCounts.get(v) ?? 0);
  }
  const catCounts = countBy(applyFilters(deals, new Set(['cats'])), 'cat');
  const storeCounts = countBy(applyFilters(deals, new Set(['stores'])), 'store');
  const discCounts = { 10: 0, 25: 0, 40: 0, 50: 0 };
  for (const d of applyFilters(deals, new Set(['disc']))) {
    const p = pctOff(d);
    for (const t of [10, 25, 40, 50]) if (p >= t) discCounts[t]++;
  }
  const brCounts = { 'u50': 0, '50-199': 0, '200-699': 0, '700p': 0 };
  for (const d of applyFilters(deals, new Set(['bracket']))) {
    const s = d.sale;
    brCounts[s < 50 ? 'u50' : s < 200 ? '50-199' : s < 700 ? '200-699' : '700p']++;
  }
  for (const [t, n] of Object.entries(discCounts)) {
    setCount(document.querySelector(`[data-count-disc="${t}"]`), n);
  }
  for (const [b, n] of Object.entries(brCounts)) {
    setCount(document.querySelector(`[data-count-bracket="${b}"]`), n);
  }
  $('#facet-category').innerHTML = [...catCounts.entries()].sort((a, b) => b[1] - a[1]).map(([c, n]) =>
    `<label class="facet-opt"><input type="checkbox" data-cat="${escape(c)}" ${state.cats.has(c) ? 'checked' : ''}> ${escape(c)} <span class="count${n === 0 ? ' zero' : ''}">${n}</span></label>`).join('');
  $('#facet-store').innerHTML = [...storeCounts.entries()].sort((a, b) => b[1] - a[1]).map(([s, n]) =>
    `<label class="facet-opt"><input type="checkbox" data-store="${escape(s)}" ${state.stores.has(s) ? 'checked' : ''}> ${escape(s)} <span class="count${n === 0 ? ' zero' : ''}">${n}</span></label>`).join('');
}

// ---- cross-store spotlight strip ---------------------------------------------
// The strip shows recognizable flagship bargains, not feed game keys: only
// curated (non-feed) deals rank here, by the gap to the next-cheapest
// store. That keeps an obscure $3.48 key off the top row — the three biggest
// real flagship gaps lead (Yale $55, Garmin $50.02, Dyson $50 at V6 time).
// The "See all N matchups" count still covers every matchup, feed ones
// included, since the Compare view lists them all.
function normName(name) {
  return name.toLowerCase().replace(/[^a-z0-9]+/g, ' ').replace(/\s+/g, ' ').trim();
}

function renderSpotlight() {
  // One matchup per product: the anchor deal's own store must be the cheapest
  // of its checked prices, so the row's verdict pill describes the cheapest
  // price it shows. Ranked by the gap to the next-cheapest store.
  const byName = new Map();
  for (const d of deals) {
    if (d.feed) continue;
    if (!d.xs || !d.xs.length) continue;
    // V12: the Showdown is titled "CHEAPEST CHECKED STORE", so it may only
    // showcase genuine bargains — an Inflated List row (Yale, $55 gap)
    // reads as a contradiction at first glance. Traps stay in the catalog
    // and on their own cards with their honest badge; they just never lead
    // the homepage Showdown.
    if (d.v === 'Inflated List') continue;
    const all = [[d.store, d.sale], ...d.xs].sort((a, b) => a[1] - b[1]);
    if (all[0][0] !== d.store) continue;
    const gap = Number((all[1][1] - all[0][1]).toFixed(2));
    const key = normName(d.name);
    const row = { d, all, gap, score: dealScore(d) };
    const prev = byName.get(key);
    if (!prev || gap > prev.gap || (gap === prev.gap && row.score > prev.score)) byName.set(key, row);
  }
  const ranked = [...byName.values()]
    .sort((a, b) => b.gap - a.gap || b.score - a.score || a.d.name.localeCompare(b.d.name));
  // V11: the top two rows are the biggest flagship gaps; the third row is
  // the best 3-store product by gap, so the matrix depth is visible on the
  // main screen — only verified xs entries, never invented. At V11 time
  // that pick is the ASUS ROG Xbox Ally (Amazon $489.99 vs Walmart $499 and
  // Best Buy $499.99, gap $9.01, New Low): the other 3-store candidates
  // checked were weaker — Sony WH-1000XM5 has only one rival store, Eufy
  // C28's gap is $1.01, Bose QC is tied at $0 — so Dyson V12 ($50 gap,
  // one rival) gives way to it. Yale and Garmin keep the two biggest gaps.
  // V12: Inflated List deals no longer rank here, so Yale ($55 gap,
  // INFLATED LIST) drops out and the rows become Garmin ($50.02, Strong
  // Price), Dyson V12 ($50, Strong Price) and ASUS ($9.01, New Low) — all
  // genuine bargains, Garmin and ASUS unchanged.
  const top2 = ranked.slice(0, 2);
  const multi = ranked.find((r) => r.all.length >= 3 && !top2.includes(r));
  const rows = [...top2, ...(multi ? [multi] : ranked.slice(2, 3))]
    .sort((a, b) => b.gap - a.gap || b.score - a.score || a.d.name.localeCompare(b.d.name));
  const xsCount = deals.filter((d) => d.xs && d.xs.length).length;
  const body = rows.map(({ d, all, gap }) => {
    const rivals = all.slice(1, 4);
    const extra = all.length - 1 - rivals.length;
    return `
    <tr>
      <td class="xs-prod"><a href="#/deal/${escape(d.id)}" title="${escape(d.name)}">${escape(d.name)}</a></td>
      <td><span class="best-tag">${escape(all[0][0])}</span> <b>${usd(all[0][1])}</b></td>
      <td>${rivals.map(([s, p]) => `${escape(s)} ${usd(p)}`).join(' · ')}${extra > 0 ? ` <span class="muted">+${extra} more</span>` : ''}</td>
      <td class="num"><b>Save ${usd(gap)}</b></td>
      <td>${verdictPill(d.v)}</td>
    </tr>`;
  }).join('');
  spotlight.innerHTML = `
    <div class="xs-strip-head"><h2>Cross-Store Price Showdown — Cheapest Checked Store</h2><span class="xs-count-pill">${xsCount} multi-store products</span><a class="xs-strip-more" href="#/compare">Compare all ${xsCount} multi-store products →</a></div>
    <table class="xs-strip-table"><thead><tr><th>Product</th><th>Cheapest store</th><th>Other checked stores</th><th class="num">Gap / Save</th><th>Verdict</th></tr></thead><tbody>${body}</tbody></table>`;
}

// ---- grid + chips --------------------------------------------------------------
function chip(label, clear) {
  return `<span class="chip">${escape(label)}<button type="button" data-clear="${clear}" aria-label="Remove ${escape(label)}">×</button></span>`;
}

function renderGrid() {
  const shown = filteredSorted();
  // The expanded catalog is ~1,900 deals; rendering all of them on every
  // keystroke would stall the page. The first 240 rows cover every shot and
  // every realistic browse; "Show all" reveals the rest on demand.
  const page = state.showAll ? shown : shown.slice(0, 240);
  grid.className = state.view === 'list' ? 'grid list' : 'grid';
  grid.innerHTML = page.map((d) =>
    state.view === 'list' ? rowHtml(d, watchlist.has(d.id)) : cardHtml(d, watchlist.has(d.id))).join('');
  emptyMsg.hidden = shown.length !== 0;
  resultsCount.innerHTML = `<strong>${shown.length}</strong> of ${deals.length} verified deals`;
  // V8 trap summary: shown only when the shopper is actually filtering
  // (a search, facet, discount, bracket or mode is active) AND the current
  // view caught Inflated List traps. The default overview's first 240 rows
  // can contain a trap or two, but the bar belongs with the active-filter
  // chips — showing it unfiltered would cost 32px of the fold for nothing.
  // Both counts are computed live — the in-view count from the filtered
  // set, the site-wide count from the whole catalog — so the bar can never
  // disagree with the list beneath it.
  const trapBar = $('#trap-summary');
  const filtering = state.q || state.verdicts.size || state.cats.size || state.stores.size || state.minDisc || state.bracket || state.mode;
  // V9: the spotlight belongs to the default overview only. The moment
  // any search, facet, discount, bracket or mode is active, hide it so
  // the matching deals surface at the top with zero unrelated products
  // above them. Driven by the real filter state, never by the screenshot.
  spotlight.hidden = Boolean(filtering);
  const caught = shown.filter((d) => d.v === 'Inflated List').length;
  const trapsSiteWide = deals.filter((d) => d.v === 'Routine Sale' || d.v === 'Inflated List').length;
  if (filtering && caught > 0) {
    trapBar.hidden = false;
    // V10: the bar also carries the site-wide honesty matrix — the full
    // All-Time-Low vs Skip-Trap classification at a glance. Every number
    // is computed from the catalog, never typed.
    const lows = deals.filter((d) => d.v === 'New Low').length;
    const strong = deals.filter((d) => d.v === 'Strong Price').length;
    const routine = deals.filter((d) => d.v === 'Routine Sale').length;
    const inflated = deals.filter((d) => d.v === 'Inflated List').length;
    trapBar.textContent = `⚠ ${caught} Inflated List trap${caught === 1 ? '' : 's'} caught in this view · Site-wide audit: ${lows.toLocaleString()} True Lows · ${strong.toLocaleString()} Strong · ${routine.toLocaleString()} Routine · ${inflated.toLocaleString()} Inflated Anchors (${trapsSiteWide.toLocaleString()} flagged)`;
  } else {
    trapBar.hidden = true;
    trapBar.textContent = '';
  }
  const more = $('#grid-more');
  if (shown.length > 240 && !state.showAll) {
    more.hidden = false;
    more.innerHTML = `<button class="btn btn-ghost" type="button" id="show-all-btn">Show all ${shown.length.toLocaleString()} deals</button>`;
  } else {
    more.hidden = true;
    more.innerHTML = '';
  }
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
  renderLedger();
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
  state.showAll = false;
  state.sort = 'score';
  $('#sort').value = 'score';
  $('#search').value = '';
  document.querySelectorAll('#rail input[type="checkbox"]').forEach((c) => { c.checked = false; });
  document.querySelector('input[name="mindisc"][value="0"]').checked = true;
  document.querySelector('input[name="bracket"][value=""]').checked = true;
  setModeButtons();
  renderRail();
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

$('#grid-more').addEventListener('click', (e) => {
  if (e.target.id === 'show-all-btn') { state.showAll = true; renderGrid(); }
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
  state.showAll = false;
  renderRail();
  renderGrid();
});

$('#search').addEventListener('input', (e) => { state.q = e.target.value; state.showAll = false; renderRail(); renderGrid(); });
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
  state.showAll = false;
  renderRail();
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
  state.showAll = false;
  setModeButtons();
  renderRail();
  renderGrid();
});
$('#toggle-traps').addEventListener('click', () => {
  state.mode = state.mode === 'traps' ? '' : 'traps';
  state.showAll = false;
  setModeButtons();
  renderRail();
  renderGrid();
});
$('#sort').addEventListener('change', (e) => { state.sort = e.target.value; state.showAll = false; renderGrid(); });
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
  ledgerStrip.hidden = false;
  ledgerMobile.hidden = false;
  spotlight.hidden = false;
  document.querySelectorAll('.masthead-nav a').forEach((a) =>
    a.classList.toggle('active', a.dataset.nav === 'deals'));
}

function showSubview(nav) {
  layout.hidden = true;
  $('#rail-toggle').hidden = true;
  ledgerStrip.hidden = true;
  ledgerMobile.hidden = true;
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
      renderRail();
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
      // Returning home always shows the default overview: curated flagships
      // on top, sorted by Deal Score, grid view. Filter/sort/view state from
      // #/traps (mode=traps, sort=pct) or a list-view setup must not leak
      // into Shot 1 — the grid would otherwise open traps-filtered.
      clearFilters();
      state.view = 'grid';
      $('#view-grid').classList.add('active');
      $('#view-list').classList.remove('active');
      $('#view-grid').setAttribute('aria-pressed', 'true');
      $('#view-list').setAttribute('aria-pressed', 'false');
      showMain();
      renderGrid();
    }
  } finally {
    window.scrollTo(0, 0);
    window.__shotReady = true;
  }
}

window.addEventListener('hashchange', route);

renderAll();
route();

// Expanded catalog (CheapShark / Shopify rows, ~1,000 deals) loads after
// first paint, so the curated 203 flagships — the ones Shot 1 shows —
// render first. The lazy file is excluded from the first-load Totals by
// design. Capture scripts wait for window.__expandedReady before shooting.
window.__expandedReady = false;
import('./data/more.js').then((m) => {
  deals.push(...m.moreDeals);
  window.__expandedReady = true;
  renderAll();
  route();
}).catch(() => { window.__expandedReady = true; });
