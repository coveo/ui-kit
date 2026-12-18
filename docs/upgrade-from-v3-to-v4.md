# Upgrade from v3 to v4: other packages

These are the v4 breaking changes of the UI-Kit packages that have no upgrade guide of their own: `@coveo/atomic-hosted-page`, `@coveo/auth`, `@coveo/bueno`, `coveo.analytics`, `@coveo/create-ui`, `@coveo/quantic`, `@coveo/relay` and `@coveo/shopify`. This page also covers `@coveo/atomic-legacy`, which has no v4 version.

Headless (with Headless SSR) and Atomic (with Atomic React and Atomic Angular) have their own guides:

- [Headless](../packages/headless/source_docs/upgrade-from-v3-to-v4.md)
- [Atomic](../packages/atomic/upgrade-from-v3-to-v4.md)

`@coveo/headless-react` is retired: it has no v4 version, and its React bindings of server-side rendering move to `@coveo/headless-ssr`. To move, see [Upgrade from Headless React 2.x](../packages/headless-ssr/source_docs/upgrade-from-headless-react-2.md).

> [!IMPORTANT]
>
> The following are breaking changes from the versions released with UI-Kit v3 to the versions released with UI-Kit v4.

## Requirements

### Node.js 24 <!-- KIT-6387 -->

The packages above require Node.js 24 and no longer support earlier Node.js versions. Node.js 20 reached its end of life in April 2026, and Node.js 22 reaches it in April 2027, shortly after v4 ships.

**Version released with UI-Kit 3**

Node.js 20 (20.9.0 or later), 22 (22.11.0 or later) or 24 (24.11.0 or later), except:

- `coveo.analytics`: Node.js 22 (22.11.0 or later) or 24 (24.11.0 or later).
- `@coveo/create-ui`: Node.js 22 (22.12.0 or later) or 24 (24.11.0 or later).

**Version released with UI-Kit 4**

Node.js 24 (24.11.0 or later).

Run the build, the tests and any server-side code that uses these packages on Node.js 24.11.0 or later.

### ECMAScript 2024 output <!-- KIT-6950 -->

`@coveo/atomic-hosted-page`, `@coveo/auth`, `@coveo/bueno`, `@coveo/relay` and `@coveo/shopify` are now compiled to ECMAScript 2024, the baseline that Headless and Atomic already use. They move from ES2022, so their code doesn't change: ES2024's only new syntax over ES2022 is hashbang (`#!`) lines (ES2023) and the RegExp `v` flag (ES2024), and these packages use neither.

**Version released with UI-Kit 3**

ES2022.

**Version released with UI-Kit 4**

ES2024.

If your project parses or re-bundles these packages, make sure that its tools accept ES2024. If you transpile `node_modules` for older browsers or for React Native, make sure that your transpiler handles ES2024 syntax.

### ECMAScript 2024 output of `coveo.analytics` <!-- KIT-6955 -->

`coveo.analytics` is also compiled to ECMAScript 2024, but it moves from older targets than the packages above: the CDN scripts (`coveoua.js`, `coveoua.browser.js`, `coveoua.debug.js`) and the package root from ES5, `coveo.analytics/headless` and `coveo.analytics/react-native` from ES2015, and `coveo.analytics/history` and `coveo.analytics/storage` from ES2020. They now contain syntax such as `async` functions, optional chaining (`?.`), nullish coalescing (`??`) and class fields, which every browser in the [Coveo browser support policy](https://docs.coveo.com/en/oc2f2377/) runs, but Internet Explorer 11 doesn't.

**Version released with UI-Kit 3**

CDN scripts and package root: ES5. `coveo.analytics/headless` and `coveo.analytics/react-native`: ES2015. `coveo.analytics/history` and `coveo.analytics/storage`: ES2020.

**Version released with UI-Kit 4**

ES2024 everywhere.

If your project parses or re-bundles `coveo.analytics`, make sure that its tools accept ES2024: for example, webpack 4 can't parse class fields, so upgrade to webpack 5. React Native apps need no change: Metro's Babel preset transpiles `coveo.analytics/react-native` for Hermes, as it did for the ES2015 build.

## Modified behaviors

### Quantic query correction default <!-- SFINT-5828 -->

`c-quantic-did-you-mean` now uses the `next` query correction system by default instead of `legacy`, in search pages and in Insight Panels. `next` uses machine learning, sends one request instead of two, and needs a Query Suggestion model in your Coveo organization.

**Quantic Version 3**

```html
<!-- uses legacy -->
<c-quantic-did-you-mean engine-id="{engineId}"></c-quantic-did-you-mean>
```

**Quantic Version 4**

```html
<c-quantic-did-you-mean
  engine-id="{engineId}"
  query-correction-mode="legacy"
></c-quantic-did-you-mean>
```

If your organization has no Query Suggestion model, set `query-correction-mode="legacy"` to keep corrections working.

### Reinstalling Quantic from npm <!-- SFINT-7083 -->

The npm install copies Quantic into the `quantic` folder of your Salesforce project but never deletes files from it. Components removed in v4 can stay behind and import labels that no longer exist, so the next deploy fails. Delete the `quantic` folder before you install Quantic v4.

### CommonJS build of `@coveo/relay` <!-- KIT-6875 -->

`@coveo/relay` ships only ES modules: the CommonJS file (`lib/npm/relay.cjs`) and the `require` condition of its `exports` are removed, and the ES module file is renamed from `lib/npm/relay.mjs` to `lib/npm/relay.js`. The v3 CommonJS file required the ES-module-only `uuid` package, so it only loaded through a bundler or Node.js's `require()` of ES modules.

**Version released with UI-Kit 3**

```js
const {createRelay} = require('@coveo/relay'); // lib/npm/relay.cjs
```

**Version released with UI-Kit 4**

```js
import {createRelay} from '@coveo/relay'; // lib/npm/relay.js
```

Use `import`, or `require()` on Node.js 24, which loads the ES module file. Bundlers need no change.

### `coveo.analytics`

#### HTTP requests in Node.js <!-- KIT-6886 -->

`coveo.analytics` sends its requests through the runtime's global `fetch`, which it reads each time it sends a request, and no longer depends on `cross-fetch`, which bundled `node-fetch` into its Node.js build.

**Version released with UI-Kit 3**

In Node.js, requests went through the `node-fetch` copy bundled into `dist/library.cjs` and `dist/library.mjs`.

**Version released with UI-Kit 4**

In Node.js, requests go through the built-in `fetch` of Node.js 24. Browsers and React Native keep using their own `fetch`, as before.

No code change is needed on Node.js 24, in browsers or in React Native. A runtime without a global `fetch` must provide one, for example with a polyfill, before the first request; otherwise each event isn't sent, and `coveo.analytics` logs an error with `console.error` that says to provide one. To use another implementation, such as a request mock, set `globalThis.fetch`: `coveo.analytics` picks it up on the next request. If your Node.js code relied on `node-fetch` specifics, such as its error messages or the `agent`, `timeout` or `compress` options returned by `preprocessRequest`, check it against the built-in `fetch`: it ignores those options, so a proxy set through `agent` is no longer used.

#### React Native polyfill <!-- KIT-6887 -->

`coveo.analytics/react-native` no longer bundles the `react-native-get-random-values` polyfill. Hermes doesn't provide `crypto.getRandomValues`, which `coveo.analytics` needs to create a visitor ID, so install a polyfill and import it once, before `coveo.analytics/react-native`.

**Version released with UI-Kit 3**

```js
import {CoveoAnalyticsClient, ReactNativeRuntime} from 'coveo.analytics/react-native';
```

**Version released with UI-Kit 4**

```js
import 'react-native-get-random-values';
import {CoveoAnalyticsClient, ReactNativeRuntime} from 'coveo.analytics/react-native';
```

Use `react-native-get-random-values`, or assign `getRandomValues` from `expo-crypto` to `globalThis.crypto.getRandomValues`. Without a polyfill, creating a visitor ID throws an error that names both options. See the README, "Using React Native".

### `@coveo/quantic`

#### `name` of `c-quantic-tab` <!-- SFINT-7075 -->

`name` is required on `c-quantic-tab`. A tab without it no longer falls back to its `label`, which changed the `#tab=` URL parameter and the `originLevel2` of analytics with the language of the page: it logs an error and displays the component error instead of the tab.

**Version released with UI-Kit 3**

```html
<c-quantic-tab label="Tab 1" engine-id="example-search" is-active></c-quantic-tab>
```

**Version released with UI-Kit 4**

```html
<c-quantic-tab name="Tab 1" label="Tab 1" engine-id="example-search" is-active></c-quantic-tab>
```

Set `name` on every `c-quantic-tab`. To keep the URLs that are already shared and the `originLevel2` of your analytics reports, use the value that `label` had in the default language of your page.

#### `quantic__selectvalue` of the Quantic facet values <!-- SFINT-7071 -->

`c-quantic-facet-value` and `c-quantic-category-facet-value` send the clicked facet value in `detail.item` instead of its displayed caption in `detail.value`. Before, when two values showed the same caption, clicking the second one selected the first one.

**Version released with UI-Kit 3**

```js
onSelectValue(evt) {
  const item = this.values.find((value) => this.getCaption(value) === evt.detail.value);
  this.facet.toggleSelect(item);
}
```

**Version released with UI-Kit 4**

```js
onSelectValue(evt) {
  const item = this.values.find((value) => value.value === evt.detail.item.value);
  this.facet.toggleSelect(item);
}
```

In a custom component that listens to `quantic__selectvalue`, read `evt.detail.item` and find the value by its own fields: `value` for a facet value, `value` and `path` for a category facet value, `start` and `end` for a numeric or date range.

## Removals

### Quantic APIs and labels <!-- SFINT-7083 -->

| Removed                                                                                                                                                                                                                                                                                                                                                                                          | Replacement                                                                                                                                       |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| `result` on `c-quantic-result-action`                                                                                                                                                                                                                                                                                                                                                            | None. The property did nothing; remove `result={result}`.                                                                                         |
| The `label` fallback for `name` on `c-quantic-tab`                                                                                                                                                                                                                                                                                                                                               | Set `name` on every `c-quantic-tab`; a tab without it displays an error. To keep the same `originLevel2`, use the value of its `label`.           |
| `RecentQueryUtils.formatRecentQuery` from `c/quanticUtils`                                                                                                                                                                                                                                                                                                                                       | `getHeadlessBundle(engineId).HighlightUtils.highlightString()` from `c/quanticHeadlessLoader`                                                     |
| The internal `c-quantic-radio-buttons-group` component                                                                                                                                                                                                                                                                                                                                           | `lightning-radio-group` with `type="button"` for text options, or a `lightning-button-group` of `lightning-button-icon-stateful` for icon options |
| The `quantic_Previous`, `quantic_Next`, `quantic_Irrelevant`, `quantic_Inaccurate`, `quantic_OutOfDate`, `quantic_Harmful`, `quantic_Feedback`, `quantic_WhyGeneratedAnswerWasNotHelpful`, `quantic_ThisAnswerWasHelpful`, `quantic_ThisAnswerWasNotHelpful`, `quantic_ShowingResultsOf_zero`, `quantic_ShowingResultsOfWithQuery_zero` custom labels, and their French and Spanish translations | None. Define your own custom label if one of your components imports them.                                                                        |

### `@coveo/bueno`

#### CommonJS builds of `@coveo/bueno` <!-- KIT-3980 -->

`@coveo/bueno` ships only ES modules.

| Removed                                                                       | Replacement                                                                                                   |
| ----------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| The `require` export of `@coveo/bueno` and its CommonJS build                 | `import {Schema} from '@coveo/bueno'`, or `require('@coveo/bueno')` on Node.js 24, which loads the ES module  |
| The CommonJS and AMD branches of the CDN's `bueno.js`, which was a UMD bundle | The same file as a plain `<script>` that sets the `Bueno` global, or the CDN's `bueno.esm.js` as an ES module |

#### npm file name of `@coveo/bueno` <!-- KIT-6896 -->

The ES module of the npm package moves from `dist/bueno.esm.js` to `dist/bueno.js`. The `exports` field already listed `@coveo/bueno` as the only path you can import, so only code that loads the file by its path, such as a jsDelivr or unpkg URL to the npm package, is affected. The CDN files on `static.cloud.coveo.com`, `bueno.esm.js` and `bueno.js`, keep their names.

| Removed                                         | Replacement                                                                |
| ----------------------------------------------- | -------------------------------------------------------------------------- |
| The `dist/bueno.esm.js` file of the npm package | `import {Schema} from '@coveo/bueno'`, or the `dist/bueno.js` file by path |

### `@coveo/atomic-hosted-page`

#### npm file name of `@coveo/atomic-hosted-page` <!-- KIT-6896 -->

The ES module that defines the custom elements moves from `dist/atomic-hosted-page.esm.js` to `dist/atomic-hosted-page.js` in the npm package. The `@coveo/atomic-hosted-page/loader` entry point and the `unpkg` field point to the new file, so `defineCustomElements()` needs no change. The CDN files on `static.cloud.coveo.com`, such as `atomic-hosted-page/atomic-hosted-page.esm.js`, keep their names.

| Removed                                                                                                                          | Replacement                                                                                                                 |
| -------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| `@coveo/atomic-hosted-page/dist/atomic-hosted-page.esm.js`, and the same file through a jsDelivr or unpkg URL to the npm package | `defineCustomElements()` from `@coveo/atomic-hosted-page/loader`, or `@coveo/atomic-hosted-page/dist/atomic-hosted-page.js` |
| The `module`, `es2015` and `es2017` fields of its `package.json`                                                                 | None: bundlers read the `exports` field                                                                                     |

### `@coveo/quantic`

#### Quantic property renames <!-- SFINT-7078 -->

| Removed                                                                                    | Replacement                                   |
| ------------------------------------------------------------------------------------------ | --------------------------------------------- |
| `displayed-field` (`displayedField`) on `c-quantic-result-link`                            | `field`                                       |
| `title` on `c-quantic-refine-toggle`                                                       | `tooltip`                                     |
| `maximum-snippet-height` (`maximumSnippetHeight`) on `c-quantic-smart-snippet`             | `max-collapsed-height` (`maxCollapsedHeight`) |
| The `c/searchBoxStyle` CSS module                                                          | `c/quanticSearchBoxStyles`                    |
| The `quantic__citationhover` event fired by the internal `c-quantic-generated-answer-body` | `quantic__generatedanswercitationhover`       |

A `title` left on `c-quantic-refine-toggle` doesn't raise an error. It becomes the host element's global HTML `title` attribute, so the browser shows it as a tooltip over the whole component, filter modal included, while the toggle button falls back to the default "Sort & Filters" tooltip. Remove it, or rename it to `tooltip`.

### `@coveo/atomic-legacy`

| Removed                                              | Replacement                                                                                                                                                                                                                             |
| ---------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| The `@coveo/atomic-legacy` package <!-- KIT-4468 --> | None: it served only `@coveo/atomic`, which no longer depends on it. Instead of `resultContext` and `productContext` from its `item-decorators` entry point, import `fetchResultContext` and `fetchProductContext` from `@coveo/atomic` |

### `@coveo/auth`

#### CommonJS build of `@coveo/auth` <!-- KIT-6876 -->

`@coveo/auth` ships only ES modules, and its `exports` field now lists the only path you can import: `@coveo/auth`.

| Removed                                                                                                       | Replacement                                                                                                         |
| ------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| The CommonJS build, which was the `main` entry                                                                | `import {buildSamlClient} from '@coveo/auth'`, or `require('@coveo/auth')` on Node.js 24, which loads the ES module |
| Deep imports such as `@coveo/auth/dist/auth.js`, `@coveo/auth/dist/auth.esm.js` or `@coveo/auth/package.json` | `import {buildSamlClient} from '@coveo/auth'`                                                                       |
| The `module` and `browser` fields of its `package.json`                                                       | None: bundlers read the `exports` field                                                                             |

With `"module": "node16"` or `"node18"`, or `"nodenext"` before TypeScript 5.8, a static import of `@coveo/auth` in a CommonJS file fails type-checking with TS1479: use `"nodenext"` (TypeScript 5.8 or later), `"node20"` (TypeScript 5.9 or later) or a dynamic `import()`. `"module": "commonjs"` needs no change.

### `coveo.analytics`

| Removed                                                                                                                                                                                   | Replacement                                                                                                                                                                                     |
| ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| The CommonJS build `dist/library.cjs` <!-- KIT-6877 -->                                                                                                                                   | The package root, which `require()` loads on Node.js 24                                                                                                                                         |
| `dist/library.mjs`, `dist/library.js` and `dist/library.es.js` <!-- KIT-6877 -->                                                                                                          | The package root (`dist/library.js` is no longer exported)                                                                                                                                      |
| `dist/browser.mjs`, `dist/esm/history.mjs` and `dist/esm/storage.mjs` <!-- KIT-6899 -->                                                                                                   | `coveo.analytics/headless`, `coveo.analytics/history` and `coveo.analytics/storage`                                                                                                             |
| `dist/esm/cookieutils.mjs` and `dist/esm/detector.mjs` <!-- KIT-6899 -->                                                                                                                  | None: they're internal modules of `coveo.analytics/history` and `coveo.analytics/storage`                                                                                                       |
| `coveo.analytics/modules` <!-- KIT-6899 -->                                                                                                                                               | The package root, `coveo.analytics`, which also loads an ES module in bundlers; `coveo.analytics/headless` for the smaller build that browser bundlers loaded through `coveo.analytics/modules` |
| The `module` and `browser` fields, and every path outside the `exports` map, such as `coveo.analytics/src/...` <!-- KIT-6877 -->                                                          | The paths listed under "CommonJS build of `coveo.analytics`"                                                                                                                                    |
| `dist/react-native.es.js` and the `react-native/` folder <!-- KIT-6877 -->                                                                                                                | `coveo.analytics/react-native`, an `exports` entry that loads `dist/react-native.js`                                                                                                            |
| The `currentVisitorId` getter and setter of `CoveoAnalyticsClient` and the `AnalyticsClient` interface, and the `addElement` and `getHistory` methods of `HistoryStore` <!-- KIT-6949 --> | `getCurrentVisitorId()`, `setCurrentVisitorId()`, `addElementAsync()` and `getHistoryAsync()`, which return promises. See "Synchronous visitor ID and history methods"                          |

#### CommonJS build of `coveo.analytics` <!-- KIT-6877 -->

`coveo.analytics` ships only ES modules: `dist/library.cjs` is removed, the package declares `"type": "module"` and an `exports` map, and its ES module files end in `.js`. On Node.js 24, `import` and `require()` both load `dist/library.js` and return the same exports, and browser bundlers load the same file.

**Version released with UI-Kit 3**

```js
// CommonJS
const {CoveoAnalyticsClient} = require('coveo.analytics'); // dist/library.cjs
```

```js
// ES module
import {HistoryStore} from 'coveo.analytics/dist/esm/history.mjs';
```

**Version released with UI-Kit 4**

```js
// CommonJS
const {CoveoAnalyticsClient} = require('coveo.analytics'); // dist/library.js
```

```js
// ES module
import {CoveoAnalyticsClient} from 'coveo.analytics'; // dist/library.js
import {HistoryStore} from 'coveo.analytics/history';
```

Named imports and `require()` calls of the package root need no change on Node.js 24. The package has no default export, so replace `import analytics from 'coveo.analytics'` with `import * as analytics from 'coveo.analytics'` or named imports. TypeScript reports that default import (TS2613) with `node16`, `nodenext` or `bundler` resolution. With `node10` it type-checks, then fails when it runs, for example with "does not provide an export named 'default'". The package ships ES modules only: load it with `import`, or with `require()` on Node.js 24. Bundlers need no change to resolve the package root, but they now bundle the full library (`dist/library.js`) instead of the smaller build they got through the `module` field, about 15 kB to 22 kB gzipped for one named import: import `coveo.analytics/headless` to keep the smaller build. Only these paths resolve:

| Path                                                                       | Loads                                                                                                                                                                             |
| -------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `coveo.analytics`                                                          | `dist/library.js`                                                                                                                                                                 |
| `coveo.analytics/react-native`                                             | `dist/react-native.js`, the React Native build                                                                                                                                    |
| `coveo.analytics/headless`                                                 | A smaller build with `CoveoAnalyticsClient`, the search page, case assist and insight clients and their providers, and `history`, which Headless bundles (was `dist/browser.mjs`) |
| `coveo.analytics/history`, `coveo.analytics/storage`                       | The history store and storage modules (were `dist/esm/history.mjs` and `dist/esm/storage.mjs`)                                                                                    |
| `coveo.analytics/dist/coveoua.js`, `coveo.analytics/dist/coveoua.debug.js` | The UMD bundles, as CommonJS copies (`dist/coveoua.cjs`, `dist/coveoua.debug.cjs`)                                                                                                |
| `coveo.analytics/dist/coveoua.browser.js`                                  | The browser script                                                                                                                                                                |
| `coveo.analytics/dist/definitions/*`                                       | Type declarations, imported with their `.js` extension, such as `coveo.analytics/dist/definitions/searchPage/searchPageEvents.js`: paths without it no longer resolve             |
| `coveo.analytics/package.json`                                             | The package manifest                                                                                                                                                              |

The subpaths resolve only through `exports`: the `modules/` and `react-native/` folders that served tools ignoring `exports` are removed, so TypeScript projects need `moduleResolution` set to `node16`, `nodenext` or `bundler`, and React Native apps need Metro to read `exports`: it does by default from React Native 0.79, and earlier versions need `resolver.unstable_enablePackageExports`. The CDN files (`coveoua.js`, `coveoua.browser.js`, `coveoua.debug.js`) don't change. Browser bundlers used the `browser` field to load the `coveoua.browser.js` script for the package root; they now load `dist/library.js`, so `import 'coveo.analytics'` no longer defines `window.coveoua`: import `coveo.analytics/dist/coveoua.browser.js` or load the CDN snippet instead.

With `node16`, `nodenext` or `bundler` resolution, TypeScript types the package as ES modules, like its code. <!-- KIT-6128 --> With `"module": "node16"` or `"node18"`, or `"nodenext"` before TypeScript 5.8, a static import of `coveo.analytics` in a CommonJS file fails type-checking with TS1479: use `"nodenext"` (TypeScript 5.8 or later), `"node20"` (TypeScript 5.9 or later) or a dynamic `import()`. `"module": "commonjs"` and `"bundler"` resolution need no change.

#### Synchronous visitor ID and history methods <!-- KIT-6949 -->

The synchronous visitor ID and history methods, deprecated because they don't work in React Native, are removed: `coveo.analytics` reads and writes the visitor ID and the action history only through methods that return promises. `getCurrentVisitorId()` is now required on the `AnalyticsClient` interface, so a custom implementation of that interface must provide it.

**Version released with UI-Kit 3**

```js
import {CoveoAnalyticsClient} from 'coveo.analytics';
import {HistoryStore} from 'coveo.analytics/history';

const client = new CoveoAnalyticsClient({token, endpoint});
const visitorId = client.currentVisitorId;
client.currentVisitorId = 'my-visitor-id';

const store = new HistoryStore();
store.addElement({name: 'Query', value: 'shoes', time: JSON.stringify(new Date())});
const history = store.getHistory();
```

**Version released with UI-Kit 4**

```js
import {CoveoAnalyticsClient} from 'coveo.analytics';
import {HistoryStore} from 'coveo.analytics/history';

const client = new CoveoAnalyticsClient({token, endpoint});
const visitorId = await client.getCurrentVisitorId();
await client.setCurrentVisitorId('my-visitor-id');

const store = new HistoryStore();
await store.addElementAsync({name: 'Query', value: 'shoes', time: JSON.stringify(new Date())});
const history = await store.getHistoryAsync();
```

Replace each synchronous call with its async counterpart and `await` it. `getCurrentVisitorId()` creates and stores a visitor ID when none exists, as the `currentVisitorId` getter did.

### `@coveo/shopify`

#### npm file names of `@coveo/shopify` <!-- KIT-6896 -->

The ES modules of the npm package drop their `.esm.js` suffix, such as `dist/headless.esm.js`, which becomes `dist/headless.js`, and the unbundled files that TypeScript emitted next to them, such as `dist/utilities/index.js`, are no longer published. The `exports` field already listed every path you can import, so only code that loads a file by its path, such as a jsDelivr or unpkg URL to the npm package, is affected. The CDN files on `static.cloud.coveo.com`, such as `headless/commerce.esm.js`, keep their names.

| Removed                                                                | Replacement                                                                                 |
| ---------------------------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| The `.esm.js` files of the npm package, such as `dist/headless.esm.js` | The entry points of `exports`, such as `@coveo/shopify/headless`, or the `.js` file by path |
| The `module` field of its `package.json`                               | None: bundlers read the `exports` field                                                     |

### Quantic generated answer <!-- SFINT-5538 -->

| Removed                                                                                                                                          | Replacement                                                                                                                                                                                                                                                                                                         |
| ------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `with-toggle` on `c-quantic-generated-answer`                                                                                                    | None. The answer is always shown. To save space, set `collapsible`, which has no effect when the component has an `agent-id` and follow-up questions are enabled.                                                                                                                                                   |
| The `quantic_ShowGeneratedAnswer`, `quantic_GeneratedAnswerIsHidden`, `quantic_GeneratedAnswerOn` and `quantic_GeneratedAnswerOff` custom labels | None. Delete any override or translation of them in your org.                                                                                                                                                                                                                                                       |
| The internal `quanticGeneratedAnswerToggle` bundle                                                                                               | None. If you install Quantic with npm, delete the `quantic/lwc/quanticGeneratedAnswerToggle` folder from your project's package directory before you deploy. The installer adds and replaces files but doesn't delete removed bundles, and the leftover bundle imports the removed labels, so the deployment fails. |
