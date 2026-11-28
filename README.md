# PriceCheck Ledger — Black Friday Deal Finder

[![make.fun](https://img.shields.io/badge/make.fun-bounty-black)](https://make.fun/bounty/black-friday-deal-finder-01)
[![make.fun entry](https://img.shields.io/badge/entry-black--friday--deal--finder--01-blue)](https://make.fun/bounty/black-friday-deal-finder-01)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

A Black Friday & Cyber Monday deal finder for
[make.fun's `black-friday-deal-finder-01` bounty](https://make.fun/bounty/black-friday-deal-finder-01)
— every deal on it was found and price-checked by hand on **Nov 28, 2026**.

## What it is

- **Real, checked deals only.** 203 deals across 26 stores and 11 categories. Each card
  shows the product, its store, a link to the product at that store (or, where Amazon
  blocked direct reads, the named deal source that showed the price), the sale price,
  the usual price, the exact discount, the time the price was checked, and the source
  that showed the price. No invented prices, ever.
- **An honest verdict on every deal** — New Low (44), Strong Price (117), Routine Sale
  (28), or Inflated List (14) — with one line of evidence (price history, a 90-day
  average, or a cross-store comparison). Routine and inflated sales are listed on
  purpose: a finder that only ever says “great deal” is not checking anything.
- **Deal Score 0–100 on every card**, from verdict + depth of cut + dollars saved.
  Traps are capped low on purpose: an Inflated List can never score above 35, a
  Routine Sale never above 55, however big its crossed-out “was” looks.
- **Search and facet filters that work**: live search, verdict checkboxes (New Low /
  Strong Price / Routine Sale / Inflated List) plus Real Bargains Only and Only Traps
  toggles, category and store facets with counts that update live as you search and
  filter (zeros muted), minimum discount (10%+/25%+/40%+/50%+),
  price brackets, removable filter chips, and five sort orders. Grid and List views.
- **Cross-store price check**: 79 matchups. A compact 3-row Store vs Store table sits
  right above the grid — cheapest store, next store, gap saved, verdict, and a link to
  all 79 matchups — and every card's chip compares the same product across stores
  wherever we found it twice; the Store vs Store view (`#/compare`) puts any two
  stores head to head with a winner per product. Every card also carries its street-price
  honesty line: a mini 90-day sparkline with the 90-day median and low from its real
  dated history points (56 deals, including all of the top 10 by Deal Score), or the
  real verification fact — “Cross-checked at N stores” or “Verified live · <Source>” —
  where no 90-day history was found; the honest “No 90d history tracked” note lives
  inside the Deal Price-Truth Inspector. Promo
  codes and conditions (e.g. `Code: BFRIDAY`, color-specific, membership required)
  appear as badges only where a source states them.
- **Price Traps view** (`#/traps`): all Routine Sale and Inflated List deals, worst
  fake discounts first.
- **Deal Price-Truth Inspector** (`#/deal/<id>`): 90-day history chart drawn only from
  real dated points, honest-price vs store-“was” bars, an out-the-door net price
  calculator (coupon $ / cashback % / tax % / shipping $), the Why-It-Scores breakdown,
  and the cross-store table — plus shortlist export and the math audit summary.
- **Audit Log** (`#/audit`): every deal re-checked — discount and dollars saved
  recomputed from its two prices with a PASS mark, plus store breakdown and CSV/JSON
  export of all deals.
- **Shortlist**: save deals on your device and export them as CSV or JSON.
- **Fast and tiny**: zero frameworks, no build step, no external loads of any kind.
  First load is `index.html` + one stylesheet + two small modules and the data file;
  compare, inspector and audit views load later via `import()`.

## Run it

```sh
node serve.ts        # serves app/ on http://localhost:8080
```

Or open `app/index.html` through any static server. `main.ts` (Node 22) copies
`app/` and `screenshots/` to `/output` and writes `/output/dossier.json` with the
vendored make.fun library:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Layout

```
app/
  index.html        page shell: sticky header, KPI strip, facet rail, grid
  styles.css        warm-paper design, verdict badges, dense cards, phone layout
  main.js           state, filters, chips, sorting, shortlist, CSV/JSON, routing, cross-store table
  views.js          cards, rows, verdicts, deal score, sparklines, cross-store chips, history lines, condition badges
  compare.js        lazy: Store vs Store head-to-head (#/compare)
  detail.js         lazy: Deal Price-Truth Inspector (#/deal/<id>)
  audit.js          lazy: audit log + shortlist (#/audit, #/shortlist)
  data/deals.js     the verified deals (checked Nov 28, 2026)
main.ts             hands the site in: copies app/ + screenshots/, writes dossier.json
vendor/makefun-frontend.ts   the kit's copy, unchanged
screenshots/       real browser renders of the site
```

## License

MIT — see [LICENSE](LICENSE).
