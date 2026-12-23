---
title: Getting Started with React Search
group: Getting Started
slug: getting-started/react-search
---

# Getting started with React search

This guide sets up a server-side rendered search page with `@coveo/headless-ssr/react` and the [Next.js](https://nextjs.org/) App Router.

## Prerequisites

- You have a working knowledge of [React](https://react.dev/) and of a React framework with server rendering, such as Next.js.
- You're familiar with Coveo Headless engines and controllers.
  See the [Headless usage documentation](https://docs.coveo.com/en/headless/latest/usage/) for an introduction.
- You have Node.js 24 (24.11.0 or later) installed.

## Install

Install `@coveo/headless-ssr` with npm (or any other package manager, such as pnpm or Yarn), along with React:

```bash
npm install @coveo/headless-ssr@{{packageVersion}} react react-dom
```

> [!TIP]
>
> We recommend pinning your `@coveo/headless-ssr` dependency to a specific version to avoid unexpected changes.

> [!NOTE]
>
> The React entry points of `@coveo/headless-ssr` require React 19.
> If you use TypeScript, note that Headless doesn't support the `classic` or `node10`/`node` `moduleResolution` options.

## Define the search engine

Create and export an engine definition in a file shared by the server and the browser.
The React `defineSearchEngine()` returns the engine definitions and one hook per controller:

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
  useHydration,
  controllers: {useSearchBox, useResultList, useAuthorFacet, useParameterManager},
} = defineSearchEngine({
  configuration: await getSampleSearchEngineConfiguration(),
  controllers: {
    searchBox: defineSearchBox(),
    resultList: defineResultList(),
    authorFacet: defineFacet({options: {facetId: 'author', field: 'author'}}),
  },
});
```

Each hook is named after its controller, capitalized and prefixed with `use` (for example, `searchBox` gives `useSearchBox`).
The built-in `parameterManager` and `context` controllers get the `useParameterManager` and `useSearchContext` hooks.

For production, replace `getSampleSearchEngineConfiguration()` with your own organization ID and a [search token](https://docs.coveo.com/en/56/).

## Create the provider

Build the provider of the engine definition with `buildProviderWithDefinition()`.
It renders the static state fetched on the server, hydrates it in the browser and serves the controller hooks:

```tsx
// components/providers.tsx

'use client';

import {buildProviderWithDefinition} from '@coveo/headless-ssr/react';
import {searchEngineDefinition} from '../lib/engine';

export const SearchProvider = buildProviderWithDefinition(searchEngineDefinition);
```

## Build components with hooks

A controller hook returns the `state` of its controller and, once the page is hydrated, its `methods`.

> [!IMPORTANT]
>
> With the Next.js App Router, any file that uses these hooks must begin with the `'use client'` directive.

```tsx
// components/search.tsx

'use client';

import {useResultList, useSearchBox} from '../lib/engine';

export function SearchBox() {
  const {state, methods} = useSearchBox();

  return (
    <input
      type="search"
      aria-label="Search"
      value={state.value}
      onChange={(e) => methods?.updateText(e.target.value)}
      onKeyDown={(e) => e.key === 'Enter' && methods?.submit()}
    />
  );
}

export function ResultList() {
  const {state} = useResultList();

  return (
    <ul>
      {state.results.map((result) => (
        <li key={result.uniqueId}>{result.title}</li>
      ))}
    </ul>
  );
}
```

> [!NOTE]
>
> `methods` is `undefined` until the page is hydrated, including on the server.
> Use optional chaining (`methods?.updateText(...)`) or check it before calling a method.
> To know whether the page is hydrated, call `useHydration()`: its `status` is `static`, `hydrated` or `error`.

## Fetch the static state and render the page

In a server component, build the navigator context of the request, read the search parameters of the URL, and pass both to `fetchStaticState()`.
Then pass the static state to the provider:

```tsx
// app/search/page.tsx

import {buildNavigatorContext, buildSSRSearchParameterSerializer} from '@coveo/headless-ssr/react';
import {headers} from 'next/headers';
import {SearchProvider} from '../../components/providers';
import {ResultList, SearchBox} from '../../components/search';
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
      <SearchBox />
      <ResultList />
    </SearchProvider>
  );
}

export const dynamic = 'force-dynamic';
```

A server component can't read the page URL or set cookies, so in this example a Next.js proxy (middleware) forwards the page URL in the `x-href` header and, for a visitor who agreed to analytics, the client ID in the `x-coveo-client-id` header.
Without a client ID, the page sends no analytics.
See the `proxy.ts` file of the sample below.

## Samples

- [Search with Next.js](https://github.com/coveo/ui-kit/tree/main/samples/headless-ssr/search-nextjs-v4): the `/react` route uses `@coveo/headless-ssr/react`.

## What's next?

- [Search controller hooks](./search-hooks.md)
- [Implement search parameter support](./implement-search-parameter-support.md)
- [Send context](./send-context.md)
- [Manage access tokens](./manage-access-tokens.md)
