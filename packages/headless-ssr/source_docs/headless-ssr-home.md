---
title: Home
slug: index
---

# Use the Headless SSR library

`@coveo/headless-ssr` adds server-side rendering (SSR) to [Coveo Headless](https://docs.coveo.com/en/headless/latest/): fetch the state of a page on the server, render it, then hydrate it in the browser to make it interactive.

Import from the entry point that matches your page:

| Import from                          | For                             |
| ------------------------------------ | ------------------------------- |
| `@coveo/headless-ssr`                | Search pages                    |
| `@coveo/headless-ssr/commerce`       | Commerce storefronts            |
| `@coveo/headless-ssr/react`          | Search pages with React         |
| `@coveo/headless-ssr/react/commerce` | Commerce storefronts with React |

The `react` entry points include everything their framework-agnostic counterpart exports, plus the React providers and hooks.

> [!NOTE]
>
> `@coveo/headless-ssr` depends on the exact version of `@coveo/headless` it is released with.
> If your application also imports `@coveo/headless`, install the same version of both packages.

## Where to start

- [Server-side rendering](./server-side-rendering.md) explains the engine definition, the static state and the hydrated state.
- [Getting started with search](./getting-started-search.md) and [getting started with commerce](./getting-started-commerce.md) work with any framework.
- [Getting started with React search](./getting-started-react-search.md) and [getting started with React commerce](./getting-started-react-commerce.md) use the React providers and hooks.

## Samples

The `-v4` samples in [samples/headless-ssr](https://github.com/coveo/ui-kit/tree/main/samples/headless-ssr) show complete applications:

- [Search with Next.js](https://github.com/coveo/ui-kit/tree/main/samples/headless-ssr/search-nextjs-v4), with and without the React wrapper.
- [Commerce with Next.js](https://github.com/coveo/ui-kit/tree/main/samples/headless-ssr/commerce-nextjs-v4).
- [Commerce with React Router](https://github.com/coveo/ui-kit/tree/main/samples/headless-ssr/commerce-react-router-v4).
- [Commerce with Express](https://github.com/coveo/ui-kit/tree/main/samples/headless-ssr/commerce-express-v4), without a UI framework.
