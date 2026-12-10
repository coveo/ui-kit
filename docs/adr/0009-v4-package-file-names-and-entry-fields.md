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
- **Cons:** Bueno, Shopify and Atomic Hosted Page rename npm files, which needs upgrade guide rows for customers who load those files by path.

## Decision Outcome

Option C. In every published package:

1. **`"type": "module"`.** The package declares it, so `.js` means ES module.
2. **ES modules are `.js`.** A package that ships one module format names its npm files without a format suffix such as `.esm.js` or `.es.js`: `dist/bueno.js`, not `dist/bueno.esm.js`.
3. **No new `.mjs` files.** In a `"type": "module"` package `.mjs` is redundant.
4. **`.cjs` only for a file that is meant to be CommonJS or UMD**, such as the `coveo.analytics` browser script that sets a global.
5. **Entry points are declared through `exports`, each with a `types` condition** when the entry point has types. Put `types` first in each entry and `default` last. `main` and the top-level `types` may stay as fallbacks for tools that ignore `exports`, and point to the same files as `exports["."]`. An `exports` key is a public name and may differ from the file it maps to: `coveo.analytics` keeps the key `./dist/coveoua.js` for its UMD script `dist/coveoua.cjs`. A package that customers only run as a command, such as `@coveo/create-ui`, declares `bin` and no `exports` or `main`, since nothing imports it. A command-line package that another package imports declares `exports` like any other.
6. **No `module` field, no top-level `browser` field and no other bundler-specific entry field** (such as `es2015`) once `exports` exists. Bundlers read `exports`.
7. **No stub `package.json` folders for subpaths**, such as `modules/package.json`. A subpath is an `exports` key. A nested `package.json` that only sets `type` for a folder is not a stub, but it is rarely needed: `coveo.analytics` used one in `dist/definitions` to make TypeScript read its declarations as CommonJS, and now emits them as ES modules with `.js` relative imports instead.
8. **CDN file names and paths are public and stay unchanged** unless a v4 decision says otherwise. They are separate from npm file names: a build may write `dist/bueno.js` for npm and `cdn/bueno.esm.js` for the CDN from the same entry point.

### What counts as a public path

- Every subpath listed in `exports`, including what a wildcard such as `"./dist/*"` exposes.
- Every `bin` command name.
- Every file under the package's folder on `static.cloud.coveo.com`, and every URL a sample, a README or another package's CDN build loads from there.
- In a package that customers import, the file that `main`, `unpkg` or `jsdelivr` points to, since jsDelivr and unpkg serve it by path.

A file that only the npm tarball contains, and that no item above reaches, is not public: Node.js and bundlers refuse to load it through the package name once `exports` exists. In a command-line package, the `bin` command names are public and the script behind them is not, so it can move without an upgrade guide row.

### Packages that follow their platform's format

Two packages are built by their platform's tools, which set their layout, so the rules above don't apply to them:

| Package                 | Format                                                                                                                                             |
| ----------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| `@coveo/quantic`        | A Salesforce DX project of Lightning Web Components, deployed to an org rather than imported from `node_modules`: no `type` and no `exports`       |
| `@coveo/atomic-angular` | The Angular Package Format, which ng-packagr writes and the Angular CLI expects: `.mjs` bundles and a `module` field, as in Angular's own packages |

The Stencil scaffolders (`@coveo/create-atomic`, `@coveo/create-atomic-component`, `@coveo/create-atomic-component-project`, `@coveo/create-atomic-result-component` and `@coveo/create-atomic-rollup-plugin`) are deprecated in favor of `@coveo/create-ui` and have no v4 version: they are on the `.changeset/config.json` ignore list, so nothing releases them from `main`, and they ship only from the `v3` branch. This ADR and the v4 package checks don't apply to them. Every other published package follows every rule. A package that cannot changes this ADR in the same pull request, with the reason, and gets an upgrade guide entry when customers can see the difference.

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
- KIT-6896 applied it to Bueno, Shopify, Atomic Hosted Page, Headless React and `@coveo/create-ui`. It also changed the Stencil scaffolders on `main`, which nothing releases from there. The ES-module-only pull requests applied it to Auth (#9251), Atomic React (#9254), Headless (#9255) and Relay (#9256). For `coveo.analytics`, #9252 makes the package ES-module-only, with an `exports` field, and removes its `modules/` and `react-native/` folder stubs; #9268 then replaces its `dist/` subpaths with named ones: `coveo.analytics/headless`, `/history` and `/storage`.
- KIT-6128 enforces this convention in CI: each published package's `check:package` task runs `scripts/ci/package-check/check-package.mjs`, which checks the packed tarball against the rules above along with publint and Are The Types Wrong. Are The Types Wrong covers what `exports` maps: it resolves every entry point in every resolution mode, so it fails when an entry point's types don't resolve. It doesn't enforce rule 5's explicit `types` condition, since a `.d.ts` next to its `.js` resolves without one: that part of rule 5 is a convention that review enforces. Its `node10` mode, which reads `main` and `types` instead of `exports`, checks that those fallbacks lead to a typed root entry; the script checks the other rules and that every package declares `exports` or `bin`. An exception, such as Atomic Angular's Angular Package Format files, is an entry with its reason in `scripts/ci/package-check/ignores.mjs`. Quantic and the Stencil scaffolders (`@coveo/create-atomic`, `create-atomic-component`, `create-atomic-component-project`, `create-atomic-result-component` and `create-atomic-rollup-plugin`), which ship only from `v3` and have no v4 version, are not checked, and the `ui-kit-sample-*` app templates only run publint.
- Revisit this ADR if a package must ship two module formats again, or when a v4 decision renames CDN files.
