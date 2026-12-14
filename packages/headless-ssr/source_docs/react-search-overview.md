# React Search

The `@coveo/headless-ssr/react` entry point: everything `@coveo/headless-ssr` exports, plus the React utilities to build a server-side rendered search page.

It includes:

- **Engine** — `defineSearchEngine()` returns the engine definitions, `useEngine()`, `useHydration()` and one controller hook per controller.
- **Providers** — `buildProviderWithDefinition()` builds the provider that renders the static state, hydrates it in the browser and serves the controller hooks.
- **Hooks** — the controller hooks return the state of a controller and, once the page is hydrated, its methods.

See [Getting started with React search](./getting-started-react-search.md) for a setup guide.
