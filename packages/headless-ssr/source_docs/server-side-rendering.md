---
title: Server-side rendering
group: Guides
slug: guides/server-side-rendering
---

# Server-side rendering

Server-side rendering (SSR) sends the browser a fully formed page: the server queries Coveo and renders the results, so the page displays as soon as it arrives and search engines can index it.
The browser then [hydrates](<https://en.wikipedia.org/wiki/Hydration_(web_development)>) the page, which attaches the Headless engine and its controllers so that the page becomes interactive.

## Prerequisites

You should know how to use [Headless](https://docs.coveo.com/en/lcdf0493/) engines and controllers.
See the [Headless usage documentation](https://docs.coveo.com/en/headless/latest/usage/) for an introduction.

## Core concepts

The SSR API revolves around three concepts:

1. **Engine definition**

   Created once, in a file shared by the server and the browser, with `defineSearchEngine()` or `defineCommerceEngine()`.
   It holds the engine configuration and the controllers of your pages, declared with `define*` functions such as `defineSearchBox()` rather than built with `build*` functions.

   It is shared by every request the server handles, so it never holds data that varies from one request to the next.

2. **Static state**

   Returned on the server by the engine definition's `fetchStaticState()`.
   You pass it the facts of the request: the navigator context, the search parameters of the URL, the custom context and, for commerce, the commerce context and the cart.
   It runs the request to Coveo and returns a serializable snapshot of every controller, which you render on the server and send to the browser.

   The static state also carries the facts it was fetched with, so the browser can hydrate it without having to know them.

3. **Hydrated state**

   Returned in the browser by the engine definition's `hydrateStaticState()`, which takes the static state as is.
   It contains the Headless engine and the live controllers, whose methods make the page interactive.

The sequence is always the same:

1. In a shared file: create and export an engine definition.
2. On the server: call `fetchStaticState()` with the facts of the request, render the page from the static state, and send both to the browser.
3. In the browser: pass the static state to `hydrateStaticState()`, then use the live controllers.

With React, the provider built with `buildProviderWithDefinition()` performs step 3 for you, and the controller hooks switch from the static state to the live controllers once the page is hydrated.

## What's next?

- [Getting started with search](./getting-started-search.md)
- [Getting started with commerce](./getting-started-commerce.md)
- [Getting started with React search](./getting-started-react-search.md)
- [Getting started with React commerce](./getting-started-react-commerce.md)
