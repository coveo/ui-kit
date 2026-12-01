# Headless Search SSR with Next.js (Headless v4)

The v4 twin of [`search-nextjs`](../search-nextjs/): the same search pages, built on the server-side rendering (SSR) API of Headless v4 and the Next.js App Router. Results are fetched and rendered on the server, then hydrated in the browser. It runs against the public `searchuisamples` organization with no configuration required.

> **Preview**: Headless v4 publishes this API under `@coveo/headless/ssr` and `@coveo/headless-react/ssr`. Until then, it ships as the experimental `@coveo/headless/ssr-next` and `@coveo/headless-react/ssr-next` entry points, and it may change before the v4 release.

## What it shows

| Route      | What it shows                                                                                                                                                                                       |
| ---------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `/generic` | The framework-agnostic way: the server calls `fetchStaticState()`, and the browser passes the static state, as is, to `hydrateStaticState()`, as an Angular, Vue or plain Node.js application does. |
| `/react`   | The React wrapper: `defineSearchEngine()`, `buildProviderWithDefinition()`, the controller hooks and `useHydration()`.                                                                              |

Both pages show a search box, tabs, an author facet and a result list, and:

- pass the facts of the request to `fetchStaticState()`: the navigator context built with `buildNavigatorContext()`, the search parameters of the URL and the custom context (a user segment);
- keep the URL in sync with the built-in `parameterManager` controller.

`proxy.ts` forwards the page URL to the pages and, once the visitor accepts analytics in the banner, a client ID kept in the `coveo_visitorId` cookie. A visitor who has not accepted sends no analytics, from the server or from the browser.

## Technology stack

- **Next.js** (App Router) + **React** + **TypeScript**
- **@coveo/headless** and **@coveo/headless-react**: Coveo's SSR search utilities
- **Playwright** + **@coveo/platform-mock-api** + **@mswjs/http-middleware**: deterministic end-to-end tests

## Prerequisites

- Node.js 20 or later (LTS recommended)
- pnpm

## Getting started

The sample runs on the `@coveo/headless` and `@coveo/headless-react` builds of this repository. From the repository root, install and build what it needs:

```bash
pnpm install
pnpm turbo build --filter='@samples/headless-ssr-search-nextjs-v4^...'
```

Then, from this folder:

```bash
pnpm dev      # start the dev server (http://localhost:3000)
pnpm build    # production build
pnpm start    # serve the production build (http://localhost:3000)
pnpm e2e      # end-to-end tests (Playwright, mock server), after pnpm build
```

Open [http://localhost:3000/generic](http://localhost:3000/generic) or [http://localhost:3000/react](http://localhost:3000/react). No credentials are required: the sample uses the public `searchuisamples` organization.

## Using this sample as an MRE

This sample doubles as a minimal reproducible example for troubleshooting.

- **Where to change the configuration**: the engine configuration lives in `lib/search-engine-config.ts`. It calls `getSampleSearchEngineConfiguration()` for the public sample credentials and its default search hub, which the tabs' expressions target. Replace `organizationId` and `accessToken`, and set `search.searchHub` and `search.pipeline`, with the values that reproduce your issue.
- **Request facts**: `app/generic/page.tsx` and `app/react/page.tsx` pass the navigator context, the search parameters and the custom context (`contextValues` in `lib/search-engine-config.ts`) to `fetchStaticState()`. To reproduce an issue with a per-user search token, pass it there as `accessToken`.
- **Safe to modify**: `lib/search-engine-config.ts` (configuration), and any component in `components/` or page in `app/` to reproduce a specific UI scenario.
- **Scaffolding you can usually ignore**: `playwright.config.ts`, `e2e/`, `mocks/` and `lib/mock-api-url.ts` (tests), and the analytics banner (`components/analytics-consent-banner.tsx`), which stands for your consent tool.
- **Credentials**: the `accessToken` and `organizationId` are the **public `searchuisamples` sample credentials**, safe to share with customers or partners. They are not internal credentials.

## Reproducing against a specific version

The sample uses the workspace builds of `@coveo/headless` and `@coveo/headless-react`. To reproduce an issue against a published version, replace `workspace:*` with that version in `package.json`, or run:

```bash
pnpm add @coveo/headless@<version> @coveo/headless-react@<version>
```

## How the tests stay deterministic

The Playwright tests never call a live Search API. During `pnpm e2e`, Playwright starts a standalone Express server powered by [`@mswjs/http-middleware`](https://www.npmjs.com/package/@mswjs/http-middleware) (see `mocks/mock-server.mjs`) and passes its URL to the Next.js server as `MOCK_API_URL` (see `playwright.config.ts`). The search engine then uses `search.proxyBaseUrl` to route both the server-side `fetchStaticState()` calls and the browser's requests through that mock server (see `lib/search-engine-config.ts`). The mock server reuses the handlers from `@coveo/platform-mock-api`.

`MOCK_API_URL` is deliberately not a `NEXT_PUBLIC_*` variable: Next.js would bake it into the client bundle at build time, forcing the test suite to build the app itself. Instead the root layout publishes it to the browser at runtime (see `lib/mock-api-url.ts`), so a single production build works for both. A fixture in `e2e/fixtures.ts` fails any test whose browser reaches a non-local Search API.

To run the suite next to another app, set `PORT` and `MOCK_API_PORT` (defaults: 3000 and 9090).

## Learn more

- [Coveo Headless SSR documentation](https://docs.coveo.com/en/headless/latest/usage/ssr/)
- [Next.js App Router](https://nextjs.org/docs/app)
