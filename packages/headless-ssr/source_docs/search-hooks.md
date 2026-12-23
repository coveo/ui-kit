---
title: Search Controller hooks
group: Guides
slug: guides/search-hooks
---

# Search controller hooks

The React `defineSearchEngine()` of `@coveo/headless-ssr/react` returns one hook per controller of the engine definition.
A hook gives a component the state of its controller and, once the page is hydrated, its methods, without passing props through every component.

## Define the engine

Declare the controllers of your pages in the engine definition.
This example includes a search box, a result list and a facet:

```ts
// lib/engine.ts

import {
  defineFacet,
  defineResultList,
  defineSearchBox,
  defineSearchEngine,
  getSampleSearchEngineConfiguration,
} from '@coveo/headless-ssr/react';

export const {
  searchEngineDefinition,
  useEngine,
  useHydration,
  controllers: {useSearchBox, useResultList, useAuthorFacet, useParameterManager, useSearchContext},
} = defineSearchEngine({
  configuration: await getSampleSearchEngineConfiguration(),
  controllers: {
    searchBox: defineSearchBox(),
    resultList: defineResultList(),
    authorFacet: defineFacet({options: {facetId: 'author', field: 'author'}}),
  },
});
```

`defineSearchEngine()` returns:

- One `use<Name>` hook per controller, named after its key in the controllers map: `authorFacet` gives `useAuthorFacet`.
- `useParameterManager` and `useSearchContext`, the hooks of the built-in `parameterManager` and `context` controllers.
- `useHydration`, which returns the hydration `status` of the page: `static`, `hydrated` or `error`.
- `useEngine`, which returns the hydrated engine, or `undefined` before hydration.

## Use the hooks in components

A controller hook returns `state` and `methods`.
They are the state and methods of the Headless controller: see the {@link Search | Search reference} for each controller.

Before hydration, including on the server, `methods` is `undefined`: the components render the static state.

```tsx
'use client';

import {useResultList, useSearchBox} from '../lib/engine';

export default function SearchPage() {
  const {state: searchBoxState, methods: searchBoxMethods} = useSearchBox();
  const {state: resultListState} = useResultList();

  return (
    <div>
      <input
        type="search"
        aria-label="Search"
        value={searchBoxState.value}
        onChange={(e) => searchBoxMethods?.updateText(e.target.value)}
        onKeyDown={(e) => e.key === 'Enter' && searchBoxMethods?.submit()}
      />
      <ul aria-label="Result List">
        {resultListState.results.map((result) => (
          <li key={result.uniqueId}>{result.title}</li>
        ))}
      </ul>
    </div>
  );
}
```

The hooks only work inside the provider built from the same engine definition with `buildProviderWithDefinition()`.
See [Getting started with React search](./getting-started-react-search.md).
