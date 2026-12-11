# Headless Commerce SSR with Next.js

A commerce experience built with the commerce server-side rendering (SSR) API of `@coveo/headless-ssr` and the Next.js App Router. Product data is fetched and rendered on the server, then hydrated on the client for interactivity. It runs against the public `searchuisamples` organization with no configuration required.

Scaffold it with `npm create @coveo/ui@latest my-app --template headless-ssr-commerce-nextjs`.

## What it shows

- A commerce `search` page (search box with query suggestions and instant products, facets, sort, pagination)
- Product `listing` pages served by a single dynamic `[category]` route
- A `cart` page backed by an external-cart abstraction (cookies)
- A product page, `products/[productId]`, whose "viewed together" slot and badges are seeded with the product ID
- Product `recommendations` (popular bought, popular viewed, viewed together), requested by the same `fetchStaticState()` call as the rest of the page
- A client ID kept across requests, only for visitors who accept analytics in the consent banner (see `proxy.ts`)
- Server-side rendering of the initial state with client-side hydration

## How it uses `@coveo/headless-ssr`

- Each page passes its facts (navigator context, context, cart, URL parameters, recommendation slots) to `fetchStaticState()` and hands the static state to its provider, which hydrates it (`app/**/page.tsx`, `components/providers/providers.tsx`).
- `lib/navigator-context.ts` builds the navigator context from the request headers with `buildNavigatorContext()`.
- `enableResults` is set once, on the engine definition (`lib/commerce-engine-config.ts`).

## Technology stack

- **Next.js** (App Router) + **React** + **TypeScript**
- **@coveo/headless-ssr/react/commerce**: the commerce SSR API with its React bindings
- **Playwright** + **@coveo/platform-mock-api** + **@mswjs/http-middleware**: deterministic end-to-end tests (UI Kit repository only)

## Prerequisites

- Node.js 24 (24.11.0 or later)
- pnpm

## Getting started

From the project folder:

```bash
pnpm install
pnpm dev        # start the dev server (http://localhost:3000)
pnpm build      # production build
pnpm start      # serve the production build (http://localhost:3000)
```

`/` redirects to `/search`. No credentials are required: the sample uses the public `searchuisamples` organization. To use another port, set `PORT` (default: 3000). To point the sample at your own organization and catalog, see [Using this sample as an MRE](#using-this-sample-as-an-mre).

## Using this sample as an MRE

This sample doubles as a minimal reproducible example for troubleshooting.

- **Where to change the configuration**: the engine configuration lives in `lib/commerce-engine-config.ts`. It calls `getSampleCommerceEngineConfiguration()` for the public sample credentials. Replace `organizationId` and `accessToken` with the values that reproduce your issue. To use a token for one request only, pass it as the `accessToken` option of `fetchStaticState()`.
- **Context (language, country, currency, view)**: defaults are in `utils/context.ts`, and each page passes its `context`, with its own `view.url`, to `fetchStaticState()` (see `app/**/page.tsx`).
- **Product images**: if you point the sample at your own catalog, add your image host to `images.remotePatterns` in `next.config.mjs` and to `IMAGE_HOST` in `utils/product-url.ts`.
- **Safe to modify**: `lib/commerce-engine-config.ts` and `utils/context.ts` (configuration), and any component in `components/` or page in `app/` to reproduce a specific UI scenario.
- **Test scaffolding**: `lib/mock-api-url.ts` and the `MOCK_API_URL` checks in `lib/commerce-engine-config.ts` and `app/layout.tsx` do nothing unless `MOCK_API_URL` is set. `playwright.config.ts`, `e2e/` and `mocks/` exist only in the UI Kit repository (see [Developing inside the UI Kit repository](#developing-inside-the-ui-kit-repository)).
- **Credentials**: the `accessToken` and `organizationId` are the **public `searchuisamples` sample credentials**, safe to share with customers or partners. They are not internal credentials.

## Reproducing against a specific version

Install the version of `@coveo/headless-ssr` that reproduces the issue:

```bash
pnpm add @coveo/headless-ssr@<version>
```

## Developing inside the UI Kit repository

_Repository only: these steps need the UI Kit pnpm workspace, and the test setup isn't part of the scaffolded project._

Inside the repository, `@coveo/headless-ssr` is the local build (`workspace:*`). From the repository root, install and build what the sample needs:

```bash
pnpm install
pnpm turbo build --filter='@coveo/ui-kit-sample-headless-ssr-commerce-nextjs^...'
```

Then, from this folder:

```bash
pnpm dev
pnpm e2e      # end-to-end tests (Playwright, deterministic mock server)
```

The Playwright tests never call a live Coveo API. During `pnpm e2e`, Playwright starts a standalone Express server powered by [`@mswjs/http-middleware`](https://www.npmjs.com/package/@mswjs/http-middleware) (see `mocks/mock-server.mjs`) and passes its URL to the Next.js server as `MOCK_API_URL` (see `playwright.config.ts`). The commerce engine then uses `proxyBaseUrl` to route both the server-side `fetchStaticState()` calls and the client-side calls through that mock server (see `lib/commerce-engine-config.ts`). The mock server reuses the handlers of `@coveo/platform-mock-api`.

`MOCK_API_URL` is deliberately not a `NEXT_PUBLIC_*` variable: Next.js would bake it into the client bundle at build time, forcing the test suite to build the app itself. Instead the root layout publishes it to the browser at runtime (see `lib/mock-api-url.ts`), so a single production build works for both. A fixture in `e2e/fixtures.ts` fails any test whose browser reaches a non-local Commerce API, and answers the analytics events of the browser before they leave it.

The app listens on port 3000 and the mock server on port 9090. To run the suite next to other servers, set other ports: `PORT=3101 MOCK_API_PORT=9101 pnpm e2e`.

## Learn more

- [Coveo Headless SSR documentation](https://docs.coveo.com/en/headless/latest/usage/ssr/)
- [Coveo for Commerce](https://docs.coveo.com/en/coveo-for-commerce/)
- [Next.js App Router](https://nextjs.org/docs/app)
