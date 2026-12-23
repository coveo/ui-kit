---
title: Getting Started with Search
group: Getting Started
slug: getting-started/search
---

# Getting started with search

This guide renders a search page on the server and hydrates it in the browser with `@coveo/headless-ssr`, without depending on a UI framework.
If you use React, see [Getting started with React search](./getting-started-react-search.md).

## Prerequisites

- You're familiar with Coveo Headless engines and controllers.
  See the [Headless usage documentation](https://docs.coveo.com/en/headless/latest/usage/) for an introduction.
- You have Node.js 24 (24.11.0 or later) installed.

## Install

Install `@coveo/headless-ssr` with npm (or any other package manager, such as pnpm or Yarn):

```bash
npm install @coveo/headless-ssr@{{packageVersion}}
```

> [!TIP]
>
> We recommend pinning your `@coveo/headless-ssr` dependency to a specific version to avoid unexpected changes.

> [!NOTE]
>
> If you use TypeScript, note that Headless doesn't support the `classic` or `node10`/`node` `moduleResolution` options.

## Define the search engine

Create and export an engine definition in a file shared by the server and the browser.
It holds the engine configuration and the controllers of the page:

```ts
// lib/engine.ts

import {
  defineFacet,
  defineResultList,
  defineSearchBox,
  defineSearchEngine,
  getSampleSearchEngineConfiguration,
  type InferHydratedState,
  type InferStaticState,
} from '@coveo/headless-ssr';

export const {searchEngineDefinition} = defineSearchEngine({
  configuration: await getSampleSearchEngineConfiguration(),
  controllers: {
    searchBox: defineSearchBox(),
    resultList: defineResultList(),
    authorFacet: defineFacet({options: {facetId: 'author', field: 'author'}}),
  },
});

export type SearchStaticState = InferStaticState<typeof searchEngineDefinition>;
export type SearchHydratedState = InferHydratedState<typeof searchEngineDefinition>;
```

`getSampleSearchEngineConfiguration()` fetches the public Coveo sample credentials from the Coveo CDN.
For production, replace it with your own organization ID and a [search token](https://docs.coveo.com/en/56/):

```ts
export const {searchEngineDefinition} = defineSearchEngine({
  configuration: {
    organizationId: '<ORGANIZATION_ID>',
    accessToken: '<ACCESS_TOKEN>',
  },
  controllers: {
    // ...
  },
});
```

Every engine definition also includes two built-in controllers, `parameterManager` and `context`, so you don't declare them.

`defineSearchEngine()` also returns a `standaloneEngineDefinition`, for pages that show standalone controllers (such as a standalone search box) and don't execute a search on the server.

## Fetch the static state on the server

For each request, build the navigator context of the visitor with `buildNavigatorContext()`, read the search parameters of the URL, and pass both to `fetchStaticState()`.
The following example uses [Express](https://expressjs.com/):

```ts
// server.ts

import {buildNavigatorContext, buildSSRSearchParameterSerializer} from '@coveo/headless-ssr';
import express from 'express';
import {searchEngineDefinition} from './lib/engine.js';

const app = express();

app.get('/search', async (req, res) => {
  const url = new URL(req.originalUrl, `${req.protocol}://${req.get('host')}`);
  const {toSearchParameters} = buildSSRSearchParameterSerializer();

  const staticState = await searchEngineDefinition.fetchStaticState({
    navigatorContext: buildNavigatorContext({
      headers: req.headers,
      location: url.href,
      clientId: getClientId(req), // The visitor's client ID, if they agreed to analytics.
    }),
    searchParams: toSearchParameters(url.searchParams),
  });

  res.send(renderPage(staticState));
});
```

`renderPage()` stands for your own rendering code.
It renders the HTML from the state of each controller (for example, `staticState.controllers.resultList.state.results`) and embeds the static state in the page, for example in a JSON data island.
`escapeHtml()` and `renderResults()` stand for your own HTML escaping and rendering:

```ts
function renderPage(staticState: SearchStaticState) {
  const json = JSON.stringify(staticState).replace(/</g, '\\u003c');
  return `<!doctype html>
<html>
  <body>
    <form role="search">
      <input type="search" aria-label="Search" value="${escapeHtml(staticState.controllers.searchBox.state.value)}" />
    </form>
    <main id="app">${renderResults(staticState.controllers.resultList.state.results)}</main>
    <script id="static-state" type="application/json">${json}</script>
    <script type="module" src="/client.js"></script>
  </body>
</html>`;
}
```

> [!NOTE]
>
> The static state carries the facts it was fetched with, including the per-request access token if you passed one.
> Don't cache a page whose static state carries a per-user token.
> See [Manage access tokens](./manage-access-tokens.md).

## Hydrate the static state in the browser

In the browser, read the static state and pass it, as is, to `hydrateStaticState()`.
It returns the engine and the live controllers, which you subscribe to and call to make the page interactive:

```ts
// client.ts

import {searchEngineDefinition, type SearchStaticState} from './lib/engine.js';

const staticState: SearchStaticState = JSON.parse(
  document.getElementById('static-state')!.textContent!
);

const {controllers} = await searchEngineDefinition.hydrateStaticState(staticState);

controllers.resultList.subscribe(() => {
  renderResultsInto(document.getElementById('app')!, controllers.resultList.state.results);
});

const form = document.querySelector('form')!;
const input = form.querySelector('input')!;

form.addEventListener('submit', (event) => {
  event.preventDefault();
  controllers.searchBox.updateText(input.value);
  controllers.searchBox.submit();
});
```

`renderResultsInto()` stands for your own code that renders the results into the page, as `renderResults()` did on the server.

## Samples

- [Search with Next.js](https://github.com/coveo/ui-kit/tree/main/samples/headless-ssr/search-nextjs-v4): the `/generic` route hydrates the static state by hand, as an Angular, Vue or plain Node.js application does.
- [Commerce with Express](https://github.com/coveo/ui-kit/tree/main/samples/headless-ssr/commerce-express-v4): the same flow for a commerce storefront.

## What's next?

- [Implement search parameter support](./implement-search-parameter-support.md)
- [Send context](./send-context.md)
- [Manage access tokens](./manage-access-tokens.md)
