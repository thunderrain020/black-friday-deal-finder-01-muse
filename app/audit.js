// Audit log and shortlist — loaded only when the shopper opens #/audit or
// #/shortlist, via import() from main.js. The audit table recomputes every deal's
// discount and dollars saved from its two prices and prints PASS when both match
// the stored values exactly.

import { escape, usd, usdWas, moneySaved, pctOff, verdictPill, checkedLabel } from './views.js';
import { exportCsv, exportJson } from './main.js';

function storeBreakdown(deals) {
  const counts = new Map();
  for (const d of deals) counts.set(d.store, (counts.get(d.store) ?? 0) + 1);
  return [...counts.entries()].sort((a, b) => b[1] - a[1]);
}

export function renderAudit(container, deals) {
  const lows = deals.filter((d) => d.v === 'New Low').length;
  const strong = deals.filter((d) => d.v === 'Strong Price').length;
  const traps = deals.filter((d) => d.v === 'Routine Sale' || d.v === 'Inflated List').length;
  const totalSaved = deals.reduce((s, d) => s + Math.max(moneySaved(d), 0), 0);
  const mathPass = deals.filter((d) => pctOff(d) === d.pct && moneySaved(d) === d.save).length;

  const rows = [...deals]
    .sort((a, b) => new Date(b.at) - new Date(a.at))
    .map((d) => {
      const mathOk = pctOff(d) === d.pct && moneySaved(d) === d.save;
      return `<tr>
      <td><a href="${escape(d.url)}" rel="noopener">${escape(d.name)}</a><br><span style="color:#78716c">${escape(d.store)} · ${escape(d.cat)}</span></td>
      <td class="num">${usd(d.sale)}</td>
      <td class="num"><s>${usdWas(d.usual, d.sale)}</s></td>
      <td class="num">${d.pct}%</td>
      <td class="num">${usd(Math.max(moneySaved(d), 0))}</td>
      <td>${verdictPill(d.v)}</td>
      <td class="num">${checkedLabel(d.at)}</td>
      <td><a href="${escape(d.srcUrl)}" rel="noopener">${escape(d.src)}</a></td>
      <td class="${mathOk ? 'pass' : 'fail'}">${mathOk ? 'PASS ✓' : 'FAIL ✗'}</td>
    </tr>`;
    }).join('');

  const breakdown = storeBreakdown(deals)
    .map(([store, n]) => `<li><b>${escape(store)}</b> — ${n} deal${n > 1 ? 's' : ''} checked</li>`)
    .join('');

  container.innerHTML = `<div class="panel">
    <div class="close-row"><a class="mini-btn" href="#/" style="text-decoration:none">← Back to deals</a></div>
    <h2>Audit log</h2>
    <p class="panel-sub">Every deal on this site, with the source that showed its price, the time it was checked, and a re-computed discount check. Nothing here is taken on trust — the math is re-run from the two prices on every load.</p>
    <div class="stat-cards">
      <div class="stat-card"><div class="stat-num">${deals.length}</div><div class="stat-label">Deals checked</div></div>
      <div class="stat-card"><div class="stat-num">${lows}</div><div class="stat-label">New lows</div></div>
      <div class="stat-card"><div class="stat-num">${strong}</div><div class="stat-label">Strong prices</div></div>
      <div class="stat-card"><div class="stat-num">${mathPass}/${deals.length} PASS ✓</div><div class="stat-label">Math audit</div></div>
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
    <ul style="margin:0;padding-left:20px;font-size:14px">${breakdown}</ul>
    <p class="panel-sub" style="margin-top:16px">${traps} deal${traps === 1 ? ' is' : 's are'} flagged <b>Routine Sale</b> or <b>Inflated List</b> on purpose — a finder that only ever says "great deal" is not checking anything. Total savings if you bought one of each: <b>${usd(totalSaved)}</b>.</p>
  </div>`;

  container.querySelector('#audit-export-all').addEventListener('click', () =>
    exportCsv(deals, 'pricecheck-ledger-all-deals.csv'));
  container.querySelector('#audit-export-json').addEventListener('click', () =>
    exportJson(deals, 'pricecheck-ledger-all-deals.json'));
}

export function renderShortlist(container, saved, watchlist) {
  const head = saved.length === 0
    ? `<p class="panel-sub">Your shortlist is empty. Tap <b>☆ Save</b> on any deal card and it lands here, saved on this device, ready to export.</p>`
    : `<p class="panel-sub">${saved.length} deal${saved.length > 1 ? 's' : ''} saved on this device. Export them as CSV or JSON to take to the store, or open each link to buy.</p>`;
  const rows = saved.map((d) => `<tr>
      <td><a href="${escape(d.url)}" rel="noopener">${escape(d.name)}</a><br><span style="color:#78716c">${escape(d.store)} · ${escape(d.cat)}</span></td>
      <td class="num"><b>${usd(d.sale)}</b><br><s>${usdWas(d.usual, d.sale)}</s></td>
      <td class="num">${pctOff(d)}% off</td>
      <td>${verdictPill(d.v)}</td>
      <td><a href="${escape(d.url)}" rel="noopener">View at Store →</a></td>
    </tr>`).join('');
  container.innerHTML = `<div class="panel">
    <div class="close-row"><a class="mini-btn" href="#/" style="text-decoration:none">← Back to deals</a></div>
    <h2>Your shortlist</h2>
    ${head}
    ${saved.length ? `<div class="toolbar"><button class="btn" type="button" id="shortlist-export-csv">Export shortlist CSV</button><button class="btn btn-ghost" type="button" id="shortlist-export-json">Export shortlist JSON</button></div>
    <div class="audit-table-wrap"><table class="audit-table">
      <thead><tr><th>Product</th><th>Price</th><th>Discount</th><th>Verdict</th><th>Link</th></tr></thead>
      <tbody>${rows}</tbody>
    </table></div>` : ''}
  </div>`;
  const csvBtn = container.querySelector('#shortlist-export-csv');
  if (csvBtn) csvBtn.addEventListener('click', () => exportCsv(saved, 'pricecheck-ledger-shortlist.csv'));
  const jsonBtn = container.querySelector('#shortlist-export-json');
  if (jsonBtn) jsonBtn.addEventListener('click', () => exportJson(saved, 'pricecheck-ledger-shortlist.json'));
}
