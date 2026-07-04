# ChronoÉlan — CITIZEN Storefront

A static, dependency-free shop site for a curated CITIZEN timepiece catalogue
(347 references, generated from `CITIZEN.xml`).

## Features

- **Editorial storefront** — hero, collection grid, heritage section, footer.
- **Live catalogue** — 347 CITIZEN references with reference codes, model names,
  derived collections, live stock and EUR pricing.
- **Search** by reference or model name.
- **Filter** by collection (Classic, Eco-Drive, Promaster, Super Titanium, …).
- **Sort** by featured, price, availability, or reference.
- **Cart** with quantity controls, stock limits, and a running total, persisted
  to `localStorage`. Checkout is a demonstration (no payment).
- **No build step, no framework** — plain HTML/CSS/JS. Open `index.html` or
  serve the folder.

## Run it

```bash
# from the repo root
python3 -m http.server 8000
# then open http://localhost:8000
```

Opening `index.html` directly from disk also works — product data is embedded
in `assets/products.js` rather than fetched.

## Structure

```
index.html          Markup
assets/styles.css   Styles
assets/app.js       Filtering, sorting, cart logic
assets/products.js  Embedded product data (window.PRODUCTS)
data/products.json  Same data as JSON
data/CITIZEN.xml    Original source catalogue
build.py            Regenerates products.json + products.js from the XML
```

## Regenerating the catalogue

Drop an updated `data/CITIZEN.xml` in place and run:

```bash
python3 build.py
```

## Notes on the data

The source XML provides `id`, `brand`, `reference`, `name`, `stock` and a
`discount` value; `publicPrice` and `netPrice` are empty for every row. The
`discount` figure (European decimal, e.g. `28,93`) is the only price available,
so it is used as the displayed EUR price. Collections are inferred from the
model name and reference prefix.
