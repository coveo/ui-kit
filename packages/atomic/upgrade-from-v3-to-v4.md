# Upgrade from v3 to v4

[Atomic](https://docs.coveo.com/en/atomic/latest/) v4 removes the members that v3 deprecated. Each v3 deprecation logs a warning through the engine logger, which names the replacement, so you can find and fix your uses before you upgrade.

> [!IMPORTANT]
>
> The following are breaking changes from Atomic v3 to v4.

## Requirements

### Node.js 24 <!-- KIT-6387 -->

Atomic, Atomic React and Atomic Angular v4 require Node.js 24 and no longer support Node.js 20 or 22. Node.js 20 reached its end of life in April 2026, and Node.js 22 reaches it in April 2027, shortly after v4 ships.

**Atomic Version 3**

Node.js 20 (20.9.0 or later), 22 (22.11.0 or later) or 24 (24.11.0 or later).

**Atomic Version 4**

Node.js 24 (24.11.0 or later).

Run the build, the tests and any server-side code of your project on Node.js 24.11.0 or later.

### ECMAScript 2024 output <!-- KIT-6735 -->

Atomic, Atomic React and Atomic Angular v4 are compiled to ECMAScript 2024. The Atomic npm build moves from ES2021, so it now contains syntax such as class fields and class static blocks, which every browser in the [Coveo browser support policy](https://docs.coveo.com/en/oc2f2377/) runs. The Atomic CDN bundles, Atomic React and Atomic Angular move from ES2022: ES2024's only new syntax over ES2022 is hashbang (`#!`) lines (ES2023) and the RegExp `v` flag (ES2024), and Atomic uses neither. The Headless dependency moves to ES2024 too.

**Atomic Version 3**

npm build (`dist/esm` and `dist/cjs`): ES2021. CDN bundles, Atomic React and Atomic Angular: ES2022.

**Atomic Version 4**

ES2024 everywhere.

If your project parses or re-bundles Atomic, make sure that its tools accept ES2024. For example, webpack 4 can't parse class fields, so move to one of the bundlers that "`defineCustomElements` and esbuild" recommends. If you transpile `node_modules` for older browsers, make sure that your transpiler handles ES2024 syntax.

<!-- TODO: KIT-6388 -->

The other minimum versions that Atomic v4 requires will be listed here.

## Modified behaviors

<!-- TODO: KIT-6388 -->

Modified behaviors will be listed here.

### Components

#### `error` on Atomic components <!-- KIT-6755 -->

The `error` property of every Atomic component that can receive an error is now typed `Error | undefined`, where `undefined` means that the component has no error, and a change to it re-renders the component.

**Atomic Version 3**

```ts
const facet = document.querySelector('atomic-facet')!;
console.error(facet.error.message);
```

**Atomic Version 4**

```ts
const facet = document.querySelector('atomic-facet')!;
if (facet.error) {
  console.error(facet.error.message);
}
```

Check that `error` is defined before you read it, and compare it with `undefined` rather than `null`.

#### Component errors that used to be swallowed <!-- KIT-6756 -->

These components received errors without displaying them, so an invalid configuration went unnoticed. They now replace their content with the error box and log the error, like the other Atomic components:

- `atomic-insight-result`
- `atomic-insight-result-quickview-action`
- `atomic-insight-user-actions-session`
- `atomic-insight-user-actions-timeline`
- `atomic-ipx-tab`
- `atomic-quickview`
- `atomic-recs-result`
- `atomic-result`

`atomic-tab-manager` now replaces its tab bar with the error box when an `atomic-tab` child is invalid, for example when its `label` is missing or empty, and an `atomic-sort-expression` placed outside an `atomic-sort-dropdown` now sets its `error` property. The timeframe facets are ready to display the error of an invalid `atomic-timeframe` child, which will show once `atomic-timeframe` validation becomes fatal.

**Atomic Version 3**

```html
<!-- Renders the quickview button and ignores the invalid sandbox. -->
<atomic-quickview sandbox="allow-scripts"></atomic-quickview>
```

**Atomic Version 4**

```html
<!-- Without allow-same-origin, the component shows the error box. -->
<atomic-quickview sandbox="allow-scripts allow-same-origin"></atomic-quickview>
```

The error logged to the console tells you what to fix.

#### Component errors shown once the interface initializes <!-- KIT-6756 -->

These components displayed their error as soon as they received it, even before their interface initialized. Like the other Atomic components, they now display it once the interface initializes, and render nothing before that:

- `atomic-commerce-query-error`
- `atomic-commerce-refine-toggle`
- `atomic-commerce-sort-dropdown`
- `atomic-generated-answer-feedback-modal`
- `atomic-insight-full-search-button`
- `atomic-insight-generate-answer-button`
- `atomic-insight-query-error`
- `atomic-insight-refine-toggle`
- `atomic-insight-result-action`
- `atomic-insight-result-attach-to-case-action`
- `atomic-insight-result-attach-to-case-indicator`
- `atomic-insight-result-children`
- `atomic-insight-search-box`
- `atomic-insight-smart-snippet`
- `atomic-insight-smart-snippet-feedback-modal`
- `atomic-insight-smart-snippet-suggestions`
- `atomic-insight-tab`
- `atomic-insight-user-actions-modal`
- `atomic-insight-user-actions-toggle`
- `atomic-ipx-refine-toggle`
- `atomic-product-description`
- `atomic-product-numeric-field-value`
- `atomic-product-price`
- `atomic-query-error`
- `atomic-recs-error`
- `atomic-refine-toggle`
- `atomic-result-badge`
- `atomic-result-children`
- `atomic-segmented-facet-scrollable`
- `atomic-smart-snippet-collapse-wrapper`
- `atomic-smart-snippet-expandable-answer`
- `atomic-smart-snippet-feedback-modal`
- `atomic-smart-snippet-source`
- `atomic-smart-snippet-suggestions`
- `atomic-sort-dropdown`

If a test waits for the error box of one of these components, initialize the interface first.

#### Stringified SVG in icon properties <!-- KIT-6744 -->

The icon properties accept only a URL that starts with `http://`, `https://`, `./`, `../` or a single `/`, a `data:image/svg+xml` URL, or an `assets://` value. Any other value, such as a stringified SVG, is ignored and logs an error: `atomic-icon` renders nothing, and the other components display their default icon, if they have one. This applies to the `icon` property of `atomic-icon`, `atomic-insight-result-action`, `atomic-notifications`, `atomic-product-rating`, `atomic-rating-facet`, `atomic-rating-range-facet`, `atomic-result-badge`, `atomic-result-rating` and the search box suggestion components, to `previous-button-icon` and `next-button-icon` on `atomic-pager` and `atomic-commerce-pager`, and to `closeicon` and `openicon` on `atomic-ipx-button`. When you don't set one of these properties, it stays `undefined` and the host has no icon attribute, instead of holding the built-in SVG.

**Atomic Version 3**

```html
<atomic-rating-facet
  field="snrating"
  icon='<svg viewBox="0 0 24 24"><path d="M12 2l3 7h7l-5.5 4.5 2 7.5-6.5-4.5-6.5 4.5 2-7.5L2 9h7z"/></svg>'
></atomic-rating-facet>
<atomic-icon
  icon='<svg viewBox="0 0 24 24"><path d="M12 2l3 7h7l-5.5 4.5 2 7.5-6.5-4.5-6.5 4.5 2-7.5L2 9h7z"/></svg>'
></atomic-icon>
```

**Atomic Version 4**

```html
<atomic-rating-facet field="snrating">
  <svg slot="icon" viewBox="0 0 24 24">
    <path d="M12 2l3 7h7l-5.5 4.5 2 7.5-6.5-4.5-6.5 4.5 2-7.5L2 9h7z" />
  </svg>
</atomic-rating-facet>
<atomic-icon>
  <svg viewBox="0 0 24 24">
    <path d="M12 2l3 7h7l-5.5 4.5 2 7.5-6.5-4.5-6.5 4.5 2-7.5L2 9h7z" />
  </svg>
</atomic-icon>
```

Pass the SVG as a child `<svg>` instead: a plain child of `atomic-icon`, and an `<svg slot="...">` child of the other components, where the slot is named `icon`, `previous-button-icon`, `next-button-icon`, `close-icon` or `open-icon` after the property it replaces. URLs and `assets://` values work as before. Atomic sanitized a stringified SVG, but it doesn't sanitize the `<svg>` children that you add to the page: sanitize SVG that comes from an untrusted source, such as a CMS, before you add it.

#### Boolean attributes set to `"false"` <!-- KIT-4412 -->

Boolean attributes now follow the [HTML standard](https://html.spec.whatwg.org/#boolean-attributes): the attribute's presence turns the option on, whatever its value, and its absence leaves it off. In v3, Atomic read `="false"` as off.

**Atomic Version 3**

```html
<atomic-search-box disable-search="false"></atomic-search-box>
<atomic-facet field="author" is-collapsed="false"></atomic-facet>
```

**Atomic Version 4**

```html
<atomic-search-box></atomic-search-box>

<atomic-facet field="author"></atomic-facet>
```

Remove a boolean attribute to turn its option off. If you build the attribute in a template, bind it as a boolean, as with `?disable-search=${isDisabled}` in Lit, or set the property instead. Properties set through the React and Angular wrappers, such as `[isCollapsed]="false"` or `isCollapsed={false}`, aren't affected. Kebab-case attributes in an Angular template or in JSX follow the HTML rule above.

`stop-propagation` on the result and product components is the exception: without it, the links still stop click propagation. To let them bubble, set the `stopPropagation` property to `false`.

### Entry points

#### `defineCustomElements` and esbuild <!-- KIT-6719, KIT-6865 -->

`@coveo/atomic` now also exports `defineCustomElements`, so that one entry point holds the whole API. `@coveo/atomic/loader` still exports it.

**Atomic Version 3**

```ts
import {initializeBindings} from '@coveo/atomic';
import {defineCustomElements} from '@coveo/atomic/loader';
```

**Atomic Version 4**

```ts
import {defineCustomElements, initializeBindings} from '@coveo/atomic';
```

`defineCustomElements` holds one dynamic `import()` per Atomic component. When esbuild splits code into several files, it keeps the file behind every `import()`, even when your app never calls the function ([esbuild issue 3252](https://github.com/evanw/esbuild/issues/3252)). Atomic Angular and Atomic React import those same files, and once esbuild keeps a file, it keeps their import of it too, so the page loads and registers components it doesn't use. On a small Angular page built with Angular CLI's default builder, which runs esbuild, importing a value from `@coveo/atomic`, such as `initializeBindings` in a custom component, takes the JavaScript from 1.20 MB to 2.59 MB and the registered components from 26 to 203. In an app without a wrapper, the same import registers no extra component: the page loads about 0.1 MB more, split into many more files. Type-only imports aren't affected, and neither is Atomic loaded from the CDN.

Build your app with a bundler that drops the unused imports:

- **Angular apps:** Nx's Angular Rspack builder (`@nx/angular-rspack`), which requires Angular 20 or later and which Nx still labels experimental. If you keep Angular CLI's default builder (`@angular/build:application`), import only types from `@coveo/atomic`. Don't switch to Angular's webpack-based `browser` builder, which Angular CLI deprecates.
- **React apps and apps without a wrapper:** Vite or Rsbuild.

#### `defineCustomElements` arguments <!-- KIT-6386 -->

`defineCustomElements` takes the root to watch as its only argument, and no longer accepts the Stencil loader arguments `(window, options, root)`.

**Atomic Version 3**

```ts
import {defineCustomElements} from '@coveo/atomic/loader';

defineCustomElements(window);
```

**Atomic Version 4**

```ts
import {defineCustomElements} from '@coveo/atomic/loader';

defineCustomElements();
```

Call it without arguments or with `document` to watch the whole page, or pass the element, shadow root or document fragment to watch. Atomic no longer finds its components in the shadow root of a Stencil element through the element's `hydrated` class: pass that shadow root to `defineCustomElements` instead.

### Search box suggestions

#### Content of a search box suggestion <!-- KIT-4468 -->

The search boxes render the `content` of a suggestion only when it is an `Element`, so they no longer load the Stencil runtime. They leave out a suggestion whose `content` is anything else, such as Stencil JSX, and log a warning.

**Atomic Version 3**

```tsx
renderItems: () => items.map((item) => ({key: item, query: item, content: <span>{item}</span>})),
```

**Atomic Version 4**

```ts
renderItems: () =>
  items.map((item) => {
    const content = document.createElement('span');
    content.textContent = item;
    return {key: item, query: item, content};
  }),
```

Create the `content` of each suggestion as an `Element`, for example with `document.createElement`.

## Removals

### Interface components

| Removed                                                                                                                            | Replacement                                                                                                                                                                                     |
| ---------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `scrollToTop()` on `atomic-search-interface` and its Angular wrapper <!-- KIT-6864 -->                                             | `scrollIntoView()` on the element that `scroll-container` selects. The pager, results-per-page and external components still scroll to it on their own                                          |
| `scrollToTop()` on `atomic-commerce-interface` and its Angular wrapper <!-- KIT-4991 -->                                           | `scrollIntoView()` on the element that `scroll-container` selects. The pager and products-per-page components still scroll to it on their own                                                   |
| `store` and `registerFieldsToInclude()` on `atomic-insight-interface`                                                              | The `store` of the bindings that `initializeBindings` returns, and `loadFieldActions(engine).registerFieldsToInclude` from `@coveo/headless/insight` <!-- decided 2026-10-31, not yet built --> |
| The `updateLocale(language, country, currency)` form on `atomic-commerce-interface` and `atomic-commerce-recommendation-interface` | `updateLocale({language, country, currency})`, where each property is optional <!-- decided 2026-10-31, not yet built -->                                                                       |
| The `language` property and attribute on `atomic-commerce-interface` and `atomic-commerce-recommendation-interface`                | The `language` of the `context` in the engine configuration, then `updateLocale({language})` to change it <!-- decided 2026-11-24, not yet built -->                                            |
| `error` on `atomic-commerce-recommendation-interface` <!-- KIT-6756 -->                                                            | None: nothing sets it, so it never holds an error                                                                                                                                               |
| `error` on `atomic-search-layout`, `atomic-insight-layout` and `atomic-commerce-layout` <!-- KIT-6756 -->                          | None: nothing sets it, so it never holds an error                                                                                                                                               |

### Boolean attributes that default to `true` <!-- KIT-4412 -->

Every Atomic boolean attribute now follows the HTML standard: it's off when absent and on when present, whatever its value. The options that were on by default stay on, but you now turn them off with an attribute that v3 already supports. The exception is `stop-propagation` on `atomic-result`, `atomic-insight-result`, `atomic-recs-result` and `atomic-product`: when it's absent, the links inside still stop the click event from propagating, as in v3. In React and Angular, use the camel-case property of the replacement, such as `disableClearFilters`, except for `no-highlight`, whose property is `disableHighlight`. A leftover `analytics="false"` or `reflect-state-in-url="false"` no longer does anything, so analytics or URL reflection turns back on: replace it with `disable-analytics` or `disable-state-reflection-in-url`.

| Removed                                                                                                                                                                                                                                                                                                            | Replacement                                                                                           |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------- |
| `analytics` on `atomic-search-interface`, `atomic-insight-interface`, `atomic-recs-interface`, `atomic-commerce-interface` and `atomic-commerce-recommendation-interface`                                                                                                                                          | `disable-analytics`                                                                                   |
| `reflect-state-in-url` on `atomic-search-interface` and `atomic-commerce-interface`                                                                                                                                                                                                                                | `disable-state-reflection-in-url`                                                                     |
| `enable-relevance-inspector` on `atomic-search-interface`                                                                                                                                                                                                                                                          | `disable-relevance-inspector`                                                                         |
| `clear-filters` on `atomic-search-box` and `atomic-commerce-search-box`                                                                                                                                                                                                                                            | `disable-clear-filters`                                                                               |
| `with-search` on `atomic-facet` and `atomic-color-facet`                                                                                                                                                                                                                                                           | `disable-facet-search`. `atomic-category-facet` keeps `with-search`, which was already off by default |
| `filter-facet-count` on `atomic-facet`, `atomic-color-facet`, `atomic-category-facet`, `atomic-numeric-facet`, `atomic-timeframe-facet`, `atomic-segmented-facet`, `atomic-rating-facet`, `atomic-rating-range-facet`, `atomic-insight-facet`, `atomic-insight-numeric-facet` and `atomic-insight-timeframe-facet` | `disable-facet-count-filtering`                                                                       |
| `filter-by-base-path` on `atomic-category-facet`                                                                                                                                                                                                                                                                   | `disable-base-path-filtering`                                                                         |
| `automatically-correct-query` on `atomic-did-you-mean`                                                                                                                                                                                                                                                             | `disable-automatic-query-correction`                                                                  |
| `sanitize` on `atomic-html` and `atomic-result-html`                                                                                                                                                                                                                                                               | `disable-sanitization`                                                                                |
| `should-highlight` on `atomic-result-text` and `atomic-product-text`                                                                                                                                                                                                                                               | `no-highlight` (`disableHighlight` in React and Angular)                                              |
| `enable-cancel-last-action` on `atomic-no-results`                                                                                                                                                                                                                                                                 | `hide-cancel-last-action`                                                                             |
| `should-hide-self` on `atomic-focus-trap`                                                                                                                                                                                                                                                                          | `disable-hide-self`                                                                                   |

On v4, the removed `analytics` attribute and property are ignored, so a page that still sets `analytics="false"`, or drives consent with the `analytics` property, sends analytics with no warning. Invert the value when you move to `disableAnalytics`:

```js
// Atomic Version 3
searchInterface.analytics = consentGiven;
// Atomic Version 4
searchInterface.disableAnalytics = !consentGiven;
```

### Facets

| Removed                                                                     | Replacement                                                                                                                                                                         |
| --------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `atomic-popover`                                                            | `atomic-facet-popover`, which takes the same slotted facet and exposes the same parts <!-- decided 2026-10-31, not yet built -->                                                    |
| `atomic-commerce-timeframe-facet` <!-- KIT-6654 -->                         | None: the Commerce API removes date range facets in June 2027. Remove the date range facets from your commerce facet configuration, and any code that uses or styles this component |
| The `atomic/dateInputApply` event of the timeframe facets <!-- KIT-6386 --> | The `atomic-date-input-apply` event, which has the same detail                                                                                                                      |

### Search box suggestions

| Removed                                                                                | Replacement                                                 |
| -------------------------------------------------------------------------------------- | ----------------------------------------------------------- |
| A Stencil `VNode` as the `content` of a `SearchBoxSuggestionElement` <!-- KIT-4468 --> | An `Element`, as "Content of a search box suggestion" shows |
| `atomic-suggestion-renderer` <!-- KIT-4468 -->                                         | None: it is internal to the search boxes                    |

### Custom components

| Removed                                                                                                                                                   | Replacement                                                                                                                                                                                                                                                                                          |
| --------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `resultContext` <!-- KIT-6866 -->                                                                                                                         | `fetchResultContext` from `@coveo/atomic`, which takes the same element and returns the same promise                                                                                                                                                                                                 |
| `productContext` <!-- KIT-6866 -->                                                                                                                        | `fetchProductContext` from `@coveo/atomic`, which takes the same element and returns the same promise                                                                                                                                                                                                |
| `createStyleElement` and `createScriptElement` in the bindings of `atomic-search-interface` <!-- KIT-6386 -->                                             | `document.createElement`, then set the `nonce` yourself                                                                                                                                                                                                                                              |
| Waiting for the `componentOnReady()` of Stencil elements in `initialize()`, in `updateComplete` and in the `atomic-format-*` components <!-- KIT-6386 --> | None: Atomic's own components are all Lit. If one of your Stencil components must be ready before the interface's first request, await its `componentOnReady()` before you send that request. Add an `atomic-format-*` component to a Stencil parent once the parent's `componentOnReady()` resolves |
| The `@stencil/core` dependency of `@coveo/atomic` <!-- KIT-6386 -->                                                                                       | None: Atomic and its types no longer use it. If your project builds Stencil components, add `@stencil/core` to its own dependencies                                                                                                                                                                  |

### Loader

| Removed                                                                                                                                 | Replacement                                                                                                                    |
| --------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| The Stencil loader arguments of `defineCustomElements`: `(window)`, `(window, options)` and `(window, options, root)` <!-- KIT-6386 --> | `defineCustomElements(root)`, or `defineCustomElements()` to watch the whole page, as "`defineCustomElements` arguments" shows |
| Loading the Atomic components in the shadow root of a Stencil element when it gets the `hydrated` class <!-- KIT-6386 -->               | `defineCustomElements(shadowRoot)`, called with that element's shadow root                                                     |
| `applyPolyfills` and `setNonce` <!-- KIT-6866 -->                                                                                       | None: neither does anything in v3, where `applyPolyfills` throws and `setNonce` only logs a warning. Delete the calls          |

### Types

| Removed                                 | Replacement                                         |
| --------------------------------------- | --------------------------------------------------- |
| The `JSX` type export <!-- KIT-6386 --> | `Components`, the same namespace under its own name |

### Atomic Angular

| Removed                                                                    | Replacement                                                                                                                                                                                                                                                                                                                                                  |
| -------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| The `@coveo/headless` exports of `@coveo/atomic-angular` <!-- KIT-6165 --> | The same exports from `@coveo/headless`, for example `import type {Result} from '@coveo/headless';`, as Atomic React already requires. Add `@coveo/headless` to your app's dependencies if it isn't there yet, since a package manager with a strict layout, such as pnpm, doesn't make Atomic Angular's peer dependency available to your app's own imports |
