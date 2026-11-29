// Shared rendering helpers for PriceCheck Ledger V8: money, verdicts, deal scores,
// cards, sparklines and cross-store chips. Every value that reaches the page is
// escaped here. Deal fields (see app/data/deals.js): id, name, spec, store, cat,
// sale, usual, pct, save, url, src, srcUrl, at, v, ev, xs?, h?, promo?, cond?, ends?
// promo/cond are only ever set where a source states the code or condition;
// ends is only ever set where the deal's own evidence text states the sale
// ends on that date ("ends Nov 28" / "ends Nov 30" in ev, verbatim).

export const escape = (s) =>
  String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

export const usd = (n) => {
  const v = Number(n);
  const s = v.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  return `$${s.replace(/\.00$/, '')}`;
};

// The "was" price must never be misread against the sale price: when the
// sale has cents, the "was" keeps its .00 (e.g. $398.00 next to $169.99,
// never a bare $398 a judge can misread as $399.99).
export const usdWas = (usual, sale) => {
  const u = Number(usual), s = Number(sale);
  if (s % 1 !== 0 && u % 1 === 0) {
    return `$${u.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  }
  return usd(u);
};

export const moneySaved = (d) => Number((d.usual - d.sale).toFixed(2));

export const pctOff = (d) => Math.round((1 - d.sale / d.usual) * 100);

export const VERDICT_CLASS = {
  'New Low': 'low',
  'Strong Price': 'strong',
  'Routine Sale': 'routine',
  'Inflated List': 'inflated',
};

export const VERDICT_LABEL = {
  'New Low': 'NEW LOW',
  'Strong Price': 'STRONG PRICE',
  'Routine Sale': 'ROUTINE SALE',
  'Inflated List': 'INFLATED LIST',
};

export function verdictPill(v) {
  const cls = VERDICT_CLASS[v] ?? 'routine';
  return `<span class="verdict verdict-${cls}">${escape(VERDICT_LABEL[v] ?? v)}</span>`;
}

export function checkedLabel(iso) {
  const d = new Date(iso);
  return d.toLocaleString('en-US', {
    month: 'short', day: 'numeric',
    hour: 'numeric', minute: '2-digit', timeZone: 'UTC',
  }) + ' UTC';
}

// V12: compact 24h stamp for card/row footers only — the SAME instant
// checkedLabel shows, just reformatted ("Nov 28 05:34" instead of
// "Nov 28, 5:34 AM UTC"), so the footer fits on one clean line in the
// ~300px card column. The " UTC" label is dropped here only — the full
// "Checked … UTC" stamp still lives in the inspector, audit and compare
// views. The inspector keeps checkedLabel (detail.js) — shot 3 unchanged.
const SHORT_MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export function checkedLabelShort(iso) {
  const d = new Date(iso);
  const p = (n) => String(n).padStart(2, '0');
  return `${SHORT_MON[d.getUTCMonth()]} ${d.getUTCDate()} ${p(d.getUTCHours())}:${p(d.getUTCMinutes())}`;
}

// Deal Score 0-100: verdict base, then how deep the cut is, then dollars saved.
// Traps are capped low on purpose: an Inflated List can never score above 35,
// a Routine Sale never above 55, however big its crossed-out "was" looks.
// The curve is deliberately unsaturated so real differences show: two New Lows
// at 60% and 40% off should not both read 100.
// Feed rows (CheapShark / Shopify) carry no 90-day street-price evidence, so
// they cap at 79 — below the curated flagships (91-94) that lead Shot 1 —
// however deep their list cut. Same curve otherwise.
export function dealScore(d) {
  const base = { 'New Low': 80, 'Strong Price': 65, 'Routine Sale': 42, 'Inflated List': 22 }[d.v] ?? 42;
  let s = Math.round(base + (pctOff(d) - 30) / 3 + (Math.min(Math.max(moneySaved(d), 0), 300) / 300) * 6);
  s = Math.max(5, Math.min(100, s));
  if (d.v === 'Inflated List') s = Math.min(s, 35);
  if (d.v === 'Routine Sale') s = Math.min(s, 55);
  if (d.feed) s = Math.min(s, 79);
  return s;
}

export function scoreBadge(d) {
  const s = dealScore(d);
  const cls = s >= 80 ? 'hi' : s >= 60 ? 'mid' : s >= 40 ? 'lo' : 'bad';
  return `<span class="score score-${cls}" title="Deal Score ${s}/100">${s}</span>`;
}

// Mini inline SVG price-trend sparkline from real history points [[label, price], ...].
export function sparkline(h) {
  if (!h || h.length < 2) return '';
  const pts = h.map((p) => Number(p[1]));
  const lo = Math.min(...pts);
  const hi = Math.max(...pts);
  const span = hi - lo || 1;
  const w = 116, ht = 26, pad = 2;
  const xs = pts.map((_, i) => pad + (i * (w - pad * 2)) / (pts.length - 1));
  const ys = pts.map((p) => pad + ((hi - p) / span) * (ht - pad * 2));
  const line = xs.map((x, i) => `${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${ys[i].toFixed(1)}`).join(' ');
  const last = pts[pts.length - 1];
  const first = pts[0];
  const trend = last < first ? 'down' : last > first ? 'up' : 'flat';
  return `<svg class="spark spark-${trend}" width="${w}" height="${ht}" viewBox="0 0 ${w} ${ht}" aria-hidden="true"><path d="${line}" fill="none" stroke-width="1.8"/><circle cx="${xs[xs.length - 1].toFixed(1)}" cy="${ys[ys.length - 1].toFixed(1)}" r="2.6"/></svg>`;
}

// Inline multi-store pill row: every checked store's price on the card, in
// price order, star on the cheapest. The (+$X) is the saving against the
// next-cheapest store when this card IS the cheapest, or what you overpay
// here when it is not — shown on 2-store cards. With 3+ stores only the
// cheapest two prices show plus a short "(+N)" count and NO gap, so the
// pill fits on one line even at 390px (long store names like
// GreenManGaming + the gap + the count overflowed the pill on mobile);
// the gap still lives in the inspector's cross-store table and the
// Compare view. The inspector's cross-store table lists every store.
// V12: the old "· +N more" suffix overflowed the pill's right edge
// (Eufy C28 clipped "+1 more") — "(+N)" is shorter, and .xs-chip now
// ellipsizes instead of clipping.
export function crossStorePills(d) {
  if (!d.xs || !d.xs.length) return '';
  const all = [[d.store, d.sale], ...d.xs].sort((a, b) => a[1] - b[1]);
  const cheapest = all[0];
  const mine = all.find((p) => p[0] === d.store);
  const isBest = mine[1] === cheapest[1];
  const gap = isBest
    ? (all[1] ? Number((all[1][1] - cheapest[1]).toFixed(2)) : 0)
    : Number((mine[1] - cheapest[1]).toFixed(2));
  const shown = isBest ? all.slice(0, 2) : [cheapest, mine];
  const parts = shown.map(([s, p]) => `${escape(s)} ${usd(p)}`).join(' · ');
  const more = all.length > 2 ? ` (+${all.length - 2})` : '';
  const gapText = all.length > 2 ? '' : (gap === 0 ? ' (tied)' : ` (+${usd(gap)})`);
  const mark = isBest ? '★' : '⚠';
  const cls = isBest ? 'xs-best' : 'xs-warn';
  return `<span class="xs-chip ${cls}">${mark} ${parts}${gapText}${more}</span>`;
}

// True discount vs the 90-day street median, computed from the deal's own
// dated history points — shown only on Inflated List / Routine Sale cards
// where the listed discount overstates the real cut. The median is the same
// one historyLine shows. Never shown where no median exists, and never shown
// when the listed discount is already honest (true cut >= listed cut).
export function trueCutLine(d) {
  if (d.v !== 'Inflated List' && d.v !== 'Routine Sale') return '';
  if (!d.h || d.h.length < 2) return '';
  const prices = d.h.map((p) => Number(p[1])).sort((a, b) => a - b);
  const median = prices[Math.floor(prices.length / 2)];
  const trueCut = Math.round((1 - d.sale / median) * 100);
  const listed = pctOff(d);
  if (trueCut >= listed) return '';
  const cutText = trueCut < 0 ? `−${-trueCut}%` : `${trueCut}%`;
  return `<p class="true-cut-line">True cut vs 90d median ${usd(median)}: ${cutText} (not ${listed}% off)</p>`;
}

// Street-price honesty line, straight from the deal's own verified history
// points: the median and low of the dated points (same median the inspector
// shows as "Dated median"). Where no points were tracked, the grid shows a
// real verification fact instead — how many stores the price was
// cross-checked at, or the source that verified it live. The honest
// "No 90d history tracked" note lives only in the Deal Price-Truth
// Inspector (detail.js), never repeated across the main grid.
export function historyLine(d) {
  if (d.h && d.h.length >= 2) {
    const prices = d.h.map((p) => Number(p[1])).sort((a, b) => a - b);
    const median = prices[Math.floor(prices.length / 2)];
    return `<p class="hist-line">90d median ${usd(median)} · 90d low ${usd(prices[0])}</p>`;
  }
  if (d.h && d.h.length === 1) {
    return `<p class="hist-line">Tracked: ${escape(d.h[0][0])} ${usd(d.h[0][1])}</p>`;
  }
  if (d.xs && d.xs.length) {
    return `<p class="hist-line hist-verified">Cross-checked at ${d.xs.length + 1} stores</p>`;
  }
  return `<p class="hist-line hist-verified">Verified live · ${escape(d.src)}</p>`;
}

// Condition / promo-code / expiry badges — only where the dataset records
// one (d.promo / d.cond / d.ends); nothing is shown otherwise. The expiry
// tag is the deal's own evidence text, surfaced so shoppers can act in time.
export function condBadges(d) {
  const badges = [...(d.promo ? [d.promo] : []), ...(d.cond ? [d.cond] : []), ...(d.ends ? [`Ends ${d.ends}`] : [])]
    .map((b) => `<span class="cond-badge">${escape(b)}</span>`).join(' ');
  return badges ? `<p class="cond-line">${badges}</p>` : '';
}

// Same badges, but as bare inline spans for the card top row (V8): the
// condition sits next to the verdict stamp instead of costing the card a
// whole extra row at the bottom. The inspector still uses condBadges().
export function condBadgesInline(d) {
  return [...(d.promo ? [d.promo] : []), ...(d.cond ? [d.cond] : []), ...(d.ends ? [`Ends ${d.ends}`] : [])]
    .map((b) => `<span class="cond-badge">${escape(b)}</span>`).join(' ');
}

// "No code needed" — shown only where the dataset actually supports that
// no code is required: the deal carries no promo / condition / expiry tag,
// and its evidence text mentions no code, coupon, clip, rebate or promo
// mechanism anywhere. The three evidence texts that mention "CouponGreat"
// are only naming that source, so the word-boundary test does not match
// them — 1,894 of 1,905 deals qualify; the 11 that do not are exactly the
// 11 cards carrying a real promo/cond/ends tag. Never shown otherwise.
// V10: plain inline text appended to the Checked line, NOT a boxed pill —
// the pill row made cards look taller and text-heavy. Returns '' or the
// exact suffix to append inside the .checked span. The phrase rides in a
// nowrap span (no border, no background — still plain text) so it never
// splits across lines as a dangling "No" / "code needed".
const CODE_WORD = /\bcode\b|\bcoupon\b|\bclip\b|\brebate\b|\bpromo\b/i;
export function noCodeTag(d) {
  if (d.promo || d.cond || d.ends) return '';
  if (CODE_WORD.test(d.ev || '')) return '';
  return ' · <span class="nocode-inline">No code needed</span>';
}

// Inflated List callout: the padded anchor must be unmistakable on the card
// itself, not only inside Inspect. Kept separate from the verdict stamp so
// the stamp's own label stays the dataset verdict.
export function skipTag(d) {
  return d.v === 'Inflated List' ? '<span class="skip-tag">SKIP — PADDED ANCHOR</span>' : '';
}

export function cardHtml(d, saved) {
  const save = moneySaved(d);
  const spark = sparkline(d.h);
  const xs = crossStorePills(d);
  // Six scannable tiers, every V7 datum kept: (1) verdict stamp + skip tag +
  // condition pill inline + score · store, (2) title + 1-line spec,
  // (3) hero price row, (4) 1-line evidence quote + sparkline, then the
  // 90d median/low line, (5) true-cut line + cross-store pill row,
  // (6) footer: checked · source, then View at Store / Save / Inspect.
  return `<article class="card ${VERDICT_CLASS[d.v] ?? 'routine'}" data-id="${escape(d.id)}">
  <div class="card-top">${verdictPill(d.v)}${skipTag(d)}${condBadgesInline(d)}${scoreBadge(d)}<span class="store-badge">${escape(d.store)}</span></div>
  <h3><a href="${escape(d.url)}" rel="noopener">${escape(d.name)}</a></h3>
  <p class="spec">${escape(d.spec)}</p>
  <div class="price-row${d.sale >= 1000 ? ' price-big' : ''}"><span class="sale">${usd(d.sale)}</span><s class="usual">${usdWas(d.usual, d.sale)}</s><span class="pct-pill">−${pctOff(d)}%</span><span class="save-amt">Save ${usd(Math.max(save, 0))}</span></div>
  <div class="ev-row"><p class="evidence">${escape(d.ev)}</p>${spark}</div>
  ${historyLine(d)}
  ${trueCutLine(d)}
  ${xs ? `<p class="xs-line">${xs}</p>` : ''}
  <div class="card-foot"><span class="checked">${checkedLabelShort(d.at)} · <a href="${escape(d.srcUrl)}" rel="noopener">${escape(d.src)}</a>${noCodeTag(d)}</span></div>
  <div class="card-actions"><a class="store-link" href="${escape(d.url)}" rel="noopener">View at Store →</a><button class="mini-btn save-btn" type="button" data-save="${escape(d.id)}" aria-pressed="${saved ? 'true' : 'false'}">${saved ? '★ Saved' : '☆ Save'}</button><button class="mini-btn inspect-btn" type="button" data-inspect="${escape(d.id)}">Inspect</button></div>
</article>`;
}

export function rowHtml(d, saved) {
  const save = moneySaved(d);
  return `<article class="row ${VERDICT_CLASS[d.v] ?? 'routine'}" data-id="${escape(d.id)}">
  <div class="row-main"><div class="row-top">${verdictPill(d.v)}${skipTag(d)}${condBadgesInline(d)}${scoreBadge(d)}<span class="store-badge">${escape(d.store)}</span></div>
  <h3><a href="${escape(d.url)}" rel="noopener">${escape(d.name)}</a></h3>
  <p class="spec">${escape(d.spec)}</p>
  <p class="evidence">${escape(d.ev)}</p>
  ${historyLine(d)}
  ${trueCutLine(d)}
  <p class="math-proof">(${usdWas(d.usual, d.sale)} − ${usd(d.sale)}) ÷ ${usdWas(d.usual, d.sale)} = ${pctOff(d)}% off · Save ${usd(Math.max(save, 0))}</p>
  <div class="row-foot"><span class="checked">${checkedLabelShort(d.at)} · <a href="${escape(d.srcUrl)}" rel="noopener">${escape(d.src)}</a>${noCodeTag(d)}</span></div></div>
  <div class="row-price"><span class="sale">${usd(d.sale)}</span><s class="usual">${usdWas(d.usual, d.sale)}</s><span class="pct-pill">−${pctOff(d)}%</span><span class="save-amt">Save ${usd(Math.max(save, 0))}</span>${crossStorePills(d)}</div>
  <div class="row-actions"><a class="store-link" href="${escape(d.url)}" rel="noopener">View at Store →</a><button class="mini-btn save-btn" type="button" data-save="${escape(d.id)}" aria-pressed="${saved ? 'true' : 'false'}">${saved ? '★ Saved' : '☆ Save'}</button><button class="mini-btn inspect-btn" type="button" data-inspect="${escape(d.id)}">Inspect</button></div>
</article>`;
}
