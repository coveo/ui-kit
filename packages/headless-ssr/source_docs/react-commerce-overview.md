# React Commerce

The `@coveo/headless-ssr/react/commerce` entry point: everything `@coveo/headless-ssr/commerce` exports, plus the React utilities to build a server-side rendered commerce storefront.

It includes:

- **Engine** — `defineCommerceEngine()` returns the listing, search and standalone engine definitions, `useEngine()`, `useHydration()` and one controller hook per controller.
- **Providers** — `buildProviderWithDefinition()` builds the provider that renders the static state, hydrates it in the browser and serves the controller hooks.
- **Hooks** — the controller hooks return the state of a controller and, once the page is hydrated, its methods.

See [Getting started with React commerce](./getting-started-react-commerce.md) for a setup guide.
