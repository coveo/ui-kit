---
status: Proposed
date: 2026-11-30
related:
  - https://coveord.atlassian.net/browse/KIT-6715
  - https://coveord.atlassian.net/browse/KIT-6287
  - https://github.com/coveo/ui-kit/pull/9043
  - https://github.com/coveo/ui-kit/pull/9093
  - https://github.com/coveo/ui-kit/pull/7416
  - https://github.com/coveo/ui-kit/issues/9040
  - packages/atomic/docs/adr/0001-group-shared-modules-in-one-cdn-chunk.md
  - packages/atomic/docs/adr/0003-share-one-runtime-across-the-cdn-entries.md
---

# Export the CDN loader from `index.esm.js`

## Context and Problem Statement

Atomic's CDN build has three entry files, and each kind of page loads a different set:

| Entry file      | What it does                                          | Who loads it                                                          |
| --------------- | ----------------------------------------------------- | --------------------------------------------------------------------- |
| `atomic.esm.js` | Starts the loader itself.                             | Script-tag pages, which are the documented default, and hosted pages. |
| `index.js`      | The loader, `defineCustomElements()`.                 | Pages that start the loader from their own code.                      |
| `index.esm.js`  | The main entry: helpers such as `initializeBindings`. | Custom components, on pages that already load `atomic.esm.js`.        |

Projects that install Atomic from npm load none of these files.

KIT-6287 asks that v4 merge `index.js` into `index.esm.js`, "so `defineCustomElements` is exported from the main entrypoint". KIT-6715 prepares this in v3: export the loader from `index.esm.js`.

Since [ADR 0003](./0003-share-one-runtime-across-the-cdn-entries.md), the three entries share one runtime, so a module that several entries import runs once per page. Before that, each entry had its own runtime, and the earlier versions of this change had to choose between a second copy of the loader and an import of `index.js` by name.

`index.esm.js` also imported Headless (187 kB gzipped) for one helper, `bindLogDocumentOpenOnResult`. A browser runs a module only once every file it imports statically has arrived, so a script that took the loader from `index.esm.js` could call it only after Headless: about 500 ms later on mobile than through `index.js`.

The decision is how the CDN main entry exposes the loader so that it is a usable way to get it, and so that v4 can retire `index.js` as a public address.

## Decision Drivers

- A script gets the loader from `index.esm.js` as fast as it gets it from `index.js` in the same build. Otherwise the main entry is the slow way to get the loader, and `index.js` has to stay.
- No kind of page that exists today gets slower than it is today.
- A page never registers a component twice, and both files give the same loader. When `index.esm.js` bundled component code with a runtime of its own, in Atomic 3.54 and 3.55, pages that used it next to `atomic.esm.js` registered tags twice and stopped initializing (#7416).
- The npm entry points don't change in v3.

## Considered Options

Every option builds on ADR 0003's shared runtime. In options A to D, `index.esm.js` no longer imports Headless: the helper that needs it loads it when it is called. The Measurements section has the numbers and the method.

### Option A: Import the loader through the shared runtime

- **Summary:** `index.esm.js` re-exports the loader from `./loader.js` like any other module. The build puts the loader in the chunk that `index.js` and `atomic.esm.js` already load, and the shared runtime runs it once.
- **Pros:** One loader module, whichever file a page imports, with no special build rule. On a page with the script tag, `index.esm.js` reuses the runtime and the loader chunk that `atomic.esm.js` already loaded. v4 can drop `index.js` altogether.
- **Cons:** `index.esm.js` imports ADR 0001's `atomic-shared` chunk at startup, because its helpers share modules with the components: 60.6 kB gzipped in all.

### Option B: Fetch `index.js` on the first call

- **Summary:** `defineCustomElements` in `index.esm.js` runs `import('./index.js')` when it is first called. An earlier version of this change did this.
- **Pros:** The smallest start, and a page that only imports helpers never downloads the loader.
- **Cons:** A module that imports the loader from `index.esm.js` and also imports Headless waits for Headless on its own account, and only then fetches the loader: 182 ms slower on mobile than with `index.js`, measured when each entry had its own runtime. The two files export different functions under the same names.

### Option C: Import the CDN `index.js` by name

- **Summary:** an `externals` rule turns the import of `./loader.js` in `index.esm.js` into an import of the CDN's `./index.js`. The previous version of this change did this, while each entry had its own runtime.
- **Pros:** As fast as A, within noise.
- **Cons:** A build rule tied to one source file, and `index.js` can't be renamed or removed on its own. With one runtime, it buys nothing over A.

### Option D: Option A, with `atomic-shared` kept out of the entries

- **Summary:** `chunks: 'async'` on ADR 0001's `shared` cache group, so `index.esm.js` keeps its own copies of the modules it shares with components: 13.8 kB at startup.
- **Pros:** The custom component is defined about 500 ms sooner than with A on mobile.
- **Cons:** Its bindings and the first result come 30 to 40 ms later on mobile, because `index.esm.js` no longer starts the download of the chunk that every component needs. Pages without a custom component pay too: ADR 0003 measured 43 ms on mobile.

### Option E: Don't export the loader from `index.esm.js`

- **Summary:** leave `index.esm.js` as it is.
- **Pros:** No change and no cost.
- **Cons:** In v4 the npm main entry exports `defineCustomElements` (KIT-6287). The CDN main entry would not, so the same import would fail wherever `@coveo/atomic` resolves to the CDN, for example through an import map. `index.js` would stay a public address.

### Measurements

Option A against ADR 0003 alone, on ADR 0001's harness. Median of the per-round differences [90% interval], in ms, mobile then fast:

| Kind of page                                                                          | Mobile            | Fast              |
| ------------------------------------------------------------------------------------- | ----------------- | ----------------- |
| Script tag and a custom component: custom component defined                           | −833 [−835, −820] | −174 [−179, −173] |
| The same page: custom component bound                                                 | −6 [−12, +5]      | −3 [−9, +3]       |
| The same page: first result                                                           | +3 [−10, +13]     | −2 [−11, +8]      |
| Script that only calls the loader: from `index.esm.js` with A, from `index.js` before | −4 [−28, +9]      | +7 [+1, +10]      |
| The same script, from `index.js` both times                                           | −3 [−31, +4]      | +2 [−5, +7]       |
| Script tag only                                                                       | −9 [−27, +5]      | +4 [−6, +7]       |

Before it runs, `index.esm.js` loads 60.6 kB gzipped with A. With ADR 0003 alone it loaded 55.4 kB, then waited for Headless (187 kB).

Options C and D were measured in the same way, against A: C was within noise of A everywhere (custom component defined −14 ms [−38, +1], loader through `index.esm.js` +3 ms [−3, +8], mobile). D, against C in one run, defined the custom component 508 ms sooner [502, 523], and delayed its bindings by 36 ms [21, 42] and the first result by 30 ms [8, 41], mobile.

Method: ADR 0001's harness, with a local HTTP/2 server, gzip, production's pointer files, recorded API answers and an empty cache for every load. The builds were interleaved over 7 rounds and compared round by round. Mobile is Lighthouse's throttling: 150 ms latency, 1.6 Mbps and a 4× slower CPU. The fast connection is 40 ms and 10 Mbps.

**Live pages, measured with option C and one runtime per entry.** The builds were loaded into docs.coveo.com's search page, swapping only Atomic's CDN files and blocking analytics requests, with a one-line module that imports `initializeBindings` from `index.esm.js` right after Atomic's script tag. There, the helpers ran 3.4 s sooner on mobile once `index.esm.js` stopped waiting for Headless, and the search interface stayed within noise only because `index.esm.js` requests Headless as soon as it runs: without that request, the interface was defined 439 ms later. First paint didn't change. These numbers weren't measured again with option A, whose `index.esm.js` also waits for `atomic-shared`.

## Decision Outcome

Chosen option: A, on top of ADR 0003. `index.esm.js` re-exports the loader through the shared runtime and no longer imports Headless; it requests Headless as soon as it runs, without waiting for it.

### Rationale

- **A is the only option where the main entry fully replaces `index.js` without a special rule.** A script gets the loader from `index.esm.js` as fast as from `index.js`, and both files give the same functions. C is as fast but ties the build to one file name.
- **B slows scripts that also import Headless.**
- **D defines custom components sooner but delays what visitors see.** A custom component that waits for its bindings, as `initializeBindings` makes it do, gets them later with D, and so does the page's first result.
- **Loading Headless on demand is what makes the main entry usable for the loader.** While `index.esm.js` imported Headless, a script could call the loader from it only after 187 kB had arrived. The early request keeps Atomic's own components from waiting longer for Headless.
- **E is free, but it leaves the two main entries different in v4.**

## Consequences

- **Positive:**
  - The CDN main entry exports `defineCustomElements` in v3, and it is the same function as `index.js`'s.
  - A script gets the loader from `index.esm.js` as fast as from `index.js`, and no measured page gets slower.
  - Custom components that import helpers are defined about 0.8 s sooner on mobile on the harness, because `index.esm.js` no longer waits for Headless.
  - v4 can retire `index.js` without touching `index.esm.js`.
- **Negative:**
  - `index.esm.js` loads 60.6 kB at startup, 49.1 kB of it `atomic-shared`. A page with Atomic components needs that chunk anyway.
  - The CDN has its own `bindLogDocumentOpenOnResult`. Its event wiring must be kept in step with the npm helper's, and an event that fires before Headless has loaded is handled once it has. If Headless fails to load, the helper logs one error and drops those events.
- **Neutral:**
  - The npm entry points don't change. The npm package gains CDN-only modules, which no entry point imports, as it already has `cdn.js`.
  - ui-kit-cd's pointer files don't change, and neither does `atomic.esm.js`. `index.js` only gains its deprecation notice, in the v3 follow-up below.

## Implementation and Follow-up

- **Source.** `src/cdn-index-esm.ts` is the CDN-only source of `index.esm.js`. It re-exports `src/index.ts`, then the five loader exports from `./loader.js`. The shared runtime makes them the same functions as `index.js`'s.
- **Headless on demand.** `src/cdn-bind-log-document-open-on-result.ts` replaces the npm helper in the CDN entry only.
  - It attaches its listeners at once and forwards each event to Headless's interactive result once Headless has loaded, so an event that fires while Headless loads is still logged. If Headless fails to load, it logs one error and drops the events. A page that has an engine to pass in has already loaded Headless.
  - It repeats the npm helper's twenty lines of event wiring, so that the npm helper and what bundlers make of it stay as they are.
  - `externalsType: 'module-import'` keeps its `import()` of Headless a dynamic import in the build. It applies to the whole CDN build, but changes no other file: with and without it, 436 of the 437 JavaScript files are byte-identical, `index.esm.js` being the exception.
  - `index.esm.js` starts loading Headless as soon as it runs, without waiting for it: its `import()` fetches Headless and runs it. Atomic's components need Headless too, and on a busy live page they ask for it later.
- **Tests.**
  - CDN tests check that `index.esm.js` exports `index.js`'s own `defineCustomElements`, that it exports everything `index.js` exports, and that it loads `index.js`'s loader chunk instead of a copy.
  - A budget test checks that `index.esm.js`'s startup files don't import Headless and stay at or under 16 kB gzipped besides `atomic-shared`.
  - The two-loader test loads the script tag plus a loader call through each file, in both orders, and loader calls through both files. It fails if a tag is defined twice.
  - Another CDN test checks that loading `index.esm.js` alone requests Headless.
  - Unit tests cover the CDN helper, including an event that fires before Headless has loaded.
- **v3 follow-up.** This export has been live on the CDN since Atomic 3.68.0, so `index.js` is now deprecated as a public address. `index.esm.js` doesn't import `index.js`, so the notice lives in `src/cdn-deprecated-index.ts`, a CDN-only source for `index.js` that warns and re-exports the loader.
- **v4.**
  - The `index.js` pointer file is removed, and the file can go too. Customers get one entry point.
  - The npm main entry re-exports `defineCustomElements` (KIT-6287). Its cost for apps built with esbuild is tracked in #9040 and is outside this decision.
  - The CDN `index.esm.js` keeps its CDN-only source for the Headless-on-demand helper.
- **Review this decision if** the budget test fails, if `atomic-shared` grows enough that custom components wait for it longer than for their bindings, or if custom components start rendering before their bindings, which would favor D.
