---
title: Getting Started with Commerce
group: Getting Started
slug: getting-started/commerce
---

# Getting started with commerce

This guide renders commerce pages (product listings and search) on the server and hydrates them in the browser with `@coveo/headless-ssr/commerce`, without depending on a UI framework.
If you use React, see [Getting started with React commerce](./getting-started-react-commerce.md).

## Prerequisites

- You're familiar with Coveo Headless engines and controllers, and with [Headless for commerce](https://docs.coveo.com/en/o52e9091/).
- You have Node.js 24 (24.11.0 or later) installed.

## Install

Install `@coveo/headless-ssr` with npm (or any other package manager, such as pnpm or Yarn):

```bash
npm install @coveo/headless-ssr@{{packageVersion}}
```

> [!TIP]
>
> We recommend pinning your `@coveo/headless-ssr` dependency to a specific version to avoid unexpected changes.

> [!NOTE]
>
> If you use TypeScript, note that Headless doesn't support the `classic` or `node10`/`node` `moduleResolution` options.

## Define the commerce engine

Create and export an engine definition in a file shared by the server and the browser.
It holds the engine configuration and the controllers of your pages:

```ts
// lib/engine.ts

import {
  defineCommerceEngine,
  definePagination,
  defineProductList,
  defineRecommendations,
  defineSearchBox,
  getSampleCommerceEngineConfiguration,
  type InferStaticState,
} from '@coveo/headless-ssr/commerce';

export const {listingEngineDefinition, searchEngineDefinition, standaloneEngineDefinition} =
  defineCommerceEngine({
    configuration: await getSampleCommerceEngineConfiguration(),
    controllers: {
      productList: defineProductList(),
      pagination: definePagination({options: {pageSize: 15}}),
      searchBox: defineSearchBox(),
      popularViewed: defineRecommendations({options: {slotId: '<SLOT_ID>'}}),
    },
  });

export type ListingStaticState = InferStaticState<typeof listingEngineDefinition>;
export type SearchStaticState = InferStaticState<typeof searchEngineDefinition>;
```

`defineCommerceEngine()` returns one engine definition per kind of page:

- `listingEngineDefinition`, for product listing pages.
- `searchEngineDefinition`, for search pages.
- `standaloneEngineDefinition`, for pages that don't fetch products, such as a cart page or a page with a standalone search box.

A controller that only applies to one kind of page, such as `defineSearchBox()`, is only available on the matching definitions.
Every engine definition also includes the built-in `context` and `cart` controllers, and the listing and search definitions include the built-in `parameterManager` controller, so you don't declare them.

The commerce context (language, country, currency and page URL) and the cart are per-request data: you pass them to `fetchStaticState()`, not to the engine configuration.

## Fetch the static state on the server

For each request, pass the facts of the request to the `fetchStaticState()` of the definition that matches the page.
The following example uses [Express](https://expressjs.com/):

```ts
// server.ts

import {buildNavigatorContext, buildParameterSerializer} from '@coveo/headless-ssr/commerce';
import express from 'express';
import {listingEngineDefinition} from './lib/engine.js';

const app = express();

app.get('/browse/:category', async (req, res) => {
  const url = new URL(req.originalUrl, `${req.protocol}://${req.get('host')}`);
  const {deserialize} = buildParameterSerializer();

  const staticState = await listingEngineDefinition.fetchStaticState({
    navigatorContext: buildNavigatorContext({
      headers: req.headers,
      location: url.href,
      clientId: getClientId(req), // The visitor's client ID, if they agreed to analytics.
    }),
    context: {language: 'en', country: 'US', currency: 'USD'},
    cart: {items: await getCartItems(req)},
    searchParams: deserialize(url.searchParams),
    recommendations: ['popularViewed'],
  });

  res.send(renderPage(staticState));
});
```

- `context.view.url` defaults to the page URL of the navigator context. Set it when your merchandising rules target another URL.
- `cart` restores the visitor's cart from your own cart system. `getCartItems()` stands for that code.
- `recommendations` lists the recommendation controllers to fetch with the page, by their name in the controllers map.

`renderPage()` stands for your own rendering code.
It renders the HTML from the state of each controller (for example, `staticState.controllers.productList.state.products`) and embeds the static state in the page, for example in a JSON data island.

## Hydrate the static state in the browser

In the browser, read the static state and pass it, as is, to the `hydrateStaticState()` of the definition that fetched it:

```ts
// client.ts

import {listingEngineDefinition, type ListingStaticState} from './lib/engine.js';

const staticState: ListingStaticState = JSON.parse(
  document.getElementById('static-state')!.textContent!
);

const {controllers} = await listingEngineDefinition.hydrateStaticState(staticState);

controllers.productList.subscribe(() => {
  renderProductsInto(document.getElementById('app')!, controllers.productList.state.products);
});

document.getElementById('next-page')?.addEventListener('click', () => {
  controllers.pagination.nextPage();
});
```

`renderProductsInto()` stands for your own code that renders the products into the page, as `renderPage()` did on the server.

The static state carries the facts it was fetched with (navigator context, context, cart and search parameters), so the hydrated engine matches the page rendered on the server.

## Samples

- [Commerce with Express](https://github.com/coveo/ui-kit/tree/main/samples/headless-ssr/commerce-express-v4): listing and search pages rendered with Express and hydrated without a UI framework.

## What's next?

- [Manage access tokens](./manage-access-tokens.md)
- [Getting started with React commerce](./getting-started-react-commerce.md)
