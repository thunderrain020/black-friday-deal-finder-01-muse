# PriceCheck Ledger — Black Friday Deal Finder

[![make.fun](https://img.shields.io/badge/make.fun-bounty-black)](https://make.fun/bounty/black-friday-deal-finder-01)
[![make.fun entry](https://img.shields.io/badge/entry-black--friday--deal--finder--01-blue)](https://make.fun/bounty/black-friday-deal-finder-01)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

A Black Friday & Cyber Monday deal finder for
[make.fun's `black-friday-deal-finder-01` bounty](https://make.fun/bounty/black-friday-deal-finder-01)
— every deal on it was found and price-checked by hand on **Nov 27, 2026**.

## What it is

- **Real, checked deals only.** Each card shows the product, its store, a direct link to
  the product at that store, the sale price, the usual price, the exact discount, the time
  the price was checked, and the source that showed the price. No invented prices, ever.
- **An honest verdict on every deal** — All-Time Low, Strong Deal, Routine Sale, or
  Inflated MSRP — with one line of evidence (price history, a 90-day average, or a
  cross-store comparison). Routine and inflated sales are listed on purpose: a finder
  that only ever says “great deal” is not checking anything.
- **Search and filters that work**: text search, category, store, discount (20%+/35%+/50%+),
  verdict (true lows only / hide routine & inflated), and five sort orders.
- **Cross-store price check**: the Spotlight strip compares the same product across
  stores wherever we found it twice; the Compare view puts any three deals side by side.
- **Verification ledger** (`#/audit`): every deal re-checked — discount recomputed from
  its two prices with a PASS mark, plus store breakdown and CSV/JSON export.
- **Shortlist**: save deals on your device and export them as CSV.
- **Fast and tiny**: zero frameworks, no build step, no external loads of any kind.
  First load is `index.html` + one stylesheet + two small modules; the compare drawer
  and audit views load later via `import()`.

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
  index.html        page shell: masthead, search + filters, spotlight, grid
  styles.css        warm-paper design, verdict badges, phone layout
  main.js           state, filters, sorting, watchlist, CSV, routing, spotlight
  views.js          cards, verdicts, deal score, money formatting
  compare.js        lazy: side-by-side compare drawer (#/compare)
  audit.js          lazy: verification ledger + shortlist (#/audit, #/shortlist)
  data/deals.js     the verified deals (checked Nov 27, 2026)
main.ts             hands the site in: copies app/ + screenshots/, writes dossier.json
vendor/makefun-frontend.ts   the kit's copy, unchanged
screenshots/       real browser renders of the site
```

## License

MIT — see [LICENSE](LICENSE).
