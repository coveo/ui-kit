---
status: Proposed
date: 2026-12-02
related:
  - https://coveord.atlassian.net/browse/KIT-6672
  - https://github.com/coveo/ui-kit/blob/3b96e9fdc9ce1370e95370145dc3210091c1222c/FINDINGS.md
  - https://github.com/coveo/ui-kit/pull/9008
  - https://coveord.atlassian.net/browse/KIT-6710
  - https://github.com/coveo/ui-kit/pull/9213
  - https://github.com/coveo/ui-kit/pull/9214
  - https://github.com/coveo/ui-kit/pull/9220
  - https://github.com/coveo/ui-kit/pull/9221
  - docs/adr/0005-peer-dependency-compatibility-catalog.md
  - docs/adr/0007-supported-major-versions-of-peer-frameworks.md
---

# Ship SSR as one @coveo/headless-ssr package with React subpaths

## Context and Problem Statement

Server-side rendering (SSR) is split across two packages today. `@coveo/headless` ships the SSR engine definitions and `@coveo/headless-react` ships their React bindings, each with the v3 API and an experimental API. Version 4 replaces the v3 API with the experimental one, which changes every SSR call site in customer code.

On 2026-10-21, the v3 to v4 upgrade guides recorded a first plan: publish the new API under the same `/ssr` and `/ssr-commerce` paths of both packages, so imports keep resolving while the members behind them change. Spike KIT-6672 then prototyped a separate package. Because v4 already breaks every SSR call site, it is the one release where SSR can change packages without a second breaking change later. This record decides where SSR lives in v4 and replaces the 2026-10-21 plan.

## Decision Drivers

- Every SSR call site changes in v4, so any package change belongs in the same release.
- SSR reaches Headless only through public APIs and a small internal entry: no deep imports, and one copy of the Headless state.
- The React bindings call helpers of the SSR core that customers should not use.
- Apps without React, such as an Express server, should not install or see React.
- Customers keep one version line: the SSR packages match the `@coveo/headless` version exactly.
- The import rename stays mechanical, so a codemod (KIT-6538) can apply it.
- Bundle size does not grow.

## Considered Options

### Option A: New API under the same paths

- **Summary:** v4 publishes the new API under `@coveo/headless/ssr`, `@coveo/headless/ssr-commerce`, `@coveo/headless-react/ssr` and `@coveo/headless-react/ssr-commerce`.
- **Pros:** Import paths keep resolving. No new package, and none to retire.
- **Cons:** SSR stays in `@coveo/headless`, with its own CommonJS and CDN bundles. The React bindings keep relying on helpers that `@coveo/headless` must publish. Resolving imports help little, because the members behind them change.

### Option B: One `@coveo/headless-ssr` package with React subpaths

- **Summary:** A new package with `.` (search), `./commerce`, `./react` and `./react/commerce`, released at the same version as `@coveo/headless`. React is an optional peer, needed only by the `./react` entries.
- **Pros:** One package to install for SSR, with or without React. SSR leaves `@coveo/headless` and `@coveo/headless-react`. The React bindings live next to the core helpers they call, so those helpers can stay internal. Apps without React install nothing extra. Redux Toolkit (`@reduxjs/toolkit/query/react`) and Apollo Client (`@apollo/client/react`) ship their React bindings the same way.
- **Cons:** `@coveo/headless-react` has nothing left for v4 and must be retired. Customers change their package as well as their import paths. A React-only fix releases the whole package, and raising the minimum React version takes a major release.

### Option C: `@coveo/headless-ssr` for the core, React bindings stay in `@coveo/headless-react`

- **Summary:** The core moves as in option B. `@coveo/headless-react` keeps the React bindings, built on `@coveo/headless-ssr` and released at the same version.
- **Pros:** Customers keep a package name they know, and `@coveo/headless-react/ssr` imports can keep resolving. React stays off the framework-neutral package. It matches `@coveo/atomic-react` and `@coveo/atomic-angular`. No package to retire.
- **Cons:** `@coveo/headless-ssr` must publish the helpers the bindings call, or add a second internal entry. React customers depend on two packages that must stay aligned. The SSR documentation splits across two packages.

### Option D: Two new packages, `@coveo/headless-ssr` and `@coveo/headless-ssr-react`

- **Summary:** Like option C, with a new package for the React bindings.
- **Pros:** A framework-neutral core, and React as a required peer of the React package.
- **Cons:** Customers switch packages anyway and get two new ones. `@coveo/headless-react` still retires.

## Decision Outcome

Option B: one `@coveo/headless-ssr` package with `.`, `./commerce`, `./react` and `./react/commerce`. It ships ESM only, has no CDN bundles, and depends on an exact version of `@coveo/headless`.

### Rationale

Version 4 already changes every SSR call site, so switching packages adds little to the migration and avoids a second break later. Option B takes SSR out of `@coveo/headless`, keeps one version line, and is the only option where the helpers the React bindings call can stay internal. Option C keeps a familiar name and same-path imports, but it trades them for an internal API between two packages and two packages to keep aligned for one feature. Option A keeps SSR in the core package, and option D adds two packages where option B adds one.

## Consequences

- **Positive:**
  - Customers install one package for SSR, with or without React.
  - SSR reaches Headless through `@coveo/headless`, `@coveo/headless/commerce` and an internal entry of 14 symbols, down from the 69 internal symbols the prototype needed.
  - The entries stay small: search 2.63 kB, commerce 4.07 kB and React commerce 5.09 kB, gzip, with Headless and React excluded (CI size check on #9221).
- **Negative:**
  - `@coveo/headless-react` has no v4 content. Deprecating and retiring it needs its own story.
  - It reverses the 2026-10-21 plan: customers change their package and import paths, not only the members they use.
  - A framework-neutral package declares React as an optional peer.
  - Because the package imports Headless through its entry points, an app bundle grows by about 9 kB gzip until `@coveo/headless` declares `sideEffects: false` (KIT-6855).
- **Neutral:**
  - Apps must install one copy of `@coveo/headless`, at the version `@coveo/headless-ssr` pins.
  - If Coveo later ships client-side React bindings, where React code lives is worth revisiting.

## Implementation and Follow-up

- #9213 moves the SSR code to public Headless APIs, #9214 drops three unused re-exports, #9220 creates the package with `.` and `./commerce`, and #9221 adds `./react` and `./react/commerce`. Each new entry exports the same names as the one it replaces, except `ExternalEngineOptions`, which #9220 drops, and the `@internal` `augmentSearchControllerDefinitions` and `augmentCommerceControllerDefinitions`, which #9221 keeps out of the public entries.
- Before v4: declare `sideEffects: false` on Headless (KIT-6855), document the package (TypeDoc and the SSR guides), and write the codemod (KIT-6538).
- Once this record is accepted, stories under KIT-3377 remove the v3 API that still ships under `@coveo/headless/ssr`, `@coveo/headless/ssr-commerce` and Headless React's `./ssr` and `./ssr-commerce`, which both upgrade guides already describe as removed, along with Headless React's copies of `utils.ts`, `client-utils.ts` and `errors.ts`, and deprecate and retire `@coveo/headless-react`. Both are due before v4.
