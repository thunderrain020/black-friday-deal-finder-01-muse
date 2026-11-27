// Shared rendering helpers for PriceCheck Ledger: money, verdicts, deal scores and cards.
// Every value that reaches the page is escaped here.

export const escape = (s) =>
  String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

export const usd = (n) =>
  `$${Number(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).replace(/\.00$/, '')}`;

export const moneySaved = (d) => d.usualPrice - d.salePrice;

export const pctOff = (d) => Math.round((1 - d.salePrice / d.usualPrice) * 100);

export const VERDICT_CLASS = {
  'All-Time Low': 'low',
  'Strong Price': 'strong',
  'Routine Sale': 'routine',
  'Inflated / Skip': 'inflated',
};

export const VERDICT_LABEL = {
  'All-Time Low': 'All-Time Low',
  'Strong Price': 'Strong Deal',
  'Routine Sale': 'Routine Sale',
  'Inflated / Skip': 'Inflated MSRP',
};

export function verdictPill(verdict) {
  const cls = VERDICT_CLASS[verdict] ?? 'routine';
  return `<span class="verdict verdict-${cls}">${escape(VERDICT_LABEL[verdict] ?? verdict)}</span>`;
}

export function checkedLabel(iso) {
  const d = new Date(iso);
  return d.toLocaleString('en-US', {
    month: 'short', day: 'numeric', year: 'numeric',
    hour: 'numeric', minute: '2-digit', timeZone: 'UTC',
  }) + ' UTC';
}

// Deal score: percentage off first, then dollars saved, then the verdict's weight.
export function dealScore(d) {
  const bonus = { 'All-Time Low': 30, 'Strong Price': 15, 'Routine Sale': 0, 'Inflated / Skip': -20 }[d.verdict] ?? 0;
  return pctOff(d) * 1.5 + Math.min(moneySaved(d), 400) / 10 + bonus;
}

export function cardHtml(d, saved, compared) {
  const savedAmt = moneySaved(d);
  const promo = d.promo
    ? `<p class="promo">Promo: ${escape(d.promo)}</p>`
    : '';
  return `<article class="card" data-id="${escape(d.id)}">
  <div class="card-head">
    <span class="store-badge">${escape(d.store)}</span>
    <span class="category-tag">${escape(d.category)}</span>
  </div>
  <h3><a href="${escape(d.productUrl)}" rel="noopener">${escape(d.name)}</a></h3>
  <p class="spec">${escape(d.spec)}</p>
  <div class="price-row">
    <span class="sale">${usd(d.salePrice)}</span>
    <s class="usual">${usd(d.usualPrice)}</s>
  </div>
  <p class="save-line">${pctOff(d)}% off · Save ${usd(savedAmt)}</p>
  ${verdictPill(d.verdict)}
  <p class="evidence">${escape(d.evidence)}</p>
  <p class="checked">Checked ${checkedLabel(d.checkedAt)} · Source: <a href="${escape(d.sourceUrl)}" rel="noopener">${escape(d.sourceName)}</a></p>
  ${promo}
  <div class="card-actions">
    <a class="store-link" href="${escape(d.productUrl)}" rel="noopener">View at Store →</a>
    <button class="mini-btn save-btn" type="button" data-save="${escape(d.id)}" aria-pressed="${saved ? 'true' : 'false'}">${saved ? '★ Saved' : '☆ Save'}</button>
    <button class="mini-btn compare-btn" type="button" data-compare="${escape(d.id)}" aria-pressed="${compared ? 'true' : 'false'}">${compared ? '✓ Comparing' : '+ Compare'}</button>
  </div>
</article>`;
}
