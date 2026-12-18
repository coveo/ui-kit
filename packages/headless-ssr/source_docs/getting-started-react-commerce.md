---
title: Getting Started with React Commerce
group: Getting Started
slug: getting-started/react-commerce
---

# Getting started with React commerce

This guide sets up a server-side rendered commerce storefront with `@coveo/headless-ssr/react/commerce` and the [Next.js](https://nextjs.org/) App Router.

## Prerequisites

- You have a working knowledge of [React](https://react.dev/) and of a React framework with server rendering, such as Next.js.
- You're familiar with Coveo Headless engines and controllers, and with [Headless for commerce](https://docs.coveo.com/en/o52e9091/).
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

## Define the commerce engine

Create and export an engine definition in a file shared by the server and the browser.
The React `defineCommerceEngine()` returns the listing, search and standalone engine definitions, and one hook per controller:

```ts
// lib/commerce-engine.ts

import {
  defineCommerceEngine,
  definePagination,
  defineProductList,
  defineRecommendations,
  defineSearchBox,
  defineSummary,
  getSampleCommerceEngineConfiguration,
} from '@coveo/headless-ssr/react/commerce';

const engineDefinition = defineCommerceEngine({
  configuration: await getSampleCommerceEngineConfiguration(),
  controllers: {
    summary: defineSummary(),
    productList: defineProductList(),
    pagination: definePagination({options: {pageSize: 15}}),
    searchBox: defineSearchBox(),
    popularViewed: defineRecommendations({options: {slotId: '<SLOT_ID>'}}),
  },
});

export const {listingEngineDefinition, searchEngineDefinition, standaloneEngineDefinition} =
  engineDefinition;

export const {
  useSummary,
  useProductList,
  usePagination,
  useSearchBox,
  usePopularViewed,
  useCart,
  useCommerceContext,
  useParameterManager,
} = engineDefinition.controllers;
```

Each hook is named after its controller, capitalized and prefixed with `use` (for example, `productList` gives `useProductList`).
The built-in `cart` and `context` controllers get the `useCart` and `useCommerceContext` hooks, which work on every kind of page. The built-in `parameterManager` controller gets the `useParameterManager` hook, which works on listing and search pages, not on standalone ones.

## Create the providers

Build one provider per kind of page with `buildProviderWithDefinition()`.
Each provider renders the static state fetched on the server, hydrates it in the browser and serves the controller hooks:

```tsx
// components/providers.tsx

'use client';

import {buildProviderWithDefinition} from '@coveo/headless-ssr/react/commerce';
import {
  listingEngineDefinition,
  searchEngineDefinition,
  standaloneEngineDefinition,
} from '../lib/commerce-engine';

export const ListingProvider = buildProviderWithDefinition(listingEngineDefinition);
export const SearchProvider = buildProviderWithDefinition(searchEngineDefinition);
export const StandaloneProvider = buildProviderWithDefinition(standaloneEngineDefinition);
```

## Build components with hooks

A controller hook returns the `state` of its controller and, once the page is hydrated, its `methods`:

```tsx
// components/product-list.tsx

'use client';

import {useProductList} from '../lib/commerce-engine';

export default function ProductList() {
  const {state, methods} = useProductList();

  return (
    <ul aria-label="Product List">
      {state.products.map((product) => (
        <li key={product.ec_product_id}>
          <button onClick={() => methods?.interactiveProduct({options: {product}}).select()}>
            {product.ec_name ?? product.ec_product_id}
          </button>
        </li>
      ))}
    </ul>
  );
}
```

> [!NOTE]
>
> `methods` is `undefined` until the page is hydrated, including on the server.
> Use optional chaining or check it before calling a method.

## Fetch the static state and render the page

In a server component, pass the facts of the request to the `fetchStaticState()` of the definition that matches the page, then pass the static state to the matching provider:

```tsx
// app/browse/[category]/page.tsx

import {buildNavigatorContext, buildParameterSerializer} from '@coveo/headless-ssr/react/commerce';
import {headers} from 'next/headers';
import ProductList from '../../../components/product-list';
import {ListingProvider} from '../../../components/providers';
import {listingEngineDefinition} from '../../../lib/commerce-engine';

export default async function Listing({
  searchParams,
}: {
  searchParams: Promise<{[key: string]: string | string[] | undefined}>;
}) {
  const requestHeaders = await headers();
  const {deserialize} = buildParameterSerializer();

  const staticState = await listingEngineDefinition.fetchStaticState({
    navigatorContext: buildNavigatorContext({
      headers: requestHeaders,
      location: requestHeaders.get('x-href'),
      clientId: requestHeaders.get('x-coveo-client-id'),
    }),
    context: {language: 'en', country: 'US', currency: 'USD'},
    cart: {items: await getCartItems()},
    searchParams: deserialize(await searchParams),
    recommendations: ['popularViewed'],
  });

  return (
    <ListingProvider staticState={staticState}>
      <ProductList />
    </ListingProvider>
  );
}

export const dynamic = 'force-dynamic';
```

- `context.view.url` defaults to the page URL of the navigator context. Set it when your merchandising rules target another URL.
- `cart` restores the visitor's cart from your own cart system. `getCartItems()` stands for that code.
- `recommendations` lists the recommendation controllers to fetch with the page, by their name in the controllers map.

A server component can't read the page URL or set cookies, so in this example a Next.js proxy (middleware) forwards the page URL in the `x-href` header and, for a visitor who agreed to analytics, the client ID in the `x-coveo-client-id` header.

## Samples

- [Commerce with Next.js](https://github.com/coveo/ui-kit/tree/main/samples/headless-ssr/commerce-nextjs-v4)
- [Commerce with React Router](https://github.com/coveo/ui-kit/tree/main/samples/headless-ssr/commerce-react-router-v4)

## What's next?

- [Commerce controller hooks](./commerce-hooks.md)
- [Manage access tokens](./manage-access-tokens.md)
