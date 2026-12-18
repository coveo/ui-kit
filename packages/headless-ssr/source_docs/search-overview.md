# Search

The `@coveo/headless-ssr` entry point: the engine definer, controller definers, actions and utilities to build a server-side rendered search page with any framework.

It includes:

- **Engine** — `defineSearchEngine()` returns the engine definitions whose `fetchStaticState()` runs on the server and whose `hydrateStaticState()` runs in the browser.
- **Controllers** — the `define*` functions that declare the controllers of a page, such as `defineSearchBox()`, `defineResultList()` and `defineFacet()`.
- **Actions** — the action loaders to dispatch search actions on the hydrated engine.
- **Navigator context** — `buildNavigatorContext()` builds the navigator context of a request from its headers, the page URL and the visitor's client ID.

See [Getting started with search](./getting-started-search.md) for a setup guide.
