# PriceCheck Ledger — Black Friday Deal Finder

[![make.fun](https://img.shields.io/badge/make.fun-bounty-black)](https://make.fun/bounty/black-friday-deal-finder-01)
[![make.fun entry](https://img.shields.io/badge/entry-black--friday--deal--finder--01-blue)](https://make.fun/bounty/black-friday-deal-finder-01)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

A Black Friday & Cyber Monday deal finder for
[make.fun's `black-friday-deal-finder-01` bounty](https://make.fun/bounty/black-friday-deal-finder-01)
— every deal on it was found and price-checked by hand or fetched live from a
public API / store feed on **Nov 28, 2026**.

## What it is

- **Real, checked deals only.** 1,905 deals across 50 stores and 11 categories:
  203 curated flagship deals (hardware, tech, TVs, gaming, home) checked by hand,
  plus 1,702 more fetched live on Nov 28 — 1,078 PC game deals from the CheapShark
  public API (with each title's real cheapest-ever price and date) and 624 deals
  from public Shopify `/products.json` feeds (Wyze, JLab, Satechi, Brooklinen,
  Ugmonk, Keychron, Peak Design, Native Union, Orbitkey, Woolnut, Tomtoc, Stanley).
  Each card shows the product, its store, a link to the product at that store (or,
  where Amazon blocked direct reads, the named deal source that showed the price),
  the sale price, the usual price, the exact discount, the time the price was
  checked, and the source that showed the price. No invented prices, ever.
- **An honest verdict on every deal** — New Low (83), Strong Price (1,245), Routine Sale
  (563), or Inflated List (14) — with one line of evidence (price history, a 90-day
  average, or a cross-store comparison). Routine and inflated sales are listed on
  purpose: a finder that only ever says “great deal” is not checking anything.
  Store-wide catalog markdowns are tagged honestly (“Store-wide sale: N% of
  <Store>'s catalog is marked down — this is the event price, not a rare cut”).
- **Deal Score 0–100 on every card**, from verdict + depth of cut + dollars saved.
  Traps are capped low on purpose: an Inflated List can never score above 35, a
  Routine Sale never above 55, however big its crossed-out “was” looks. Feed deals
  (CheapShark / Shopify) are capped at 79 — they lack verified 90-day street
  evidence, so they sit below the curated flagships and the top of the grid stays
  curated.
- **Forensic price-desk broadsheet identity**: a dark ink masthead (`#141311`)
  with a serif `PriceCheck Ledger` wordmark and a monospace `BLACK FRIDAY
  PRICE-TRUTH DESK` kicker, followed by a double-ruled broadsheet telemetry
  strip on warm newsprint paper (`#F5F1E8`) reading the real totals — deals,
  stores, true lows, multi-store matchups, flagged routine/inflated deals —
  with the math-audit result in its own separated pill (`1905/1905 MATH PASS
  ✓`), so no reader can mistake a deal count for a test result. On phones
  the strip condenses to one line (`1,905 deals · 50 stores · 100% math audit
  pass`) and the search input takes its own full-width row under the masthead,
  so its placeholder never clips. Cards sit on a `#F3EFE6` newsprint canvas as
  `#FFFDF8` ivory sheets with `1px #DED7C8` borders, 10px corners and a soft
  shadow; verdict badges are editorial stamps (1px border + tinted fill +
  tracked caps). Prices, percentages, savings, check times and audit formulas
  are tabular monospace, with a warm highlighter wash on the winning sale
  price; the struck-through “was” price carries matching `.00` decimals
  whenever the sale price has cents, so `$398.00` can never be misread next
  to `$169.99`. `View at Store →` is a filled dark-ink primary button, with
  `Save` and `Inspect` as bordered secondaries beside it. The grid renders the first
  240 rows with a “Show all N deals” button, so the full 1,905-deal catalog
  never stalls the page.
- **Search and facet filters that work**: live search, verdict checkboxes (New Low /
  Strong Price / Routine Sale / Inflated List) plus Real Bargains Only and Only Traps
  toggles, category and store facets with counts that update live as you search and
  filter (zeros muted), minimum discount (10%+/25%+/40%+/50%+),
  price brackets, removable filter chips, and five sort orders. Grid and List views.
- **Cross-store price check**: 714 matchups. A compact 3-row **Cross-Store Price Showdown** card sits
  right above the grid on the default unfiltered view — warm-bordered with a left ink accent, titled
  `CROSS-STORE PRICE SHOWDOWN — CHEAPEST CHECKED STORE`, ranked by gap among curated flagship matchups, so it leads
  with recognizable bargains (Yale Assure Lock 2 Save $55, Garmin Dash Cam Mini 3
  Save $50.02) and a best 3-store product by gap (ASUS ROG Xbox Ally:
  Amazon $489.99 vs Walmart $499 and Best Buy $499.99, Save $9.01) — cheapest
  store, other checked stores (up to three rival prices, all verified `xs`
  entries), gap saved, verdict, and a link `Compare all 714 multi-store
  products →` plus a `714 multi-store products` count pill beside the header. It hides automatically whenever any search or
  filter is active, so filtered views surface the matching deals at the top with
  no unrelated products above them. Every card with two or more tracked stores carries
  an inline multi-store pill row listing each store's price right on the card
  (e.g. `★ Best Buy $169.99 · Amazon $199.99 (+$30)`); the Store vs Store view
  (`#/compare`) puts any two stores head to head with a winner per product. Every card also carries its street-price
  honesty line: a mini 90-day sparkline with the 90-day median and low from its real
  dated history points (248 deals carry 2+ points, including all of the top 10 by Deal Score), or the
  real verification fact — “Cross-checked at N stores” or “Verified live · <Source>” —
  where no 90-day history was found; the honest “No 90d history tracked” note lives
  inside the Deal Price-Truth Inspector. On Inflated List and Routine Sale cards whose
  listed discount overstates the real cut, a one-line honesty callout shows the true
  cut against the 90-day median (e.g. `True cut vs 90d median $147.99: −22% (not 28% off)`),
  computed from the deal's own history points — never shown where no median exists. Promo
  codes, conditions and expiry notes appear as badges on cards (and in the
  Inspector) only where the dataset records them — 11 cards in total: 3 promo
  codes (`BFRIDAY`, `Code MONDAY`, `Code TINECO2026`), 3 conditions
  (color-specific price ×2, membership required), and 5 expiry notes (`Ends Nov 28`
  ×3, `Ends Nov 30` ×2, each verbatim from the deal's own evidence text). Nothing
  is invented: a deal with no recorded condition shows no tag at all. Every other
  card — 1,894 of 1,905 — answers `· No code needed` as plain inline text at the
  end of its `Checked … · Source` footer line, shown only where the deal has no promo/condition/expiry tag and its evidence
  text mentions no code, coupon, clip, rebate or promo mechanism anywhere; the
  three evidence texts that mention `CouponGreat` are only naming that source.
- **Shopper-first card hierarchy (V8).** Every card keeps all its verified data
  but reads in six clean tiers: verdict stamp with any genuine condition pill
  inline beside it (`Ends Nov 28`, `Color-specific price`, verified promo code)
  and `Score · Store` on the right; title + one-line spec; hero price row
  (highlighted sale price, crisp `$398.00` strikethrough, `−57%` pill,
  `Save $228.01`); a one-line evidence quote beside the 90-day sparkline with
  the `90d median · 90d low` line; the inline cross-store pill row; and a
  footer with `Checked … · Source · No code needed` above `View at Store →` / `Save` /
  `Inspect`. A subtle hairline divider (`1px solid #efeae0`, `8px` padding
  above it) separates the `Checked … · Source · No code needed` metadata
  from the action bar, so the buttons read as their own calm row. Inflated List cards carry an unmistakable `SKIP — PADDED ANCHOR`
  tag next to the verdict, and any filtered view that caught traps shows a
  one-line audit bar above the list (e.g. `2 Inflated List traps caught in
  this view · Site-wide audit: 83 True Lows · 1,245 Strong · 563 Routine · 14 Inflated Anchors (577 flagged)`),
  every count computed live from the data. The telemetry strip's headline numbers are bold high-contrast
  `#141311` at 14px, and the spotlight link reads `Compare all 714 multi-store
  products →`. Card metadata (Checked line, 90d median/low, cross-store pill, true-cut line) is set at
  11.5px or larger for effortless legibility.
- **Price Traps view** (`#/traps`): all Routine Sale and Inflated List deals, worst
  fake discounts first.
- **Deal Price-Truth Inspector** (`#/deal/<id>`): 90-day history chart drawn only from
  real dated points, with a dashed crimson line at the store's `"was"` price and a
  shaded band across the real street range (min/max of the dated points), so the
  fake anchor sits visibly above the street cluster; honest-price vs store-“was” bars, the explicit arithmetic proof
  line — e.g. `($398.00 − $169.99) ÷ $398.00 = 57% off · Save $228.01` — computed
  from the deal's own numbers, a “Skip here” callout when another store is cheaper,
  an out-the-door net price calculator (coupon $ / cashback % / tax % / shipping $),
  the Why-It-Scores breakdown, and the cross-store table — plus shortlist export
  and the math audit summary.
- **Audit Log** (`#/audit`): every deal re-checked — discount and dollars saved
  recomputed from its two prices with a PASS mark (1,905/1,905 PASS), plus store
  breakdown and CSV/JSON export of all deals.
- **Shortlist**: save deals on your device and export them as CSV or JSON.
- **Fast and tiny**: zero frameworks, no build step, no external loads of any kind.
  First load is `index.html` + one stylesheet + two small modules and the curated
  data file; the 1,702 expanded deals load after first paint via `import()` and
  never count toward first-load size. Compare, inspector and audit views load
  later via `import()`.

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
  index.html        page shell: sticky header, ledger strip, facet rail, grid
  styles.css        warm-paper design, verdict badges, dense cards, phone layout
  main.js           state, filters, chips, sorting, shortlist, CSV/JSON, routing, cross-store table
  views.js          cards, rows, verdicts, deal score, sparklines, cross-store chips, history lines, condition badges
  compare.js        lazy: Store vs Store head-to-head (#/compare)
  detail.js         lazy: Deal Price-Truth Inspector (#/deal/<id>)
  audit.js          lazy: audit log + shortlist (#/audit, #/shortlist)
  data/deals.js     the 203 verified curated deals (checked Nov 28, 2026)
  data/more.js      the 1,702 expanded deals: 1,078 CheapShark API + 624 Shopify feeds (Nov 28, 2026)
main.ts             hands the site in: copies app/ + screenshots/, writes dossier.json
vendor/makefun-frontend.ts   the kit's copy, unchanged
screenshots/       real browser renders of the site
```

## License

MIT — see [LICENSE](LICENSE).
