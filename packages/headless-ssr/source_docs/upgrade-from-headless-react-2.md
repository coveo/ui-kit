---
title: Headless React 2.x to Headless SSR v4
group: Guides
category: Upgrade
slug: upgrade/headless-react-2
---

# Upgrade from Headless React 2.x

`@coveo/headless-react` is retired: it has no v4 version, and its 2.x releases, which go with Headless v3, stay on npm, deprecated. Its React bindings of server-side rendering move to `@coveo/headless-ssr`, which Coveo releases with the same version number as [Headless](https://docs.coveo.com/en/lcdf0493/).
This guide covers the move from `@coveo/headless-react` 2.x to `@coveo/headless-ssr` v4.
The engine definition, `fetchStaticState()` and `hydrateStaticState()` changes are in the [Headless upgrade guide](https://docs.coveo.com/en/headless/latest/reference/documents/upgrade/v3-to-v4.html).

> [!IMPORTANT]
>
> The following are breaking changes from Headless v3 to v4.

## Requirements

### Node.js 24 <!-- KIT-6387 -->

`@coveo/headless-ssr` requires Node.js 24 and no longer supports Node.js 20 or 22. Node.js 20 reached its end of life in April 2026, and Node.js 22 reaches it in April 2027, shortly after v4 ships.

**Headless Version 3**

Node.js 20 (20.9.0 or later), 22 (22.11.0 or later) or 24 (24.11.0 or later).

**Headless Version 4**

Node.js 24 (24.11.0 or later).

Run your server-side rendering server, your build and your tests on Node.js 24.11.0 or later.

### ECMAScript 2024 output <!-- KIT-6735 -->

`@coveo/headless-ssr` is compiled to ECMAScript 2024, where `@coveo/headless-react` 2.x was compiled to ES2022. ES2024's only new syntax over ES2022 is hashbang (`#!`) lines (ES2023) and the RegExp `v` flag (ES2024), and `@coveo/headless-ssr` uses neither. Headless moves to ES2024 too: see "ECMAScript 2024 output" in the [Headless upgrade guide](https://docs.coveo.com/en/headless/latest/reference/documents/upgrade/v3-to-v4.html).

**Headless Version 3**

ES2022.

**Headless Version 4**

ES2024.

If your project parses or re-bundles `@coveo/headless-ssr`, make sure that its tools accept ES2024. For example, webpack 4 can't parse class fields, so upgrade to webpack 5. If you transpile `node_modules` for older browsers, make sure that your transpiler handles ES2024 syntax.

### React 19 <!-- KIT-6127 -->

The React bindings of `@coveo/headless-ssr` require React 19 and no longer support React 18, which hasn't had a release since April 2024. Its optional `react` and `@types/react` peers declare `^19`. React DOM isn't a peer of `@coveo/headless-ssr`, but your app's `react-dom` must match React 19.

**Headless Version 3**

React 18 or 19.

**Headless Version 4**

React 19.

Upgrade React and React DOM to 19 with the [React 19 upgrade guide](https://react.dev/blog/2024/04/25/react-19-upgrade-guide) before you move to `@coveo/headless-ssr`.

### TypeScript 6 <!-- KIT-6127 -->

Headless v4 requires TypeScript 6 when your project uses TypeScript, and no longer supports TypeScript 5. See "TypeScript 6" in the [Headless upgrade guide](https://docs.coveo.com/en/headless/latest/reference/documents/upgrade/v3-to-v4.html).

## Modified behaviors

<!-- TODO: KIT-6388 -->

Modified behaviors outside server-side rendering will be listed here.

### Server-side rendering

The React bindings of server-side rendering move out of `@coveo/headless-react` into the `@coveo/headless-ssr` package, and their API is new.
`defineSearchEngine()` and `defineCommerceEngine()` return engine definitions and hooks, and `buildProviderWithDefinition()` builds the provider that renders the static state and hydrates it.

| Topic                         | Headless v3                                                                                                                             | Headless v4                                                                                           |
| ----------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| `defineSearchEngine()` result | One object with `fetchStaticState`, `hydrateStaticState`, `StaticStateProvider`, `HydratedStateProvider`, `useEngine` and `controllers` | `searchEngineDefinition`, `standaloneEngineDefinition`, `useEngine`, `useHydration` and `controllers` |
| Search provider               | Hand-written: `hydrateStaticState()` in an effect, then `StaticStateProvider` or `HydratedStateProvider`                                | `buildProviderWithDefinition(definition)`                                                             |
| Provider props                | `staticState`, `navigatorContext` and `accessToken`                                                                                     | `staticState` and `onHydrationError`                                                                  |
| Hydration status              | `methods === undefined`                                                                                                                 | `useHydration()`                                                                                      |
| Recommendations               | `recommendationEngineDefinition` with a nested provider                                                                                 | The `recommendations` option and the page's provider                                                  |
| Context hooks                 | `useContext`                                                                                                                            | `useCommerceContext` on the commerce definitions, `useSearchContext` on the search definitions        |

#### Sub-package paths <!-- KIT-6941 -->

The `@coveo/headless-react/ssr` and `@coveo/headless-react/ssr-commerce` entry points of `@coveo/headless-react` 2.x are removed. The React bindings move to the `@coveo/headless-ssr` package, which Coveo releases with the same version number as Headless: import them from `@coveo/headless-ssr/react` for search and from `@coveo/headless-ssr/react/commerce` for commerce.

**Headless Version 3**

```ts
import {defineSearchEngine} from '@coveo/headless-react/ssr';

const engineDefinition = defineSearchEngine(config);

export const {
  fetchStaticState,
  hydrateStaticState,
  StaticStateProvider,
  HydratedStateProvider,
  setNavigatorContextProvider,
} = engineDefinition;

export const {
  useResultList,
  useSearchBox,
  useTabManager,
  useAuthorFacet,
  useSearchParameterManager,
} = engineDefinition.controllers;
```

**Headless Version 4**

```ts
import {defineSearchEngine} from '@coveo/headless-ssr/react';

export const {
  searchEngineDefinition,
  standaloneEngineDefinition,
  useEngine,
  useHydration,
  controllers: {useResultList, useSearchBox, useTabManager, useAuthorFacet, useParameterManager},
} = defineSearchEngine(config);
```

Each controller of the definition still yields a `use<Name>` hook, and `useParameterManager` comes from the `parameterManager` controller that every search definition includes.

In your dependencies, replace `@coveo/headless-react` with `@coveo/headless-ssr`, at the version of `@coveo/headless`. `@coveo/headless-ssr` ships ES modules only, with no CommonJS build.

#### Providers

`buildProviderWithDefinition()` replaces `StaticStateProvider`, `HydratedStateProvider` and the provider you wrote to hydrate the static state.
Its type parameters are now the static and hydrated states, inferred from the definition: drop explicit type arguments such as `buildProviderWithDefinition<typeof controllers, SolutionType.listing>(definition)`.

**Headless Version 3**

```tsx
'use client';

export function SearchPageProvider({
  staticState,
  navigatorContext,
  children,
}: PropsWithChildren<{staticState: SearchStaticState; navigatorContext: NavigatorContext}>) {
  const [hydratedState, setHydratedState] = useState<SearchHydratedState | undefined>(undefined);

  setNavigatorContextProvider(() => navigatorContext);

  useEffect(() => {
    const {searchParameterManager, context} = staticState.controllers;
    hydrateStaticState({
      searchAction: staticState.searchAction,
      controllers: {
        context: {initialState: context.state},
        searchParameterManager: {initialState: searchParameterManager.state},
      },
    }).then(({engine, controllers}) => setHydratedState({engine, controllers}));
  }, [staticState]);

  if (hydratedState) {
    return (
      <HydratedStateProvider engine={hydratedState.engine} controllers={hydratedState.controllers}>
        {children}
      </HydratedStateProvider>
    );
  }
  return (
    <StaticStateProvider controllers={staticState.controllers}>{children}</StaticStateProvider>
  );
}
```

**Headless Version 4**

```tsx
'use client';

import {buildProviderWithDefinition} from '@coveo/headless-ssr/react';
import {searchEngineDefinition, standaloneEngineDefinition} from '../lib/engine';

export const SearchProvider = buildProviderWithDefinition(searchEngineDefinition);
export const StandaloneProvider = buildProviderWithDefinition(standaloneEngineDefinition);
```

The provider renders the static state, hydrates it with `hydrateStaticState(staticState)`, and ignores a hydration that a newer static state superseded; its `staticState` prop is typed from its own definition, so passing the static state of another commerce definition is a compile-time error. The search and standalone definitions share one static state type, so their providers accept each other's static state.

#### Provider props

The provider takes the static state and an optional `onHydrationError` callback; the navigator context and the access token travel in the static state.

**Headless Version 3**

```tsx
<ListingProvider staticState={staticState} navigatorContext={navigatorContext.marshal}>
  <ProductList />
</ListingProvider>
```

**Headless Version 4**

```tsx
<ListingProvider staticState={staticState} onHydrationError={(error) => console.error(error)}>
  <ProductList />
</ListingProvider>
```

Pass `accessToken` to `fetchStaticState()` instead of the provider; without `onHydrationError`, a failed hydration is thrown during render and reaches the nearest React error boundary instead of leaving the page static.

#### Hydration status

`useHydration()` reports whether the components render the static state, the hydrated engine or a hydration error.

**Headless Version 3**

```tsx
const {state, methods} = useParameterManager();

useEffect(() => {
  if (methods === undefined) {
    return;
  }
  // ...synchronize the URL with the parameters
}, [methods, state.parameters]);
```

**Headless Version 4**

```tsx
const {status, error} = useHydration();

if (status === 'error') {
  console.error(error);
}
```

`status` is `static` before hydration, and again while a newer static state hydrates, `hydrated` once the engine of the current static state is live, and `error` when its hydration failed and `onHydrationError` handled it; `methods` and `useEngine()` still return `undefined` before hydration, so `methods?.submit()` keeps working.

#### Recommendations

A page requests its recommendation slots through its own `fetchStaticState()` call, so the nested recommendation provider goes away.

**Headless Version 3**

```tsx
<ListingProvider staticState={staticState} navigatorContext={navigatorContext.marshal}>
  <ProductList />
  <RecommendationProvider staticState={recsStaticState} navigatorContext={navigatorContext.marshal}>
    <PopularBought />
    <PopularViewed />
  </RecommendationProvider>
</ListingProvider>
```

**Headless Version 4**

```tsx
<ListingProvider staticState={staticState}>
  <ProductList />
  <PopularBought />
  <PopularViewed />
</ListingProvider>
```

Pass `recommendations: ['popularBought', 'popularViewed']` to the listing definition's `fetchStaticState()`; the recommendation hooks work inside any provider, and `useEngine()` returns the one engine of the page.

#### Context hooks

The hook of the built-in `context` controller is `useCommerceContext` on the commerce definitions and `useSearchContext` on the search definitions, where the controller is built in and fed by the `context` option of `fetchStaticState()`.

**Headless Version 3**

```tsx
const {useCart, useContext} = engineDefinition.controllers;

export default function Cart() {
  const {state, methods} = useCart();
  const {state: contextState} = useContext();
  // ...
}
```

**Headless Version 4**

```tsx
const {useCart, useCommerceContext} = engineDefinition.controllers;

export default function Cart() {
  const {state, methods} = useCart();
  const {state: contextState} = useCommerceContext();
  // ...
}
```

Rename the hook where you destructure it; it no longer shadows React's own `useContext`. On a search definition, destructure `useSearchContext` to read the custom context values of the request.

#### `moreValuesAvailable` on commerce category facet values <!-- KIT-6922 -->

`@coveo/headless-ssr/react/commerce` re-exports the Headless commerce types, so `CategoryFacetValue.moreValuesAvailable` is typed `boolean | null` there too: the simplified facet responses of the Commerce API, planned for summer 2027, set it only on the selected value.

**Headless Version 3**

```tsx
const {activeValue} = categoryFacet.state;
const showMoreButton: boolean = activeValue ? activeValue.moreValuesAvailable : false;
```

**Headless Version 4**

```tsx
const showMoreButton = categoryFacet.state.canShowMoreValues;
```

`canShowMoreValues` in the category facet state tells whether more values are available: the selected value's children, or the root values when nothing is selected. Version 3 already has it, so you can switch to it before you upgrade. Handle `null` wherever you read `moreValuesAvailable` on a value.

## Removals

<!-- TODO: KIT-6388 -->

Removals outside server-side rendering will be listed here.

### Server-side rendering

`@coveo/headless-ssr/react` and `@coveo/headless-ssr/react/commerce` re-export the Headless search and commerce members, so the members that Headless v4 removes are also missing from them.

| Removed                                                                                                                                                                                                                                                                                                                                                                                                                                                      | Replacement                                                                                                             |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------- |
| `StaticStateProvider` and `HydratedStateProvider` on the search and commerce definitions                                                                                                                                                                                                                                                                                                                                                                     | The provider built with `buildProviderWithDefinition(definition)`                                                       |
| `setNavigatorContextProvider()`, `NavigatorContextProvider`, and `BrowserNavigatorContextProvider` (commerce)                                                                                                                                                                                                                                                                                                                                                | `navigatorContext` option of `fetchStaticState()`                                                                       |
| `navigatorContext` and `accessToken` props of the commerce provider                                                                                                                                                                                                                                                                                                                                                                                          | None: the static state carries both to `hydrateStaticState()`                                                           |
| `recommendationEngineDefinition` and its provider                                                                                                                                                                                                                                                                                                                                                                                                            | `recommendations` option of the page's `fetchStaticState()`; the page's provider                                        |
| `useContext`                                                                                                                                                                                                                                                                                                                                                                                                                                                 | `useCommerceContext` on the commerce definitions, `useSearchContext` on the search definitions                          |
| The `use<Name>` hook of a `searchParameterManager: defineSearchParameterManager()` controller                                                                                                                                                                                                                                                                                                                                                                | `useParameterManager`, from the `parameterManager` controller that every search definition includes                     |
| `DateFacet`, `DateFacetState`, `DateFacetValue`, `loadDateFacetActions`, `DateFacetActionCreators`, `ToggleSelectDateFacetValuePayload`, `ToggleExcludeDateFacetValuePayload`, `UpdateDateFacetValuesPayload`, the `'dateRange'` member of `FacetType`, and the `df` and `dfExcluded` keys of `Parameters`                                                                                                                                                   | None: the Commerce API removes date range facets in June 2027 <!-- KIT-6839 -->                                         |
| `isAutoSelected` and `isSuggested` on commerce facet values                                                                                                                                                                                                                                                                                                                                                                                                  | None: the Commerce API stops returning them in June 2027 <!-- KIT-6840 -->                                              |
| `moreValuesAvailable` on regular and numeric commerce facet values                                                                                                                                                                                                                                                                                                                                                                                           | The facet's `moreValuesAvailable`, exposed as `canShowMoreValues` in the facet state <!-- KIT-6840 -->                  |
| `updateCoreFacetIsFieldExpanded` of `loadCoreFacetActions`, and `UpdateCoreFacetIsFieldExpandedPayload`                                                                                                                                                                                                                                                                                                                                                      | `showMoreValues` and `showLessValues` on the facet controller <!-- KIT-6840 -->                                         |
| `updateAutoSelectionForAllCoreFacets` of `loadCoreFacetActions`, and `UpdateAutoSelectionForAllCoreFacetsPayload`                                                                                                                                                                                                                                                                                                                                            | None: the Commerce API has never used `preventAutoSelect` <!-- KIT-6840 -->                                             |
| `retrieveCount` of `ToggleSelectCategoryFacetValuePayload`, and on hierarchical facets in the commerce requests that a `preprocessRequest` hook receives                                                                                                                                                                                                                                                                                                     | `numberOfValues`, which a facet search pick after a show more now resets to the initial count <!-- KIT-4347 -->         |
| `isFieldExpanded` on every facet in the commerce requests that a `preprocessRequest` hook receives, on the commerce facet requests of the engine state, and in the commerce facet response types                                                                                                                                                                                                                                                             | None: the Commerce API only copies it back to the response, and removes it in June 2027 <!-- KIT-6924 -->               |
| `facetId` in the commerce facet value search requests that a `preprocessRequest` hook receives                                                                                                                                                                                                                                                                                                                                                               | `field`, which identifies the same facet <!-- KIT-6923 -->                                                              |
| In the commerce requests that a `preprocessRequest` hook receives: `facetId`, `displayName`, `preventAutoSelect` and `initialNumberOfValues` on every facet, `numberOfValues` and `domain` on numerical facets, `freezeCurrentValues` on numerical and hierarchical facets, and `delimitingCharacter` on hierarchical facets                                                                                                                                 | None: the Commerce API ignores them. Identify a facet by its `field` <!-- KIT-6925 -->                                  |
| In the same requests: `isAutoSelected`, `isSuggested` and `moreValuesAvailable` on facet values restored from a shared link or built from a numeric response                                                                                                                                                                                                                                                                                                 | None: the Commerce API ignores them <!-- KIT-6925 -->                                                                   |
| `preventAutoSelect` on the commerce facet requests of the engine state, `domain` on numerical ones and `delimitingCharacter` on hierarchical ones, and `increment` in the `domain` of numerical facets and `delimitingCharacter` on hierarchical facets in the commerce facet response types                                                                                                                                                                 | None: the Commerce API ignores the first three, and Headless no longer reads the last two <!-- KIT-6925 -->             |
| `toggleExclude`, `toggleSingleExclude` and `isValueExcluded` on commerce regular and numeric facets, `exclude` and `singleExclude` on the commerce regular facet's `facetSearch`, `toggleExcludeFacetValue` of `loadRegularFacetActions`, `ToggleExcludeFacetValuePayload`, `toggleExcludeNumericFacetValue` of `loadNumericFacetActions`, `ToggleExcludeNumericFacetValuePayload`, and the `fExcluded`, `nfExcluded` and `mnfExcluded` keys of `Parameters` | None: the Commerce API has never supported facet value exclusion <!-- KIT-6895 -->                                      |
| `activeTab` of the `registerFacet`, `registerCategoryFacet`, `registerDateFacet` and `registerNumericFacet` payloads, and on the facets of the Search API requests that a `preprocessRequest` hook receives                                                                                                                                                                                                                                                  | None: Headless reads the active tab from the engine state, and the `TabManager` controller exposes it <!-- KIT-6383 --> |
| `excerptsHighlights` on `Product`                                                                                                                                                                                                                                                                                                                                                                                                                            | `excerptHighlights` <!-- KIT-6383 -->                                                                                   |
| `CoreSearchBox` (commerce)                                                                                                                                                                                                                                                                                                                                                                                                                                   | `SearchBox`                                                                                                             |
| `ExternalEngineOptions`                                                                                                                                                                                                                                                                                                                                                                                                                                      | `SearchEngineDefinitionOptions` or `CommerceEngineDefinitionOptions`                                                    |
