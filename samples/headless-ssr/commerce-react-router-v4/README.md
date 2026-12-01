# Headless Commerce SSR with React Router (Headless v4)

The v4 twin of [`commerce-react-router`](../commerce-react-router/): the same storefront pages, built on the server-side rendering (SSR) API of Headless v4 and React Router (framework mode). Products are fetched and rendered on the server, then hydrated in the browser. It runs against the public `searchuisamples` organization with no configuration required.

> **Preview**: Headless v4 publishes this API under `@coveo/headless-react/ssr-commerce`. Until then, it ships as the experimental `@coveo/headless-react/ssr-commerce-next` entry point, and it may change before the v4 release.

## What it shows

| Route                 | What it shows                                                                                                                  |
| --------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| `/search`             | A search page: search box with suggestions, instant products and recent queries, facets, breadcrumbs, sort and "show more".    |
| `/listings/<listing>` | Product listing pages (`surf-accessories`, `paddleboards`, `toys`) with facets, sort, pagination and two recommendation slots. |
| `/products/<id>`      | A product page that sends the product view event and adds the product to the cart.                                             |
| `/cart`               | The cart: quantities, total, purchase and a recommendation slot.                                                               |

Each page:

- passes the facts of the request to `fetchStaticState()` in its loader: the access token, the navigator context built with `buildNavigatorContext()`, the commerce context (language, country, currency and page URL), the cart, the search parameters of the URL and the recommendation slots to request;
- renders one provider, built with `buildProviderWithDefinition()`, with the static state that its loader returns, and reads the controllers through their hooks, including the built-in `cart`, `context` (`useCommerceContext`) and `parameterManager` controllers;
- keeps the URL in sync with the search parameters through React Router, without running its loader again.

Until the visitor answers the analytics banner, the pages send Coveo no client ID and no analytics, from the server or from the browser. Once the visitor accepts, the server keeps a client ID in the `coveo_visitorId` cookie and passes it to `buildNavigatorContext()`.

The `external-services/` folder simulates the storefront's own systems: the cart and the visitor's storefront context live in cookies, and the product page reads the name and the price of the product from its URL.

## Technology stack

- **React Router** (framework mode) + **React** + **TypeScript**
- **@coveo/headless-react**: Coveo's SSR commerce utilities
- **Playwright** + **@coveo/platform-mock-api** + **@mswjs/http-middleware**: deterministic end-to-end tests

## Prerequisites

- Node.js 22.22 or later, as React Router 8 requires
- pnpm

## Getting started

```bash
pnpm install
pnpm dev      # start the dev server (http://localhost:5173)
pnpm build    # production build
pnpm start    # serve the production build (http://localhost:3000)
pnpm e2e      # end-to-end tests (Playwright, deterministic mock server; run `pnpm build` first)
```

No credentials are required: the sample uses the public `searchuisamples` organization.

## Using this sample as an MRE

This sample doubles as a minimal reproducible example for troubleshooting.

- **Where to change the configuration**: the engine configuration lives in `lib/commerce-engine-config.ts`. It calls `getSampleCommerceEngineConfiguration()` for the public sample credentials and tracking ID. Replace `organizationId`, `accessToken` and `analytics.trackingId` with the values that reproduce your issue. The pages send that access token to the browser with their static state, so use a public API key or a search token.
- **Request facts**: the loaders in `app/routes/` pass the facts of each request to `fetchStaticState()`. The access token comes from `lib/access-token.server.ts`, which returns the one of the engine configuration: to reproduce an issue with a per-user search token, return it from there. The storefronts the context dropdown offers are in `lib/storefront-contexts.ts`, and the page URLs that the merchandising rules target are in `lib/storefront.server.ts`.
- **Safe to modify**: `lib/commerce-engine-config.ts` (configuration and controllers), and any component in `app/components/` or route in `app/routes/` to reproduce a specific UI scenario.
- **Scaffolding you can usually ignore**: `playwright.config.ts`, `e2e/`, `mocks/` and `lib/mock-api-url.ts` (tests), `external-services/` (simulated storefront systems), and the analytics banner (`app/components/analytics-consent-banner.tsx`), which stands for your consent tool.
- **Credentials**: the `accessToken` and `organizationId` are the **public `searchuisamples` sample credentials**, safe to share with customers or partners. They are not internal credentials.

## Reproducing against a specific version

To reproduce an issue against a specific Coveo UI Kit version, install it after scaffolding:

```bash
pnpm add @coveo/headless-react@<version>
```

## How the tests stay deterministic

The Playwright tests never call a live Commerce API. During `pnpm e2e`, Playwright starts a standalone Express server powered by [`@mswjs/http-middleware`](https://www.npmjs.com/package/@mswjs/http-middleware) (see `mocks/mock-server.mjs`) and passes its URL to the React Router server as `MOCK_API_URL` (see `playwright.config.ts`). The commerce engine then uses `proxyBaseUrl` to route both the server-side `fetchStaticState()` calls and the browser's requests through that mock server (see `lib/commerce-engine-config.ts`). The mock server reuses the handlers from `@coveo/platform-mock-api`.

`MOCK_API_URL` is deliberately not a `VITE_*` variable: Vite would bake it into the client bundle at build time, forcing the test suite to build the app itself. Instead the root layout publishes it to the browser at runtime (see `lib/mock-api-url.ts`), so a single production build works for both. A fixture in `e2e/fixtures.ts` fails any test whose browser reaches a non-local Commerce API, answers the analytics events itself and drops every other external request.

To run the suite next to another app, set `PORT` and `MOCK_API_PORT` (defaults: 3000 and 9090).

## Learn more

- [Coveo Headless commerce SSR documentation](https://docs.coveo.com/en/obif0156/coveo-for-commerce/headless-commerce-usage-server-side-rendering)
- [React Router framework mode](https://reactrouter.com/start/framework/installation)
