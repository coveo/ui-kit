---
status: Accepted
date: 2026-12-04
related:
  - https://coveord.atlassian.net/browse/KIT-6896
  - https://coveord.atlassian.net/browse/KIT-4248
  - https://coveord.atlassian.net/browse/KIT-6128
  - https://github.com/coveo/ui-kit/pull/9243
  - https://github.com/coveo/ui-kit/pull/9251
  - .agents/skills/working-on-ui-kit-v4/SKILL.md
---

# Name published files and declare entry points the same way in every v4 package

## Context and Problem Statement

The KIT-4248 spike decided that the UI-Kit v4 packages ship ES modules only. Each package then drops its CommonJS build in its own pull request, and each pull request had to decide again what the remaining files are called and which `package.json` fields point to them.

The answers drifted. `@coveo/bueno` dropped its CommonJS build in #9243 and kept `dist/bueno.esm.js`. The pull requests for `@coveo/auth` (#9251), `@coveo/atomic-react` (#9254) and `@coveo/relay` (#9256) renamed their ES module to a plain `.js`. `@coveo/shopify` ships `dist/headless.esm.js` next to a `module` field, `coveo.analytics` ships `.mjs` and `.cjs` files, and `@coveo/atomic-hosted-page` declared an `es2015` field that pointed to a file it no longer builds. A reviewer asked on #9251 which of these was the v4 convention, and it was not written down anywhere.

A suffix such as `.esm.js` only means something next to a file in another format. Once a package ships one module format, the suffix tells nobody anything, and each package that keeps it is one more exception to explain.

Two kinds of names are easy to confuse here. The files in an npm package's `dist` folder reach customers through the `exports` field, which can map any subpath to any file. The files a package deploys to the CDN, `static.cloud.coveo.com`, are fetched by URL: customers paste those URLs into pages, and the CDN builds of Headless, Atomic, Shopify and Atomic Hosted Page import `bueno.esm.js` by URL. Renaming a CDN file breaks those pages; renaming an npm file that `exports` hides breaks nobody who uses `exports`.

## Decision Drivers

- Every ES-module-only package should look the same, so that a reviewer can check a pull request against a rule instead of reopening the question.
- Never break a public path without a v4 decision and an upgrade guide entry.
- Keep the convention checkable by tools: publint and Are The Types Wrong (KIT-6128) read `package.json`.
- Follow what Node.js, TypeScript and the bundlers resolve today, without fields that only older tools read.

## Considered Options

### Option A: Keep each package's names as they are

- **Summary:** Drop the CommonJS builds and leave every remaining file and field in place.
- **Pros:** No renames, so no upgrade guide rows for them.
- **Cons:** Keeps the drift that prompted this ADR, and a `.esm.js` file with no sibling in another format reads as if one were missing.

### Option B: Keep a format suffix everywhere

- **Summary:** Name every ES module `.esm.js` (or `.mjs`), as Bueno and Shopify did.
- **Pros:** Bueno and Shopify need no rename.
- **Cons:** Most packages would rename instead: Auth, Atomic React, Headless and Relay already moved to plain `.js`, and Atomic, Headless SSR and Thermidor never used a suffix. In a `"type": "module"` package, `.js` already means ES module, so the suffix repeats what the `type` field says.

### Option C: Plain `.js` in `"type": "module"` packages, entry points only in `exports`

- **Summary:** Every package is `"type": "module"`, names its ES modules `.js`, and declares its entry points in `exports`; CDN names stay as they are.
- **Pros:** Matches most packages already. The file extension, the `type` field and `exports` each say one thing. publint checks every part of it.
- **Cons:** Bueno, Shopify and the packages still under review rename npm files, which needs upgrade guide rows for customers who load those files by path.

## Decision Outcome

Option C. In every published package:

1. **`"type": "module"`.** The package declares it, so `.js` means ES module.
2. **ES modules are `.js`.** A package that ships one module format names its npm files without a format suffix such as `.esm.js` or `.es.js`: `dist/bueno.js`, not `dist/bueno.esm.js`.
3. **No new `.mjs` files.** In a `"type": "module"` package `.mjs` is redundant.
4. **`.cjs` only for a file that is meant to be CommonJS or UMD**, such as the `coveo.analytics` browser script that sets a global.
5. **Entry points are declared through `exports`, each with a `types` condition** when the entry point has types. Put `types` first in each entry and `default` last. `main` and the top-level `types` may stay as fallbacks for tools that ignore `exports`, and point to the same files as `exports["."]`.
6. **No `module` field, no top-level `browser` field and no other bundler-specific entry field** (such as `es2015`) once `exports` exists. Bundlers read `exports`.
7. **No stub `package.json` folders for subpaths**, such as `modules/package.json`. A subpath is an `exports` key.
8. **CDN file names and paths are public and stay unchanged** unless a v4 decision says otherwise. They are separate from npm file names: a build may write `dist/bueno.js` for npm and `cdn/bueno.esm.js` for the CDN from the same entry point.

### What counts as a public path

- Every subpath listed in `exports`, including what a wildcard such as `"./dist/*"` exposes.
- Every `bin` command name.
- Every file under the package's folder on `static.cloud.coveo.com`, and every URL a sample, a README or another package's CDN build loads from there.
- The file that `main`, `unpkg` or `jsdelivr` points to.

A file that only the npm tarball contains, and that no item above reaches, is not public: Node.js and bundlers refuse to load it through the package name once `exports` exists. Renaming it still gets a row in the upgrade guide when it was the `main` entry, since jsDelivr and unpkg serve npm files by path.

### Exceptions

A package that cannot follow a rule records the exception in two places: the pull request that introduces it (the rule, the package and the reason) and, when customers can see it, the upgrade guide entry. A lasting exception is also added to the table below, in the same pull request.

| Package                                                         | Rule | Exception                                                                                       | Reason                                                                                                           |
| --------------------------------------------------------------- | ---- | ----------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| `@coveo/atomic-angular`                                         | 3, 6 | `.mjs` bundles and a `module` field                                                             | ng-packagr writes the published `package.json` in the Angular Package Format, which the Angular CLI expects      |
| `@coveo/quantic`                                                | 1, 5 | No `type`, no `exports`                                                                         | A Salesforce DX project of Lightning Web Components, deployed to an org rather than imported from `node_modules` |
| `@coveo/atomic-hosted-page`                                     | 2    | `dist/atomic-hosted-page.esm.js`, reachable through `"./dist/*"` and the `unpkg` field          | A public path: its `loader` entry and `unpkg` URLs load it by that name                                          |
| `coveo.analytics`                                               | 2, 4 | `dist/coveoua.cjs` and `dist/coveoua.debug.cjs` exported as `./dist/coveoua.js` and `.debug.js` | UMD browser scripts whose public names predate v4, mapped once #9252 adds `exports`                              |
| The `create-*` CLIs except `@coveo/create-atomic-rollup-plugin` | 5    | `bin` and `main` only, no `exports`                                                             | Command-line initializers: customers run them with `npm init`, and nothing imports them                          |

### Rationale

The `type` field already says what format a `.js` file is in, so a suffix or `.mjs` repeats it, and a reader who sees `bueno.esm.js` alone looks for the `bueno.cjs` that no longer exists. Most packages already used plain `.js`, so Option C renames the fewest files.

`exports` is the only entry field that Node.js, TypeScript (with `node16`, `nodenext` or `bundler` resolution) and the bundlers all read, and it is the only one that can hide internal files. `module` and `browser` were bundler conventions for picking between formats before `exports`; with one format and `exports` present they only add a second place to keep in sync, and Auth's `browser` field, for instance, mapped a file to itself.

CDN names are kept apart because their consumers differ. An npm rename behind `exports` reaches nobody who imports the package; a CDN rename breaks every page and CDN build that loads the old URL, which ui-kit-cd also maps. The two names can differ without cost, since each build writes its own output.

## Consequences

- **Positive:** Every ES-module-only package has the same shape, which a reviewer and publint can check.
- **Positive:** Internal files are hidden behind `exports`, so later renames inside `dist` do not break customers.
- **Negative:** A few npm files change names in v4, and customers who loaded them by URL from jsDelivr or unpkg update those URLs.
- **Neutral:** CDN files keep names that no longer match the npm files, such as `bueno.esm.js` on the CDN and `dist/bueno.js` on npm.

## Implementation and Follow-up

- The `working-on-ui-kit-v4` skill states the rule and links this ADR.
- KIT-6896 applied it to Bueno, Shopify, Atomic Hosted Page, Headless React, Create Atomic and Create Atomic Rollup Plugin. The ES-module-only pull requests applied it to Auth (#9251), Atomic React (#9254), Headless (#9255) and Relay (#9256). For `coveo.analytics`, #9262 removes the stub subpath folders and #9252 makes the package ES-module-only with an `exports` field.
- KIT-6128 adds publint and Are The Types Wrong to CI and extends them to enforce this convention on every published package. Until then, it is a review-time check.
- Revisit this ADR if a package must ship two module formats again, or when a v4 decision renames CDN files.
