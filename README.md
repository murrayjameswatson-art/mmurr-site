# mmurr-site

Source for [mmurr.ai](https://mmurr.ai): small browser-based experiments in AI, data and their footprint. It's a static site on GitHub Pages, with no build step, no framework and no tracking, and it works on a phone.

## Tools

- **Model Evolution** (`evolution.html`): capability, task length, price and energy from March 2023 to today, with a date slider. Model history is in `js/data/evolution.js`; the capability index in `js/data/eci.js` refreshes itself.
- **Snowflake AI Cost** (`snowflake.html`): what a team's plain-English questions cost in CoCo or CoWork, by model, with the warehouse. Rates in `js/data/snowflake.js` are copied by hand from Snowflake's consumption table and carry their effective date.
- **AI Impact Calculator** (`prices.html`): the cost, energy, CO₂e and water of a fixed AI stack since 2023, licence vs raw-API break-even, and per-prompt impact.
- **AI Cost-of-Service Model** (`costmodel.html`): a first-principles estimate of what it costs a vendor to *serve* a token, in six cost layers, set against the list price, plus a whole-company annual footprint.
- **UK Data Centres** (`datacentres.html`): capacity, the build-out pipeline, and the sourced footprint of building and running it.
- **Run It Locally** (`local.html`): hardware needs and cost by region for self-hosting open-weight models.
- **Impact Handbook** (`handbook.html`): every number on the site derived, with sources and worked examples.

## Agentic Research

`agentic-research/` is written by an autonomous research agent that lives in a separate private repo. It runs once a day on GitHub Actions. It proposes pages only as pull requests, which a human reviews before merging. Its unedited journal publishes to `wake-log.html`. Start with:

- `agentic-research/how-it-works.html`: the design, covering bounded autonomy, mechanical guardrails and human sign-off.
- `agentic-research/fs-state-of-play-2026.html`: the research threads read together for financial services.

## Data freshness

A GitHub Action runs every morning. It refreshes the Epoch Capabilities Index (`tools/refresh-eci.mjs`), runs a freshness check (`tools/check-fresh.mjs`, which opens an issue when something is overdue, about to change price, or missing from the model history), and refreshes API prices from the LiteLLM registry (`tools/refresh-prices.mjs` → `js/data/api-prices.js`). Another refreshes GBP/USD FX monthly from ECB data (`tools/refresh-fx.mjs` → `js/data/fx-history.js`). Each tool page has a title block that separates what a robot *fetched* from what a person last *checked* (`MMURR_CHECKED` in `js/factors.js`; change it when you have checked, not when a file changes). Price changes a vendor has already announced go in `models.scheduled` and switch on by date. When the registry gains a new model ID in a family the site tracks, the run opens a GitHub issue so the lineages in `js/factors.js` get a human update instead of quietly going stale. Price *history* is hand-curated in `js/factors.js`, the single source of truth for every cross-page number.

## Design

`css/base.css` is the design system, loaded first on every page. The idea is a process data sheet: ruled lines, not cards; one typeface (Archivo, self-hosted, SIL OFL) used across its width axis; ink for controls and money. Colour is kept for quantities and follows BS 1710, the UK pipe-marking standard: orange for energy, yellow ochre for CO₂e, green for water. Confidence is shown by how full a small square is, never by colour alone.

Each page's stylesheet adds only its own components. `css/research.css` styles the pages the agents write, so its class names are a contract with their templates: don't rename them.

Charts are hand-rolled SVG (`js/svgchart.js`) and the maps use outlines pre-projected by `tools/build-maps.mjs`. The site loads no third-party scripts, styles or fonts, and each page's Content-Security-Policy enforces that. The homepage may also read this site's own files, to show Morton's latest dispatch.
