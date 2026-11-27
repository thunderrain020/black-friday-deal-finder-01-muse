// Audit log and shortlist — loaded only when the shopper opens #/audit or #/shortlist,
// via import() from main.js. The audit table recomputes every deal's discount from its two
// prices and prints PASS when the stored percentage matches exactly.

import { escape, usd, moneySaved, pctOff, verdictPill, checkedLabel } from './views.js';
import { exportCsv } from './main.js';

function storeBreakdown(deals) {
  const counts = new Map();
  for (const d of deals) counts.set(d.store, (counts.get(d.store) ?? 0) + 1);
  return [...counts.entries()].sort((a, b) => b[1] - a[1]);
}

export function renderAudit(container, deals) {
  const lows = deals.filter((d) => d.verdict === 'All-Time Low').length;
  const strong = deals.filter((d) => d.verdict === 'Strong Price').length;
  const weak = deals.filter((d) => d.verdict === 'Routine Sale' || d.verdict === 'Inflated / Skip').length;
  const totalSaved = deals.reduce((s, d) => s + moneySaved(d), 0);

  const rows = [...deals]
    .sort((a, b) => new Date(b.checkedAt) - new Date(a.checkedAt))
    .map((d) => {
      const mathOk = pctOff(d) === d.discountPct;
      return `<tr>
      <td><a href="${escape(d.productUrl)}" rel="noopener">${escape(d.name)}</a><br><span style="color:#78716c">${escape(d.store)} · ${escape(d.category)}</span></td>
      <td class="num">${usd(d.salePrice)}</td>
      <td class="num"><s>${usd(d.usualPrice)}</s></td>
      <td class="num">${d.discountPct}%</td>
      <td class="num">${usd(moneySaved(d))}</td>
      <td>${verdictPill(d.verdict)}</td>
      <td class="num">${checkedLabel(d.checkedAt)}</td>
      <td><a href="${escape(d.sourceUrl)}" rel="noopener">${escape(d.sourceName)}</a></td>
      <td class="${mathOk ? 'pass' : ''}">${mathOk ? 'PASS ✓' : 'FAIL ✗'}</td>
    </tr>`;
    }).join('');

  const breakdown = storeBreakdown(deals)
    .map(([store, n]) => `<li><b>${escape(store)}</b> — ${n} deal${n > 1 ? 's' : ''} checked</li>`)
    .join('');

  container.innerHTML = `<div class="panel">
    <div class="close-row"><a class="mini-btn" href="#/" style="text-decoration:none">← Back to deals</a></div>
    <h2>Verification ledger</h2>
    <p class="panel-sub">Every deal on this site, with the source that showed its price, the time it was checked, and a re-computed discount check. Nothing here is taken on trust — the math is re-run from the two prices on every load.</p>
    <div class="stat-cards">
      <div class="stat-card"><div class="stat-num">${deals.length}</div><div class="stat-label">Deals checked</div></div>
      <div class="stat-card"><div class="stat-num">${lows}</div><div class="stat-label">All-time lows</div></div>
      <div class="stat-card"><div class="stat-num">${strong}</div><div class="stat-label">Strong prices</div></div>
      <div class="stat-card"><div class="stat-num">${usd(totalSaved)}</div><div class="stat-label">Total savings if you bought one of each</div></div>
    </div>
    <div class="toolbar">
      <button class="btn" type="button" id="audit-export-all">Export all deals CSV</button>
      <button class="btn btn-ghost" type="button" id="audit-export-json">Export all deals JSON</button>
    </div>
    <div class="audit-table-wrap">
    <table class="audit-table">
      <thead><tr><th>Product</th><th>Sale</th><th>Usual</th><th>% off</th><th>Saved</th><th>Verdict</th><th>Checked</th><th>Source</th><th>Math</th></tr></thead>
      <tbody>${rows}</tbody>
    </table>
    </div>
    <h3 style="margin:22px 0 6px">Stores checked</h3>
    <ul style="margin:0;padding-left:20px;font-family:system-ui,sans-serif;font-size:14px">${breakdown}</ul>
    <p class="panel-sub" style="margin-top:16px">${weak} deal${weak === 1 ? ' is' : 's are'} flagged <b>Routine Sale</b> or <b>Inflated</b> on purpose — a finder that only ever says “great deal” is not checking anything.</p>
  </div>`;

  container.querySelector('#audit-export-all').addEventListener('click', () =>
    exportCsv(deals, 'pricecheck-ledger-all-deals.csv'));
  container.querySelector('#audit-export-json').addEventListener('click', () => {
    const blob = new Blob([JSON.stringify(deals, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'pricecheck-ledger-all-deals.json';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  });
}

export function renderShortlist(container, saved, watchlist) {
  const head = saved.length === 0
    ? `<p class="panel-sub">Your shortlist is empty. Tap <b>☆ Save</b> on any deal card and it lands here, saved on this device, ready to export.</p>`
    : `<p class="panel-sub">${saved.length} deal${saved.length > 1 ? 's' : ''} saved on this device. Export them as CSV to take to the store, or open each link to buy.</p>`;
  const rows = saved.map((d) => `<tr>
      <td><a href="${escape(d.productUrl)}" rel="noopener">${escape(d.name)}</a><br><span style="color:#78716c">${escape(d.store)} · ${escape(d.category)}</span></td>
      <td class="num"><b>${usd(d.salePrice)}</b><br><s>${usd(d.usualPrice)}</s></td>
      <td class="num">${pctOff(d)}% off</td>
      <td>${verdictPill(d.verdict)}</td>
      <td><a href="${escape(d.productUrl)}" rel="noopener">View at Store →</a></td>
    </tr>`).join('');
  container.innerHTML = `<div class="panel">
    <div class="close-row"><a class="mini-btn" href="#/" style="text-decoration:none">← Back to deals</a></div>
    <h2>Your shortlist</h2>
    ${head}
    ${saved.length ? `<div class="toolbar"><button class="btn" type="button" id="shortlist-export">Export shortlist CSV</button></div>
    <div class="audit-table-wrap"><table class="audit-table">
      <thead><tr><th>Product</th><th>Price</th><th>Discount</th><th>Verdict</th><th>Link</th></tr></thead>
      <tbody>${rows}</tbody>
    </table></div>` : ''}
  </div>`;
  const btn = container.querySelector('#shortlist-export');
  if (btn) btn.addEventListener('click', () => exportCsv(saved, 'pricecheck-ledger-shortlist.csv'));
}
