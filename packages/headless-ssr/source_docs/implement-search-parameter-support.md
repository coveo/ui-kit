---
title: Implement search parameter support
group: Guides
slug: guides/implement-search-parameter-support
---

# Implement search parameter support

Search parameters (the query, the selected facet values, the sort criteria, the page) belong in the URL, so that a visitor can share, bookmark or reload a search page and get the same results.
This article keeps the URL and the state of a server-side rendered search page in sync with `@coveo/headless-ssr/react` and the [Next.js](https://nextjs.org/) App Router.

Every search engine definition includes a built-in `parameterManager` controller, so you don't declare one.
Its hook is `useParameterManager`.

## Read the search parameters on the server

On the server, turn the parameters of the URL into search parameters with `buildSSRSearchParameterSerializer()`, and pass them as the `searchParams` option of `fetchStaticState()`:

```tsx
// app/search/page.tsx

import {buildNavigatorContext, buildSSRSearchParameterSerializer} from '@coveo/headless-ssr/react';
import {headers} from 'next/headers';
import ParameterManager from '../../components/parameter-manager';
import {SearchProvider} from '../../components/providers';
import {searchEngineDefinition} from '../../lib/engine';

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<{[key: string]: string | string[] | undefined}>;
}) {
  const requestHeaders = await headers();
  const {toSearchParameters} = buildSSRSearchParameterSerializer();

  const staticState = await searchEngineDefinition.fetchStaticState({
    navigatorContext: buildNavigatorContext({
      headers: requestHeaders,
      location: requestHeaders.get('x-href'),
      clientId: requestHeaders.get('x-coveo-client-id'),
    }),
    searchParams: toSearchParameters(await searchParams),
  });

  return (
    <SearchProvider staticState={staticState}>
      <ParameterManager />
      {/* Other search page components */}
    </SearchProvider>
  );
}

export const dynamic = 'force-dynamic';
```

The first search, executed on the server, uses these parameters, and the rendered page matches the URL.
`lib/engine.ts`, `SearchProvider` and the `x-href` and `x-coveo-client-id` headers come from [Getting started with React search](./getting-started-react-search.md), and `ParameterManager` is the component of the next section.

## Keep the URL in sync in the browser

In the browser, a component keeps the URL and the parameter manager in sync in both directions:

- When the visitor uses the back and forward buttons, the parameters of the URL update the search.
- When the visitor runs a new query or selects a facet value, the new parameters update the URL.

```tsx
// components/parameter-manager.tsx

'use client';

import {buildSSRSearchParameterSerializer} from '@coveo/headless-ssr/react';
import {useEffect, useReducer} from 'react';
import {useParameterManager} from '../lib/engine';

const {serialize, toSearchParameters} = buildSSRSearchParameterSerializer();

export default function ParameterManager() {
  const {state, methods} = useParameterManager();
  const [historyChanges, onHistoryChange] = useReducer((count: number) => count + 1, 0);

  useEffect(() => {
    window.addEventListener('popstate', onHistoryChange);
    return () => window.removeEventListener('popstate', onHistoryChange);
  }, []);

  // The back and forward buttons update the search parameters.
  useEffect(() => {
    methods?.synchronize(toSearchParameters(new URL(window.location.href).searchParams));
  }, [historyChanges, methods]);

  // A new query or a selected facet value adds a history entry. Before hydration, the URL is only
  // corrected in place, so loading the page adds no history entry.
  useEffect(() => {
    const url = serialize(state.parameters, new URL(window.location.href));
    if (url !== window.location.href) {
      window.history[methods ? 'pushState' : 'replaceState'](null, document.title, url);
    }
  }, [state.parameters, methods]);

  return null;
}
```

`serialize()` writes the search parameters into the URL, and `toSearchParameters()` reads them from it.
The URL is read in the effects, not during render: during a client-side navigation, the render still sees the URL of the previous page.

Without React, follow the same steps with the `parameterManager` controller of the hydrated state: subscribe to it to update the URL, and call its `synchronize()` method on `popstate`.

> [!NOTE]
>
> For commerce pages, use `buildParameterSerializer()` from `@coveo/headless-ssr/commerce`: `deserialize()` reads the parameters of a URL and `serialize()` writes them into it.

## Samples

- [Search with Next.js](https://github.com/coveo/ui-kit/tree/main/samples/headless-ssr/search-nextjs-v4): see `hooks/use-sync-url.ts` and the `parameter-manager.tsx` components.
- [Commerce with Next.js](https://github.com/coveo/ui-kit/tree/main/samples/headless-ssr/commerce-nextjs-v4): see `components/parameter-manager.tsx`.
- [Commerce with Express](https://github.com/coveo/ui-kit/tree/main/samples/headless-ssr/commerce-express-v4): see `src/components/ParameterManager.ts`, which keeps the URL in sync without React.
