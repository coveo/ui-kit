---
status: Proposed
date: 2026-11-30
related:
  - https://coveord.atlassian.net/browse/KIT-6762
  - https://github.com/coveo/ui-kit/pull/9093
  - https://rspack.rs/config/optimization#optimizationruntimechunk
  - ./0001-group-shared-modules-in-one-cdn-chunk.md
---

# Share one runtime across the CDN entries

## Context and Problem Statement

`rsbuild.cdn.mjs` builds Atomic's three CDN entries in one compilation:

- `atomic.esm.js`, the script tag, which calls the loader when it loads.
- `index.js`, the loader, for pages that call `defineCustomElements()` themselves.
- `index.esm.js`, the helpers that custom components import.

Rspack's default for `optimization.runtimeChunk` is `false`, which puts a separate runtime, with its own module registry, inside each entry. The browser downloads and evaluates each file once, but each runtime that loads a chunk runs the chunk's modules again in its own registry.

So a page that loads `atomic.esm.js` and also calls `defineCustomElements()` from `index.js` runs two autoloaders, and each one runs every component module. The second `customElements.define` call throws "[Atomic] Failed to register", Lit loads twice, and when files arrive unevenly some tags are never defined. On the local harness described below, a typical search page built that way rarely finished loading.

The decision is how to make each module run once per page when a page loads several entries from the same build.

## Decision Drivers

- Each module runs once per page, whichever entries the page loads.
- Time until a page's components are defined and its content is rendered, on a mid-range phone first.
- Files and bytes each entry loads before it runs.
- The public exports of the three entries don't change.
- In v4, `index.esm.js` is meant to export the loader too, so pages will mix entries more, not less.

## Considered Options

### Option A: A runtime per entry, and one autoloader per page

- **Summary:** keep the build. The first `registerAutoloader` call stores itself on `window` under `Symbol.for('@coveo/atomic/autoloader')`, and later calls hand it their roots instead of importing components. #9093 first proposed this.
- **Pros:** no build change. Also covers a page that mixes entries from two builds.
- **Cons:** fixes the autoloader only. Every other module both runtimes load still runs twice, and a page with both loaders downloads the loader twice.

### Option B: One runtime for all entries

- **Summary:** `optimization.runtimeChunk: 'single'`. Rspack writes one `runtime.js`, every entry imports it, and all entries share one module registry.
- **Pros:** each module runs once per page, by construction, with no change to the autoloader. Pages are as fast as today. The CDN's JavaScript gets 5.8 kB smaller in all, and a page with both loaders downloads the loader once.
- **Cons:** every entry needs `runtime.js` before it runs, so no entry can start in a single request. The helpers of `index.esm.js` now share modules with the components, so `index.esm.js` imports ADR 0001's `atomic-shared` chunk at startup.

### Option C: One runtime, and `atomic-shared` for chunks loaded on demand only

- **Summary:** Option B, plus `chunks: 'async'` on the `shared` cache group of [ADR 0001](./0001-group-shared-modules-in-one-cdn-chunk.md), so entries keep their own copies of the modules they share with components.
- **Pros:** as B, and `index.esm.js` loads 8.9 kB before it runs instead of 55.4 kB.
- **Cons:** a page with a custom component shows its first result 43 ms later on mobile than with B [39, 46]. With B, `index.esm.js` starts the download of the chunk that every component needs; with C, that download starts later.

### Option D: A runtime per entry, and loader entries in a single file

- **Summary:** keep the loader entries out of chunk splitting so each starts after one request, and rely on Option A for pages with both loaders. #9099 proposed this.
- **Pros:** the loader starts one request sooner than with B: 90 to 180 ms on the mobile profile, 40 to 55 ms on the fast one.
- **Cons:** all of Option A's cons, and a page with both loaders downloads 19.8 kB of loader instead of 10.2 kB. On live docs.coveo.com pages, the one-request gain was within noise.

## Decision Outcome

Option B.

### Rationale

It removes the cause instead of one symptom, and no measured page gets slower. Options A and D leave every module but the autoloader running twice, and D's one-request gain didn't show on live pages. C keeps `index.esm.js` small, but that costs pages with custom components time, because they need `atomic-shared` anyway.

## Consequences

- **Positive:** a page runs each module once, whichever entries it loads from one build. A page with the script tag and a loader call downloads 10.2 kB of loader code instead of 15.2 kB.
- **Negative:** no entry can start in a single request, which rules out Option D's gain. `index.esm.js` loads 55.4 kB before it runs instead of 2.4 kB: `runtime.js` (4.6 kB) and `atomic-shared` (49.2 kB). It already waits for Headless (187 kB), and its helpers only run on pages with Atomic components, which need `atomic-shared` anyway: the first result on such a page didn't move.
- **Neutral:** the entries stop exporting rspack's `__webpack_require__` and export `__rspack_esm_ids` and `__webpack_modules__` instead. These names are internal, and the exports test ignores them. A page that mixes entries from two builds, such as `/atomic/v3/` and a pinned `/atomic/v3.66.0/` after the next release, still runs two runtimes, and so does an app that bundles Atomic from npm and also loads the script tag.

## Implementation and Follow-up

- `rsbuild.cdn.mjs` sets `optimization.runtimeChunk: 'single'`.
- `utils/cdn/tests/two-loaders.spec.ts` loads a page with the script tag and a loader call, in both orders, and fails if a tag is defined twice. It fails without this change.
- `utils/cdn/tests/shared-runtime.spec.ts` fails if an entry stops importing the shared `runtime.js`.
- Measured on the local harness of ADR 0001: HTTP/2, pointer files like production's, Lighthouse's mobile profile and a fast one, 7 to 9 rounds paired by round. Each cell is the median change with its 90% bootstrap interval, in ms, until every tag is defined and results show (first result for the page with a custom component):

  | Page                                   | Mobile                               | Fast          |
  | -------------------------------------- | ------------------------------------ | ------------- |
  | Search box alone                       | +14 [−25, +30]                       | −3 [−15, +15] |
  | Typical search page                    | +0 [−3, +18]                         | −4 [−6, +4]   |
  | Commerce page                          | −21 [−303, −8]                       | −1 [−38, +24] |
  | Loader called from `index.js`          | +0 [−2, +36]                         | +5 [−3, +9]   |
  | Script tag and a custom component      | +1 [+1, +13]                         | −5 [−12, −1]  |
  | Script tag and a loader call, finished | 8 of 28 loads before, 14 of 14 after |               |

- Review C again if `index.esm.js` stops waiting for Headless: `atomic-shared` would then be what custom components wait for. Done in [ADR 0004](./0004-export-the-cdn-loader-from-index-esm-js.md), which stops `index.esm.js` from waiting for Headless: keeping `atomic-shared` out of the entries defined custom components about 500 ms sooner but delayed their bindings and the first result by 30 to 40 ms on mobile, so `index.esm.js` still imports it.
- Revisit D if an entry must start in a single request again. Untested idea: ui-kit-cd's pointer files could import `runtime.js` next to the entry, so the browser fetches both at once.
