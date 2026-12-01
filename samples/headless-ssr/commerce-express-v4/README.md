# Headless Commerce SSR with Express (Headless v4)

The v4 twin of [`commerce-express`](../commerce-express/): the same commerce pages, built on the server-side rendering (SSR) API of Headless v4 and a minimal Express server, with no UI framework. Product data is fetched and rendered to HTML on the server, then hydrated in the browser. It runs against the public `searchuisamples` organization with no configuration required.

> **Preview**: Headless v4 publishes this API under `@coveo/headless/ssr-commerce`. Until then, the sample imports it from an experimental entry point, and the API may change before the v4 release.

## What it shows

- A commerce `search` page (search box, facets, sort, pagination)
- A search box with **query suggestions** and **instant products**: as the user types, a dropdown previews matching query suggestions (left) and the best-matching products (right); arrow keys move through the suggestions (previewing instant products for the highlighted one), Enter selects, and Escape or a click outside dismisses it
- Product `listing` pages served by a single dynamic `/listing/:listingId` route
- Add-to-cart with a slide-in cart drawer (quantity controls, purchase, and empty), including the product-click event that must accompany cart events sent from a listing
- A cart that persists across navigation and reloads via a simulated external cart system, passed to `fetchStaticState()` on each request
- Server-side rendering with client-side hydration, the way an application without a UI framework (or with Angular or Vue) does it: the server passes the facts of the page to `fetchStaticState()`, and the browser passes the static state, as is, to `hydrateStaticState()`. Each component is a plain SSR render function paired with a hydration function.
- URL deep-linking of the query, facets, sort, and pagination via the built-in `parameterManager` controller

## Technology stack

- **Express** + **TypeScript**, bundled with **esbuild** (client) and compiled with **tsc** (server)
- **@coveo/headless**: Coveo's framework-agnostic SSR commerce controllers
- **Playwright** + **@coveo/platform-mock-api** + **MSW**: deterministic end-to-end tests

## Prerequisites

- Node.js 20+ (LTS recommended)
- pnpm

## Getting started

```bash
pnpm install
pnpm dev      # build in watch mode + run the server (http://localhost:3000)
pnpm build    # production build (server + client)
pnpm start    # serve the production build (http://localhost:3000)
pnpm e2e      # end-to-end tests (Playwright, MSW-mocked)
```

`/` redirects to `/search`. No credentials are required — the sample uses the public `searchuisamples` organization.

## Project structure

- `src/server.ts` — Express routes (`/search`, `/listing/:listingId`); passes the facts of the page (navigator context, context, cart, search parameters) to `fetchStaticState()` and returns fully rendered HTML with the static state embedded.
- `src/client.ts` — reads the embedded static state and passes it to the `hydrateStaticState()` of the engine definition that fetched it (search or listing).
- `src/lib/` — engine configuration (`engine-config.ts`), engine definitions (`engine-definition.ts`), navigator context, and the simulated external cart system (`cart.ts` cookie helpers + `externalCartApi.ts`).
- `src/components/` — one module per UI concern (including `Cart.ts`); each exposes an SSR render function and a client hydration function.
- `src/common/` — the app shell (`renderApp.ts`), the HTML document (`renderHtml.ts`), cart action helpers (`cart-actions.ts`), styles, and helpers.

### How the cart works

The cart uses the built-in Coveo `cart` controller, which owns cart **analytics** (it emits `ec.cartAction` and `ec.purchase` events). The cart **contents** are owned by an external cart system, simulated here with a browser cookie (`src/lib/externalCartApi.ts`) — in a real storefront you would call your own service instead. Every cart mutation is applied to both: the controller (for analytics) and the external system (for persistence), which is why `src/common/cart-actions.ts` calls each in turn. On every request the server reads the cookie and passes the items to `fetchStaticState()` as `cart`, so the cart survives navigation and reloads. Adding to cart from a product listing also sends the required accompanying product-click event.

### Analytics

`src/lib/navigatorContext.ts` builds the navigator context of each request with `buildNavigatorContext()`, from the request headers and URL. It passes no client ID, so the sample tracks no visitor and sends no analytics, from the server or from the browser. To track a visitor who agreed to analytics, pass their client ID, kept in the `coveo_visitorId` cookie, as `clientId` (see [Data tracking](https://docs.coveo.com/en/3348/)).

## Using this sample as an MRE

This sample doubles as a minimal reproducible example for troubleshooting.

- **Where to change the configuration**: the engine configuration lives in `src/lib/engine-config.ts`. It calls `getSampleCommerceEngineConfiguration()` for the public sample credentials. Replace `organizationId` and `accessToken` with the values that reproduce your issue.
- **Page facts (context, cart, search parameters, access token)**: passed per request in `src/server.ts` when calling `fetchStaticState()`. Each route sets the language, country, and currency, and its own `view.url`. To reproduce an issue with a per-user search token, pass it there as `accessToken`.
- **Safe to modify**: `src/lib/engine-config.ts` (configuration), and any component in `src/components/` or route in `src/server.ts` to reproduce a specific UI scenario.
- **Scaffolding you can usually ignore**: `playwright.config.ts`, `e2e/`, and `mocks/` (the deterministic test setup).
- **Credentials**: the `accessToken` and `organizationId` are the **public `searchuisamples` sample credentials**, safe to share with customers or partners. They are not internal credentials.

## Reproducing against a specific version

To reproduce an issue against a specific Coveo UI Kit version, install it after scaffolding:

```bash
pnpm add @coveo/headless@<version>
```

## How the tests stay deterministic

The Playwright tests never call a live API. Client-side requests are mocked with [`@msw/playwright`](https://www.npmjs.com/package/@msw/playwright) (see `e2e/fixtures.ts`), and the server-side `fetchStaticState()` calls are mocked by an MSW server preloaded into the Express process during `pnpm e2e` (the `build:mocks` script bundles `mocks/register.ts` to plain JS, which the `webServer` config in `playwright.config.ts` preloads via `NODE_OPTIONS`). Both reuse the handlers from `@coveo/platform-mock-api`.

To run the suite next to another app, set `PORT` (default: 3000).

## Learn more

- [Coveo Headless SSR documentation](https://docs.coveo.com/en/headless/latest/usage/ssr/)
- [Coveo for Commerce](https://docs.coveo.com/en/coveo-for-commerce/)
