// Compare drawer — loaded only when the shopper opens #/compare, via import() from main.js.
// Shows up to three deals side by side with the cheapest row highlighted.

import { escape, usd, moneySaved, pctOff, verdictPill, checkedLabel } from './views.js';

export function renderCompare(container, picked, ids, compareSet) {
  const rows = picked.map((d) => {
    const cheapest = picked.length > 1 && d.salePrice === Math.min(...picked.map((x) => x.salePrice));
    return `<tr class="${cheapest ? 'best-row' : ''}">
      <th scope="row" style="text-transform:none;letter-spacing:0">${escape(d.name)}<br><span style="font-weight:400;text-transform:none;letter-spacing:0">${escape(d.spec)}</span></th>
      <td>${escape(d.store)}</td>
      <td><span class="big">${usd(d.salePrice)}</span>${cheapest ? ' <span class="best-tag">Cheapest</span>' : ''}<br><s>${usd(d.usualPrice)}</s></td>
      <td>${pctOff(d)}%<br>Save ${usd(moneySaved(d))}</td>
      <td>${verdictPill(d.verdict)}</td>
      <td>Checked ${checkedLabel(d.checkedAt)}<br><a href="${escape(d.productUrl)}" rel="noopener">View at Store →</a></td>
    </tr>`;
  }).join('');

  const hint = picked.length === 0
    ? `<p class="panel-sub">Nothing to compare yet — tap <b>+ Compare</b> on up to three deal cards, or open <a href="#/">all deals</a> and pick some.</p>`
    : `<p class="panel-sub">Comparing ${picked.length} deal${picked.length > 1 ? 's' : ''} side by side. Prices are the ones we checked on Nov 27, 2026 — the store link is the final word before you buy.</p>`;

  container.innerHTML = `<div class="panel">
    <div class="close-row"><a class="mini-btn" href="#/" style="text-decoration:none">✕ Close compare</a></div>
    <h2>Compare deals</h2>
    ${hint}
    ${picked.length ? `<div style="overflow-x:auto"><table class="compare-table">
      <thead><tr><th>Product</th><th>Store</th><th>Price</th><th>Discount</th><th>Verdict</th><th>Checked</th></tr></thead>
      <tbody>${rows}</tbody>
    </table></div>` : ''}
    <p class="panel-sub" style="margin-top:14px">Tip: the <b>Spotlight</b> on the main page already compares the same product across stores wherever we found it twice.</p>
  </div>`;
}
