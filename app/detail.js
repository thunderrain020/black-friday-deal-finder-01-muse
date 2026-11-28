// Deal Price-Truth Inspector — loaded only when a shopper opens #/deal/<id>,
// via import() from main.js. 90-day history chart from real dated points only,
// honest-price vs store-"was" bars, an out-the-door net price calculator, the
// Why-It-Scores breakdown, and the cross-store table — plus the shortlist and
// math-audit strip below, so the whole truth fits on one screen.

import { escape, usd, usdWas, moneySaved, pctOff, verdictPill, checkedLabel, dealScore, condBadges } from './views.js';
import { exportCsv, exportJson } from './main.js';

function historyChart(d) {
  if (!d.h || d.h.length < 2) {
    return `<p class="panel-sub">No dated history points for this product — the evidence line above states exactly what we know. We do not draw a chart from invented points.</p>`;
  }
  const pts = d.h.map((p) => ({ label: String(p[0]), price: Number(p[1]) }));
  const lo = Math.min(...pts.map((p) => p.price), d.sale);
  const hi = Math.max(...pts.map((p) => p.price), d.usual);
  const span = hi - lo || 1;
  const w = 900, ht = 75, padL = 82, padR = 16, padT = 6, padB = 16;
  const x = (i) => padL + (i * (w - padL - padR)) / (pts.length - 1);
  const y = (p) => padT + ((hi - p) / span) * (ht - padT - padB);
  const line = pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${x(i).toFixed(1)},${y(p.price).toFixed(1)}`).join(' ');
  const dots = pts.map((p, i) => {
    const anchor = i === 0 ? 'start' : i === pts.length - 1 ? 'end' : 'middle';
    const lx = i === 0 ? x(i) + 5 : i === pts.length - 1 ? x(i) - 5 : x(i);
    return `<circle cx="${x(i).toFixed(1)}" cy="${y(p.price).toFixed(1)}" r="4" fill="#0369A1"/><text x="${lx.toFixed(1)}" y="${y(p.price) - 9}" text-anchor="${anchor}" font-size="11" fill="#1C1917" font-weight="700">${usd(p.price)}</text><text x="${lx.toFixed(1)}" y="${ht - 6}" text-anchor="${anchor}" font-size="10.5" fill="#78716C">${escape(p.label)}</text>`;
  }).join('');
  const saleY = y(d.sale);
  // V9: the fake anchor vs the real street, visible in half a second.
  // A dashed crimson line at the store's "was" price, and a shaded band
  // across the real street range — the min/max of the deal's own dated
  // history points. For the XM5 Amazon deal that band is $186.12–$199.99
  // against a $399.99 "was": the street cluster sits far below the anchor.
  // Both are computed from this deal's numbers, never hardcoded. The band
  // label and the "was" label live in the legend row below the chart, so
  // they can never collide with a point label inside the SVG; the in-chart
  // "was" label sits right-aligned, below the line when the line is near
  // the top, above it otherwise.
  const streetLo = Math.min(...pts.map((p) => p.price));
  const streetHi = Math.max(...pts.map((p) => p.price));
  const bandTop = y(streetHi);
  const bandBot = y(streetLo);
  const wasY = y(d.usual);
  const wasLabelY = wasY < ht - 24 ? wasY + 13 : wasY - 5;
  // The dashed line marks the sale price, but its label lives in the chart
  // header as a pill — never in the left gutter, where it collided with the
  // low Y-axis tick ("Sale $199.99" over "$186.12").
  return `<div class="chart-wrap"><svg viewBox="0 0 ${w} ${ht}" width="100%" role="img" aria-label="Price history chart for ${escape(d.name)}">
  <rect x="${padL}" y="${bandTop.toFixed(1)}" width="${w - padL - padR}" height="${Math.max(2, bandBot - bandTop).toFixed(1)}" fill="rgba(4,120,87,0.10)"/>
  <line x1="${padL}" y1="${wasY.toFixed(1)}" x2="${w - padR}" y2="${wasY.toFixed(1)}" stroke="#B91C1C" stroke-dasharray="6 4" stroke-width="1.5"/>
  <text x="${w - padR}" y="${wasLabelY.toFixed(1)}" text-anchor="end" font-size="11" fill="#B91C1C" font-weight="700">${usd(d.usual)} Store "was"</text>
  <line x1="${padL}" y1="${saleY}" x2="${w - padR}" y2="${saleY}" stroke="#047857" stroke-dasharray="5 4" stroke-width="1.5"/>
  <text x="${padL - 6}" y="${padT + 4}" text-anchor="end" font-size="11" fill="#78716C">${usd(hi)}</text>
  <text x="${padL - 6}" y="${ht - padB + 4}" text-anchor="end" font-size="11" fill="#78716C">${usd(lo)}</text>
  <path d="${line}" fill="none" stroke="#0369A1" stroke-width="2"/>
  ${dots}</svg>
  <p class="chart-legend"><span class="legend-swatch legend-was"></span>${usd(d.usual)} Store "was" — dashed crimson <span class="legend-swatch legend-street"></span>Real street range ${usd(streetLo)}–${usd(streetHi)}</p></div>`;
}

function honestBars(d) {
  const pts = (d.h ?? []).map((p) => Number(p[1]));
  const sorted = [...pts].sort((a, b) => a - b);
  const median = sorted.length ? sorted[Math.floor(sorted.length / 2)] : null;
  const max = Math.max(d.usual, median ?? 0, d.sale);
  const bar = (label, value, color) => {
    const pct = Math.max(2, Math.round((value / max) * 100));
    return `<div class="bar-row"><span>${escape(label)}</span><div class="bar-track"><div class="bar-fill" style="width:${pct}%;background:${color}"></div></div><b>${usd(value)}</b></div>`;
  };
  return `${bar('Sale price', d.sale, '#047857')}
  ${median !== null ? bar('Dated median', median, '#0369A1') : ''}
  ${bar('Store "was" price', d.usual, '#B91C1C')}`;
}

function scoreWhy(d) {
  const base = { 'New Low': 80, 'Strong Price': 65, 'Routine Sale': 42, 'Inflated List': 22 }[d.v] ?? 42;
  const pctAdj = (pctOff(d) - 30) / 3;
  const saveAdj = (Math.min(Math.max(moneySaved(d), 0), 300) / 300) * 6;
  const capped = (d.v === 'Inflated List' && dealScore(d) < Math.round(base + pctAdj + saveAdj))
    || (d.v === 'Routine Sale' && dealScore(d) < Math.round(base + pctAdj + saveAdj));
  return `<ul class="score-why">
    <li><span>Verdict base — ${escape(d.v)}</span><b>${base}</b></li>
    <li><span>Depth of cut — ${pctOff(d)}% off (baseline 30%)</span><b>${pctAdj >= 0 ? '+' : ''}${pctAdj.toFixed(1)}</b></li>
    <li><span>Dollars saved — ${usd(Math.max(moneySaved(d), 0))} (capped at $300)</span><b>+${saveAdj.toFixed(1)}</b></li>
    ${capped ? `<li><span>Trap cap applied — ${d.v === 'Inflated List' ? 'max 35' : 'max 55'} whatever the "was" claims</span><b>−${(Math.round(base + pctAdj + saveAdj) - dealScore(d))}</b></li>` : ''}
    <li><span><b>Deal Score</b></span><b>${dealScore(d)} / 100</b></li>
  </ul>`;
}

function crossStoreTable(d) {
  const rows = [[d.store, d.sale, true], ...(d.xs ?? []).map((p) => [p[0], p[1], false])];
  const best = Math.min(...rows.map((r) => r[1]));
  const bestStore = rows.find((r) => r[1] === best)[0];
  const body = rows.map(([store, price]) =>
    `<tr class="${price === best ? 'best-row' : ''}"><td>${escape(store)}${price === best ? ' <span class="best-tag">Cheapest</span>' : ''}</td><td class="num"><b>${usd(price)}</b></td><td class="num">${price === best ? '—' : '+' + usd(price - best) + ' vs cheapest'}</td></tr>`).join('');
  // When another store beats this one, say so in one line — computed from
  // the same rows, never hardcoded.
  const skip = best < d.sale
    ? `<p class="skip-callout">⚠ Skip here: ${usd(d.sale - best)} cheaper at ${escape(bestStore)} (${usd(best)})</p>`
    : '';
  return `${skip}<table class="xs-table"><thead><tr><th>Store</th><th>Price</th><th>Gap</th></tr></thead><tbody>${body}</tbody></table>`;
}

export function renderDetail(container, deals, id, watchlist) {
  const d = deals.find((x) => x.id === id)
    ?? [...deals].filter((x) => x.h && x.h.length >= 3).sort((a, b) => dealScore(b) - dealScore(a))[0]
    ?? [...deals].sort((a, b) => dealScore(b) - dealScore(a))[0];
  const saved = deals.filter((x) => watchlist.has(x.id));
  const mathPass = deals.filter((x) => pctOff(x) === x.pct && moneySaved(x) === x.save).length;

  container.innerHTML = `<div class="panel">
    <div class="close-row"><a class="mini-btn" href="#/" style="text-decoration:none">← Back to deals</a></div>
    <h2>Deal Price-Truth Inspector</h2>
    <div class="insp-head">
      <div class="insp-head-top">${verdictPill(d.v)}<span class="score score-${dealScore(d) >= 80 ? 'hi' : dealScore(d) >= 60 ? 'mid' : dealScore(d) >= 40 ? 'lo' : 'bad'}" title="Deal Score ${dealScore(d)}/100">${dealScore(d)}</span><span class="store-badge">${escape(d.store)}</span><span class="insp-price"><span class="sale">${usd(d.sale)}</span><s class="usual">${usdWas(d.usual, d.sale)}</s><span class="pct-pill">−${pctOff(d)}%</span><span class="save-amt">Save ${usd(Math.max(moneySaved(d), 0))}</span></span></div>
      <h3 class="insp-name">${escape(d.name)} <span class="insp-spec">— ${escape(d.spec)} · ${escape(d.cat)}</span></h3>
      <p class="evidence" style="min-height:0;-webkit-line-clamp:1">${escape(d.ev)}</p>
      <p class="math-proof">(${usdWas(d.usual, d.sale)} − ${usd(d.sale)}) ÷ ${usdWas(d.usual, d.sale)} = ${pctOff(d)}% off · Save ${usd(Math.max(moneySaved(d), 0))}</p>
      ${condBadges(d)}
      <p class="checked">Checked ${checkedLabel(d.at)} · Source: <a href="${escape(d.srcUrl)}" rel="noopener">${escape(d.src)}</a> · <a href="${escape(d.url)}" rel="noopener">View at Store →</a></p>
    </div>
    <div class="insp-grid">
      <div class="insp-card" style="margin-bottom:10px">
        <h3>90-day price history — real points only <span class="sale-pill">Sale ${usd(d.sale)} · Now</span></h3>
        ${historyChart(d)}
      </div>
      <div class="insp-trio">
        <div class="insp-card">
          <h3>Honest price vs the store's "was"</h3>
          ${honestBars(d)}
        </div>
        <div class="insp-card">
          <h3>Out-the-door calculator</h3>
          <div class="calc-grid">
            <label>Coupon $<input id="calc-coupon" type="number" min="0" step="0.01" value="0"></label>
            <label>Cashback %<input id="calc-cashback" type="number" min="0" max="100" step="0.1" value="0"></label>
            <label>Tax %<input id="calc-tax" type="number" min="0" max="30" step="0.1" value="0"></label>
            <label>Ship $<input id="calc-ship" type="number" min="0" step="0.01" value="0"></label>
          </div>
          <div class="calc-out" id="calc-out"></div>
        </div>
        <div class="insp-card">
          <h3>Why it scores ${dealScore(d)}/100</h3>
          ${scoreWhy(d)}
        </div>
      </div>
      <div class="insp-duo">
        <div class="insp-card">
          <h3>Cross-store prices</h3>
          ${crossStoreTable(d)}
        </div>
        <div class="insp-card">
          <h3>Your shortlist — ${saved.length} saved · Math audit — ${mathPass}/${deals.length} PASS ✓</h3>
          <p class="panel-sub" style="margin-bottom:10px">${saved.length ? `${saved.length} deal${saved.length > 1 ? 's' : ''} saved on this device, ready to export.` : 'Nothing saved yet — tap ☆ Save on any deal card and it lands here.'} Full table in the <a href="#/audit">Audit Log</a>.</p>
          <div class="toolbar" style="margin-bottom:0">
            <button class="btn" type="button" id="insp-export-csv" ${saved.length ? '' : 'disabled'}>Export shortlist CSV</button>
            <button class="btn btn-ghost" type="button" id="insp-export-json" ${saved.length ? '' : 'disabled'}>Export shortlist JSON</button>
          </div>
        </div>
      </div>
    </div>
  </div>`;

  const calc = () => {
    const coupon = Math.max(0, Number(container.querySelector('#calc-coupon').value) || 0);
    const cashback = Math.min(100, Math.max(0, Number(container.querySelector('#calc-cashback').value) || 0));
    const tax = Math.max(0, Number(container.querySelector('#calc-tax').value) || 0);
    const ship = Math.max(0, Number(container.querySelector('#calc-ship').value) || 0);
    const afterCoupon = Math.max(0, d.sale - coupon);
    const cb = afterCoupon * (cashback / 100);
    const afterCb = afterCoupon - cb;
    const tx = afterCb * (tax / 100);
    const net = afterCb + tx + ship;
    const vsUsual = d.usual - net;
    container.querySelector('#calc-out').innerHTML =
      `<div>Sale ${usd(d.sale)} − ${usd(coupon)} coupon − ${usd(cb)} cashback + ${usd(tx)} tax + ${usd(ship)} ship</div>
      <div>Out the door: <span class="net">${usd(net)}</span> · keep ${usd(Math.max(vsUsual, 0))} (${Math.max(0, Math.round((1 - net / d.usual) * 100))}%) vs ${usd(d.usual)} "was".</div>`;
  };
  for (const sel of ['#calc-coupon', '#calc-cashback', '#calc-tax', '#calc-ship']) {
    container.querySelector(sel).addEventListener('input', calc);
  }
  calc();
  const csvBtn = container.querySelector('#insp-export-csv');
  if (csvBtn) csvBtn.addEventListener('click', () => exportCsv(saved, 'pricecheck-ledger-shortlist.csv'));
  const jsonBtn = container.querySelector('#insp-export-json');
  if (jsonBtn) jsonBtn.addEventListener('click', () => exportJson(saved, 'pricecheck-ledger-shortlist.json'));
}
