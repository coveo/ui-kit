# Upgrade from v3 to v4

[Atomic](https://docs.coveo.com/en/atomic/latest/) v4 removes the members that v3 deprecated. Most v3 deprecations log a warning that names the replacement, so you can find and fix your uses before you upgrade. The warnings go through the engine logger, or through `console` where the code can run without an engine, such as the loader, the autoloader, `atomic-focus-trap` and the `componentOnReady()` waits. Deprecated types and events, such as `JSX` and `atomic/dateInputApply`, log nothing.

> [!IMPORTANT]
>
> The following are breaking changes from Atomic v3 to v4.

## Requirements

<!-- TODO: KIT-6388 -->

The minimum versions that Atomic v4 requires will be listed here.

## Modified behaviors

<!-- TODO: KIT-6388 -->

Modified behaviors will be listed here.

## Removals

### Interface components

| Removed                                                                                                                            | Replacement                                                                                                                                                                                     |
| ---------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `scrollToTop()` on `atomic-search-interface` and `atomic-commerce-interface`                                                       | `scrollIntoView()` on the element that `scroll-container` selects <!-- decided 2026-10-31, not yet built -->                                                                                    |
| `store` and `registerFieldsToInclude()` on `atomic-insight-interface`                                                              | The `store` of the bindings that `initializeBindings` returns, and `loadFieldActions(engine).registerFieldsToInclude` from `@coveo/headless/insight` <!-- decided 2026-10-31, not yet built --> |
| The `updateLocale(language, country, currency)` form on `atomic-commerce-interface` and `atomic-commerce-recommendation-interface` | `updateLocale({language, country, currency})`, where each property is optional <!-- decided 2026-10-31, not yet built -->                                                                       |
| The `language` property and attribute on `atomic-commerce-interface` and `atomic-commerce-recommendation-interface`                | The `language` of the `context` in the engine configuration, then `updateLocale({language})` to change it <!-- decided 2026-11-24, not yet built -->                                            |

### Facets

| Removed                                                   | Replacement                                                                                                                      |
| --------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| `atomic-popover`                                          | `atomic-facet-popover`, which takes the same slotted facet and exposes the same parts <!-- decided 2026-10-31, not yet built --> |
| `atomic-commerce-timeframe-facet`                         | None: the Commerce API removes date range facets in June 2027 <!-- decided 2026-11-18, not yet built -->                         |
| The `atomic/dateInputApply` event of the timeframe facets | The `atomic-date-input-apply` event, which has the same detail <!-- decided 2026-12-02, not yet built -->                        |

### Search box suggestions

| Removed                                                              | Replacement                                                                               |
| -------------------------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| A Stencil `VNode` as the `content` of a `SearchBoxSuggestionElement` | An `Element`, as the built-in suggestions pass <!-- decided 2026-10-31, not yet built --> |
| `atomic-suggestion-renderer`                                         | None: it is internal to the search boxes <!-- decided 2026-10-31, not yet built -->       |

### Custom components

| Removed                                                                                                                                 | Replacement                                                                                                                                                                                                                                                                                                                                     |
| --------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `resultContext`                                                                                                                         | `fetchResultContext` from `@coveo/atomic`, which takes the same element and returns the same promise <!-- decided 2026-11-23, not yet built -->                                                                                                                                                                                                 |
| `productContext`                                                                                                                        | `fetchProductContext` from `@coveo/atomic`, which takes the same element and returns the same promise <!-- decided 2026-11-23, not yet built -->                                                                                                                                                                                                |
| `createStyleElement` and `createScriptElement` in the bindings of `atomic-search-interface`                                             | `document.createElement`, then set the `nonce` yourself <!-- decided 2026-12-02, not yet built -->                                                                                                                                                                                                                                              |
| Waiting for the `componentOnReady()` of Stencil elements in `initialize()`, in `updateComplete` and in the `atomic-format-*` components | None: Atomic's own components are all Lit. If one of your Stencil components must be ready before the interface's first request, await its `componentOnReady()` before you send that request. Add an `atomic-format-*` component to a Stencil parent once the parent's `componentOnReady()` resolves <!-- decided 2026-12-02, not yet built --> |

### Other components

| Removed             | Replacement                                                                                                                                         |
| ------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| `atomic-focus-trap` | The native `<dialog>` element opened with `showModal()`, or the `inert` attribute on the content to hide <!-- decided 2026-11-25, not yet built --> |

### Loader

| Removed                                                                                                               | Replacement                                                                                                                                                                |
| --------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| The Stencil loader arguments of `defineCustomElements`: `(window)`, `(window, options)` and `(window, options, root)` | `defineCustomElements(root)`, or `defineCustomElements()` to watch the whole page <!-- decided 2026-12-02, not yet built -->                                               |
| Loading the Atomic components in the shadow root of a Stencil element when it gets the `hydrated` class               | `defineCustomElements(shadowRoot)`, called with that element's shadow root in its `componentWillLoad()` or `componentDidLoad()` <!-- decided 2026-12-02, not yet built --> |

### Types

| Removed               | Replacement                                                                                    |
| --------------------- | ---------------------------------------------------------------------------------------------- |
| The `JSX` type export | `Components`, the same namespace under its own name <!-- decided 2026-12-02, not yet built --> |
