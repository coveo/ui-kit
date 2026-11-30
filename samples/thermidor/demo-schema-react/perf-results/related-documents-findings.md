<!-- cspell:ignore pnpmfile -->

# Related documents at 100 per product: prototype findings

This prototype tests a proposal to give each related document a `metadata` map of customer-chosen
field values, so front ends can group long document lists. It measures what 10, 50 and 100 related
documents per product cost the `ProductResearchCard` and the
`ComparisonTable` on the wire and in the browser. It compares today's plain list with a list grouped by
`metadata.document_type`.

## In short

- **Performance is not what limits 100 documents.** A research card with 100 documents renders in
  2.7 ms of React time and paints in 11 ms. With the CPU slowed 4×, as a rough stand-in for a
  mid-range phone, that becomes 6.8 ms and 41 ms, with no long task. Long tasks appeared only in
  comparisons of 200 or more documents with the CPU slowed 4×: one or two per turn, 50–66 ms each.
  The worst case, 4 products × 100 documents, paints in 94 ms.
- **The payload is small.** 100 documents add 27 kB to the turn uncompressed, or 2.8 kB gzipped. The
  three `metadata` keys are 37% of that. The worst case, 4 products × 100 documents, is 106 kB
  uncompressed.
- **The user experience is the real cost.** At 1280×900, a plain list of 100 documents is 6,331 px
  tall, about 7 screens under the card. In the comparison table, the "Additional information" row
  for 4 × 100 documents is 6,454 px tall.
- **Grouping fixes both.** Grouped by `document_type` with every group collapsed, the 100 documents
  take 544 px: 11 group headers with counts. Render cost stays the same from 50 to 400 documents,
  because closed groups render no rows. Opening every group at once costs about the same as the plain
  list.

## What was built

The ui-kit part is on this branch. The schema part is a matching prototype branch of
thermidor-schema.

| Repository                  | Change                                                                                                                                                                                                                                                                                                                                                                                                         |
| --------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| thermidor-schema            | `ProductResearchRelatedDocument` gets the proposed required `metadata` map: keys match `^[a-z][a-z0-9_]*$`; values are a string, number or boolean, or an array of those. The TypeScript, Java and Python projections are regenerated, and fixtures and parity tests are updated. `mise run check` passes. The Zod projection doesn't generate `propertyNames`, so only the JSON Schema enforces the key pattern. |
| ui-kit, `platform-mock-api` | New prompts `perf research <n>` and `perf compare <products>x<n>` return deterministic synthetic documents with `document_type` (10 weighted types, 8% untyped), `equipment_model` (an array) and `language`. The existing mock documents also get `metadata`.                                                                                                                                                 |
| ui-kit, demo                | A `GroupedRelatedDocumentList` with collapsible `<details>` groups in first-appearance order, "Other" last, rendering no rows while closed. URL switches `?relatedDocs=list\|grouped`, `?maxLinks=<n>\|all`, and `?profile`. A `<Profiler>` around the related-documents subtree, and a `perf` Vite mode that uses React's profiling build.                                                                    |
| ui-kit, demo                | `pnpm perf:related-documents` (Playwright, `playwright.perf.config.ts`) builds the demo in `perf` mode, starts the mock, runs every scenario, and writes `related-documents.{json,md}`.                                                                                                                                                                                                                        |

## Method

- **Data.** Synthetic, from the mock: one product with 10, 50 or 100 documents, or 2, 3 or 4 compared
  products with 10, 50 or 100 documents each.
- **Payload.** The mock's own events for a scenario, encoded as it streams them. The figure is the
  `updateDataModel` event that carries the documents, uncompressed and gzipped, plus the share taken
  by the `metadata` objects.
- **Render.**
  - Production build, desktop Chrome, a 1440×900 viewport, a fresh page per run.
  - Each scenario runs at normal CPU speed and with the CPU slowed 4× through the DevTools protocol.
  - The figures are medians of 5 runs.
  - "React render" is the Profiler's `actualDuration` for the related-documents subtree.
  - "Render to paint" runs from the start of that render to the next painted frame.
  - Long tasks and layout shifts are counted from the moment the prompt is sent.
  - For the grouped layout, the script also opens every group at once and measures that.
- **Height.** The rendered height of the documents section at 1280×900, measured separately.

All the figures are in [related-documents.md](related-documents.md), and the raw data is in
[related-documents.json](related-documents.json).

## Results

### Payload

| Scenario            | Documents | State event | Gzipped | of which `metadata` |
| ------------------- | --------- | ----------- | ------- | ------------------- |
| Research card       | 10        | 3.4 kB      | 1.0 kB  | 1.0 kB              |
| Research card       | 50        | 13.9 kB     | 1.9 kB  | 4.9 kB              |
| Research card       | 100       | 27.1 kB     | 2.8 kB  | 9.9 kB              |
| Comparison, 2 × 100 | 200       | 53.5 kB     | 4.8 kB  | 20.0 kB             |
| Comparison, 4 × 100 | 400       | 106.2 kB    | 8.6 kB  | 39.8 kB             |

That is about 270 bytes per document, about 100 of them for the three metadata keys. The cost grows
linearly with the number of documents.

### Render, plain list

| Scenario            | React render, 1× / 4× CPU | Render to paint, 1× / 4× CPU | DOM elements added | Long tasks at 4× |
| ------------------- | ------------------------- | ---------------------------- | ------------------ | ---------------- |
| Research card, 10   | 0.6 / 1.9 ms              | 6 / 19 ms                    | 112                | none             |
| Research card, 50   | 1.5 / 4.3 ms              | 8 / 32 ms                    | 472                | none             |
| Research card, 100  | 2.7 / 6.8 ms              | 11 / 41 ms                   | 922                | none             |
| Comparison, 4 × 10  | 1.8 / 4.7 ms              | 13 / 39 ms                   | 425                | none             |
| Comparison, 2 × 100 | 4.2 / 10.3 ms             | 21 / 63 ms                   | 1,843              | 1, 50 ms         |
| Comparison, 4 × 50  | 4.1 / 11.1 ms             | 22 / 66 ms                   | 1,865              | 1, 51 ms         |
| Comparison, 3 × 100 | 5.9 / 15.2 ms             | 26 / 80 ms                   | 2,754              | 2, longest 61 ms |
| Comparison, 4 × 100 | 6.9 / 18.3 ms             | 30 / 94 ms                   | 3,665              | 2, longest 66 ms |

Each document adds about 9 DOM elements. No scenario caused a layout shift: the documents arrive in
the same update as the rest of the block.

### Render, grouped (all groups collapsed)

| Scenario            | React render, 1× / 4× CPU | Render to paint, 1× / 4× CPU | DOM elements added | Opening every group, 4× CPU (React / paint) |
| ------------------- | ------------------------- | ---------------------------- | ------------------ | ------------------------------------------- |
| Research card, 100  | 0.4 / 1.2 ms              | 5 / 21 ms                    | 66                 | 7.9 / 35 ms                                 |
| Comparison, 4 × 100 | 0.9 / 2.7 ms              | 10 / 36 ms                   | 241                | 19.9 / 94 ms                                |

### Height of the documents section at 1280×900

| Scenario            | Plain list | Grouped, collapsed | Grouped, every group open |
| ------------------- | ---------- | ------------------ | ------------------------- |
| Research card, 10   | 661 px     | 356 px             | 1,014 px                  |
| Research card, 50   | 3,181 px   | 544 px             | 3,738 px                  |
| Research card, 100  | 6,331 px   | 544 px             | 6,888 px                  |
| Comparison, 4 × 10  | 683 px     | 253 px             | 973 px                    |
| Comparison, 4 × 50  | 3,196 px   | 382 px             | 3,830 px                  |
| Comparison, 4 × 100 | 6,454 px   | 382 px             | 7,252 px                  |

Screenshots: [research card, plain list](research-100-list.png),
[research card, grouped, first group open](research-100-grouped.png),
[comparison, plain list](compare-4x100-list.png), [comparison, grouped](compare-4x100-grouped.png).

## User-experience observations

- **A 100-row list is unusable.** In the comparison table it's worse: each column is a narrow
  4–7 screen list, and the columns can't be compared side by side.
- **Grouping makes the list navigable.** The shopper sees 11 types with counts in one screen and
  opens only what they need.
- **Group order needs a UX decision.** Groups follow the agent's ranking, so the first group is the
  type of the top-ranked document. For the first synthetic product that is "Wiring diagram", which
  is unlikely to be what most shoppers want first. Alternatives are ordering by count, by a
  per-customer type priority, or opening the group of the top-ranked document by default.
- **Single-document groups and "Other" add noise.** In the synthetic data, about 8% of documents had
  no type.
- **The comparison table may need a different pattern.** At 100 documents, per-column groups and a
  link to the full list are both candidates. That is for the UX review.
- **Opening every group gives back the long list.** A "show all" control should be a deliberate
  action.

## Caveats

- **The data is synthetic.** Titles, URIs and metadata values are short and repetitive, so the gzip
  ratio (about 10×) is better than real content would get. Real metadata values can be much longer,
  and the proposal caps neither their number nor their length. Payload per document should be
  checked on a real catalog.
- **Compression in transit is unverified.** If the event stream is not compressed on its way to the
  browser, the uncompressed figures apply.
- **The measurements are front-end only.** They cover the related-documents subtree and the main
  thread during the turn. Retrieval, the agent, the server's schema validation and LLM tokens are not
  measured.
- **Slowing the CPU 4× on a fast desktop roughly approximates a mid-range phone.** It is not a
  real-device measurement, and the 1440×900 viewport is not a mobile layout.
- **The figures are approximate.** React's profiling build adds a little overhead. The payload
  figures leave out the session keys and surface-id suffixes that the mock adds, a few dozen bytes
  per turn.

## Reproduce

Install ui-kit with `@coveo/thermidor-schema` resolved to a local build of the prototype schema branch,
for example through a pnpmfile that rewrites the dependency to a `link:`. Export `npm_config_pnpmfile`,
`npm_config_lockfile=false` and `npm_config_verify_deps_before_run=false` for every pnpm command.
Without the last one, pnpm silently reinstalls before a script runs and puts the published schema back.
Then, in
`samples/thermidor/demo-schema-react`:

```sh
pnpm turbo run build --filter=@coveo/platform-mock-api --filter=@coveo/thermidor
PERF_REPETITIONS=5 pnpm perf:related-documents
```

It uses the installed Google Chrome (`channel: 'chrome'`), so it needs no Playwright browser download.
To browse the scenarios by hand, run `pnpm dev:mock` and open
`/?relatedDocs=grouped&maxLinks=all`, then ask `perf research 100` or `perf compare 4x100`.
