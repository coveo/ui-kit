# Commerce

The `@coveo/headless-ssr/commerce` entry point: the engine definer, controller definers, actions and utilities to build a server-side rendered commerce storefront with any framework.

It includes:

- **Engine** — `defineCommerceEngine()` returns the listing, search and standalone engine definitions, whose `fetchStaticState()` runs on the server and whose `hydrateStaticState()` runs in the browser.
- **Controllers** — the `define*` functions that declare the controllers of a page, such as `defineProductList()`, `definePagination()` and `defineRecommendations()`.
- **Actions** — the action loaders to dispatch commerce actions on the hydrated engine.
- **Navigator context** — `buildNavigatorContext()` builds the navigator context of a request from its headers, the page URL and the visitor's client ID.

See [Getting started with commerce](./getting-started-commerce.md) for a setup guide.
