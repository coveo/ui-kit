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

`atomic-tab-manager` now replaces its tab bar with the error box when an `atomic-tab` child is invalid, for example when its `label` is missing or empty, and an `atomic-sort-expression` placed outside an `atomic-sort-dropdown` now sets its `error` property. The timeframe facets display the error of an invalid `atomic-timeframe` child.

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

#### Errors on hidden facets and empty components <!-- KIT-6801 -->

These components hide themselves in some states: a facet with no values or disabled by an unmet `depends-on`, an empty breadbox, notification area or "did you mean" message, a closed refine modal, or a field condition whose conditions are not met. They used to stay hidden even when they had an error, so their error box never showed and the error only reached the console. They now stay visible while they have an error, and show the error box:

- `atomic-breadbox`
- `atomic-category-facet`
- `atomic-color-facet`
- `atomic-did-you-mean`
- `atomic-facet`
- `atomic-field-condition`
- `atomic-insight-facet`
- `atomic-insight-numeric-facet`
- `atomic-insight-timeframe-facet`
- `atomic-notifications`
- `atomic-numeric-facet`
- `atomic-product-field-condition`
- `atomic-rating-facet`
- `atomic-rating-range-facet`
- `atomic-refine-modal`
- `atomic-timeframe-facet`

A closed `atomic-refine-modal` with an error shows its box where the modal sits, right before `atomic-refine-toggle`. This happens on desktop too, where the search layout hides the toggle.

Two cases still hide the error box:

- When a query returns no results at all, the search layout hides the whole facet column.
- A facet inside `atomic-facet-popover` stays hidden when it has no values, because the popover renders nothing then.

A misconfigured component that used to be invisible in v3 can show an error box on your page in v4.

**Atomic Version 3**

```html
<!-- heading-level must be between 0 and 6. On a query that returns no author values, the facet stays hidden and only the console shows the error. -->
<atomic-facet field="author" heading-level="7"></atomic-facet>
```

**Atomic Version 4**

```html
<!-- The invalid facet shows the error box on every query that returns results, so remove heading-level or set a valid value. -->
<atomic-facet field="author"></atomic-facet>
```

Before you upgrade, check the console of each page for Atomic errors and fix them.

`atomic-field-condition` and `atomic-product-field-condition` no longer set the `hidden` attribute when their conditions are not met. They now use the `empty` custom state, like the other components in the list above. If your CSS or tests select them with `[hidden]`, select `:state(empty)` instead.

#### Invalid component properties <!-- KIT-6802 -->

An invalid property value now sets the component's `error` and shows the error box, on every Atomic component. For a property that only Atomic checks, these components used to log a `Prop validation failed` warning and keep rendering. Which properties Atomic checks differs by component: `heading-level`, for example, is checked on `atomic-category-facet` but not on `atomic-insight-facet` or `atomic-rating-range-facet`. The affected components are:

- `atomic-automatic-facet-generator`
- `atomic-category-facet`
- `atomic-color-facet`
- `atomic-did-you-mean`
- `atomic-generated-answer`
- `atomic-insight-facet`
- `atomic-insight-generated-answer`
- `atomic-insight-smart-snippet-suggestions`
- `atomic-insight-timeframe-facet`
- `atomic-insight-user-actions-timeline`
- `atomic-insight-user-actions-toggle`
- `atomic-ipx-recs-list`
- `atomic-notifications`
- `atomic-rating-facet`
- `atomic-rating-range-facet`
- `atomic-recs-list`
- `atomic-result-date`
- `atomic-result-image`
- `atomic-result-list`
- `atomic-result-rating`
- `atomic-smart-snippet-suggestions`
- `atomic-sort-expression`, whose error box shows inside `atomic-sort-dropdown`
- `atomic-timeframe`, whose error the parent timeframe facet shows
- `atomic-timeframe-facet`

**Atomic Version 3**

```html
<!-- Logs a warning and renders the facet. -->
<atomic-category-facet field="geographicalhierarchy" heading-level="7"></atomic-category-facet>
```

**Atomic Version 4**

```html
<!-- An invalid value shows the error box, so set a valid one. -->
<atomic-category-facet field="geographicalhierarchy" heading-level="3"></atomic-category-facet>
```

Before you upgrade, fix each `Prop validation failed` warning that v3 logs: the warning names the component and the property.

### Entry points

#### `defineCustomElements` and esbuild <!-- KIT-6719 -->

<!-- decided 2026-11-23, not yet built -->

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

## Removals

### Interface components

| Removed                                                                                                                            | Replacement                                                                                                                                                                                     |
| ---------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `scrollToTop()` on `atomic-search-interface` and `atomic-commerce-interface`                                                       | `scrollIntoView()` on the element that `scroll-container` selects <!-- decided 2026-10-31, not yet built -->                                                                                    |
| `store` and `registerFieldsToInclude()` on `atomic-insight-interface`                                                              | The `store` of the bindings that `initializeBindings` returns, and `loadFieldActions(engine).registerFieldsToInclude` from `@coveo/headless/insight` <!-- decided 2026-10-31, not yet built --> |
| The `updateLocale(language, country, currency)` form on `atomic-commerce-interface` and `atomic-commerce-recommendation-interface` | `updateLocale({language, country, currency})`, where each property is optional <!-- decided 2026-10-31, not yet built -->                                                                       |
| The `language` property and attribute on `atomic-commerce-interface` and `atomic-commerce-recommendation-interface`                | The `language` of the `context` in the engine configuration, then `updateLocale({language})` to change it <!-- decided 2026-11-24, not yet built -->                                            |
| `error` on `atomic-commerce-recommendation-interface` <!-- KIT-6756 -->                                                            | None: nothing sets it, so it never holds an error                                                                                                                                               |
| `error` on `atomic-search-layout`, `atomic-insight-layout` and `atomic-commerce-layout` <!-- KIT-6756 -->                          | None: nothing sets it, so it never holds an error                                                                                                                                               |

### Facets

| Removed                           | Replacement                                                                                                                      |
| --------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| `atomic-popover`                  | `atomic-facet-popover`, which takes the same slotted facet and exposes the same parts <!-- decided 2026-10-31, not yet built --> |
| `atomic-commerce-timeframe-facet` | None: the Commerce API removes date range facets in June 2027 <!-- decided 2026-11-18, not yet built -->                         |

### Search box suggestions

| Removed                                                              | Replacement                                                                               |
| -------------------------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| A Stencil `VNode` as the `content` of a `SearchBoxSuggestionElement` | An `Element`, as the built-in suggestions pass <!-- decided 2026-10-31, not yet built --> |
| `atomic-suggestion-renderer`                                         | None: it is internal to the search boxes <!-- decided 2026-10-31, not yet built -->       |

### Custom components

| Removed          | Replacement                                                                                                                                      |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| `resultContext`  | `fetchResultContext` from `@coveo/atomic`, which takes the same element and returns the same promise <!-- decided 2026-11-23, not yet built -->  |
| `productContext` | `fetchProductContext` from `@coveo/atomic`, which takes the same element and returns the same promise <!-- decided 2026-11-23, not yet built --> |
