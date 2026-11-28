// Store vs Store — loaded only when the shopper opens #/compare, via import()
// from main.js. Same exact product at two stores: who is actually cheapest, and
// by how much. Matchups come from two places: the same product listed at both
// stores as separate rows, and deals that carry explicit cross-store prices (xs).

import { escape, usd, moneySaved, pctOff, verdictPill, checkedLabel, dealScore } from './views.js';

function normName(name) {
  return name.toLowerCase().replace(/[^a-z0-9]+/g, ' ').replace(/\s+/g, ' ').trim();
}

// All matchups between store A and store B: [{deal, aPrice, bPrice, aDeal, bDeal}]
export function matchups(deals, storeA, storeB) {
  const out = [];
  const seen = new Set();
  // 1) Same product as separate rows at both stores.
  const groups = new Map();
  for (const d of deals) {
    const k = normName(d.name);
    if (!groups.has(k)) groups.set(k, []);
    groups.get(k).push(d);
  }
  for (const g of groups.values()) {
    const a = g.find((d) => d.store === storeA);
    const b = g.find((d) => d.store === storeB);
    if (a && b && a.id !== b.id) {
      out.push({ deal: a, aPrice: a.sale, bPrice: b.sale, aDeal: a, bDeal: b });
      seen.add(a.id);
    }
  }
  // 2) Deals at A carrying an explicit cross-store price at B (and vice versa).
  for (const d of deals) {
    if (!d.xs || seen.has(d.id)) continue;
    const other = d.xs.find((p) => p[0] === storeB);
    if (d.store === storeA && other) {
      out.push({ deal: d, aPrice: d.sale, bPrice: other[1], aDeal: d, bDeal: null });
      seen.add(d.id);
    } else if (d.store === storeB) {
      const back = d.xs.find((p) => p[0] === storeA);
      if (back) {
        out.push({ deal: d, aPrice: back[1], bPrice: d.sale, aDeal: null, bDeal: d });
        seen.add(d.id);
      }
    }
  }
  return out.sort((x, y) => Math.abs(y.aPrice - y.bPrice) - Math.abs(x.aPrice - x.bPrice));
}

export function renderCompare(container, deals) {
  const stores = [...new Set(deals.map((d) => d.store))].sort();
  const state = { a: 'Amazon', b: 'Best Buy' };
  if (!stores.includes(state.a)) state.a = stores[0];
  if (!stores.includes(state.b)) state.b = stores[1] ?? stores[0];

  function tableHtml() {
    const rows = matchups(deals, state.a, state.b);
    const totalSave = rows.reduce((s, r) => s + Math.abs(r.aPrice - r.bPrice), 0);
    const aWins = rows.filter((r) => r.aPrice < r.bPrice).length;
    const bWins = rows.filter((r) => r.bPrice < r.aPrice).length;
    const ties = rows.length - aWins - bWins;
    const body = rows.map((r) => {
      const d = r.deal;
      const aCheaper = r.aPrice < r.bPrice;
      const bCheaper = r.bPrice < r.aPrice;
      const link = r.aDeal ? r.aDeal.url : r.bDeal.url;
      return `<tr class="${aCheaper || bCheaper ? 'best-row' : ''}">
      <td><a href="${escape(link)}" rel="noopener">${escape(d.name)}</a><br><span style="color:#78716c">${escape(d.spec)}</span></td>
      <td class="num"><b>${usd(r.aPrice)}</b>${aCheaper ? ' <span class="best-tag">Cheapest</span>' : ''}</td>
      <td class="num"><b>${usd(r.bPrice)}</b>${bCheaper ? ' <span class="best-tag">Cheapest</span>' : ''}</td>
      <td class="num">${aCheaper || bCheaper ? usd(Math.abs(r.aPrice - r.bPrice)) : '—'}</td>
      <td>${verdictPill(d.v)}</td>
      <td>Score ${dealScore(d)} · Checked ${checkedLabel(d.at)}</td>
    </tr>`;
    }).join('');
    return { rows, totalSave, aWins, bWins, ties, body };
  }

  function render() {
    const t = tableHtml();
    container.querySelector('#vs-summary').innerHTML = t.rows.length
      ? `<b>${t.rows.length}</b> products found at both stores. ${escape(state.a)} wins ${t.aWins}, ${escape(state.b)} wins ${t.bWins}${t.ties ? `, ${t.ties} tied` : ''}. Picking the cheaper store every time saves <b>${usd(t.totalSave)}</b> in total.`
      : `No product found at both ${escape(state.a)} and ${escape(state.b)} in this data set. Try another pair — Amazon vs Best Buy has the most overlap.`;
    container.querySelector('#vs-table-wrap').innerHTML = t.rows.length
      ? `<table class="compare-table"><thead><tr><th>Product</th><th>${escape(state.a)}</th><th>${escape(state.b)}</th><th>Gap</th><th>Verdict</th><th>Score / checked</th></tr></thead><tbody>${t.body}</tbody></table>`
      : '';
  }

  const opts = (sel) => stores.map((s) => `<option ${s === sel ? 'selected' : ''}>${escape(s)}</option>`).join('');
  container.innerHTML = `<div class="panel">
    <div class="close-row"><a class="mini-btn" href="#/" style="text-decoration:none">← Back to deals</a></div>
    <h2>Store vs Store</h2>
    <p class="panel-sub">The same exact product at two stores — no "was" prices, no different models, just the checked sale price at each. Prices are the ones we read on Nov 28, 2026; the store link is the final word before you buy.</p>
    <div class="vs-picks">
      <label>Store A <select id="vs-a">${opts(state.a)}</select></label>
      <span aria-hidden="true"><b>vs</b></span>
      <label>Store B <select id="vs-b">${opts(state.b)}</select></label>
      <span class="vs-note" id="vs-summary"></span>
    </div>
    <div class="audit-table-wrap" id="vs-table-wrap"></div>
    <p class="panel-sub" style="margin-top:14px">Tip: every deal card also carries its own cross-store chip — <b>✓ Lowest of 3 stores</b> or <b>⚠ $20 cheaper at Amazon</b> — wherever we found the same product twice.</p>
  </div>`;
  container.querySelector('#vs-a').addEventListener('change', (e) => { state.a = e.target.value; render(); });
  container.querySelector('#vs-b').addEventListener('change', (e) => { state.b = e.target.value; render(); });
  render();
}
