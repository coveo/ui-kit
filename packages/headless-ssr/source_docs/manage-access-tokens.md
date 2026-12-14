---
title: Manage access tokens
group: Guides
slug: guides/manage-access-tokens
---

# Manage access tokens

When you render a Coveo experience on the server, you decide which access token each request uses.
This article explains how to set one token for your whole application, how to use a different token per request, and how to renew an expiring token on the server and in the browser.
It applies to search and commerce engine definitions alike.

> [!NOTE]
>
> Use a [search token](https://docs.coveo.com/en/56/) rather than an API key in a server-side rendered application.
> The static state carries the token to the browser, and search tokens are scoped and short-lived.
> Never send an API key to the browser.

## Use one token for every request

If a single token is valid for every visitor (for example, a public search token), set it once in the `configuration` of the engine definition:

```ts
// lib/engine.ts

import {defineSearchEngine} from '@coveo/headless-ssr';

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

Every request uses this token unless you pass another one to `fetchStaticState()`.

## Use a token per request

In a multi-tenant application, each request may need its own token, for example a search token generated for the authenticated user.
Pass it as the `accessToken` option of `fetchStaticState()`:

```ts
// server.ts

const staticState = await searchEngineDefinition.fetchStaticState({
  navigatorContext,
  accessToken: await getSearchTokenForUser(request), // Your token generation logic.
});
```

The token applies to this request only: the engine definition is shared by every request the server handles, and it stays unchanged.
When you omit `accessToken`, the request uses the token of the engine definition's configuration.

The static state carries the token, so the engine that `hydrateStaticState()` builds in the browser uses it too.
With React, the provider built with `buildProviderWithDefinition()` hydrates the static state for you.
You don't have to pass the token again.

> [!IMPORTANT]
>
> Because the static state carries the per-request token, don't cache a response whose static state carries a per-user token, or one user's token would be served to another.

## Renew an expiring token

An engine's token eventually expires: in the browser, the hydrated engine keeps running for the rest of the visit, and on the server, the token of the configuration can expire while the server runs.
Configure `renewAccessToken` in the engine configuration. The engine calls it in two cases:

- Before it sends a request, when the current token is a search token (a JWT) that is expired or expires within a minute.
  It then sends the request with the new token. An API key has no expiry, so it isn't renewed this way.
- When the Coveo API rejects a request as unauthorized (HTTP 401 or 419).
  The engine then sends the request again with the new token.
  Each renewal after a rejected request counts as an attempt. After five attempts in quick succession, the engine stops resending the rejected request and reports the unauthorized error in its state.
  The count starts over once 500 milliseconds pass without a new attempt, so a later rejected request gets five new attempts: there is no overall limit on renewals.

The server and the browser renew the token differently:

- In the browser, `renewAccessToken` asks your own endpoint, which generates the token on the server.
  A relative URL such as `fetch('/api/coveo-token')` works there, but not on the server, which has no page origin to resolve it against.
- On the server, `renewAccessToken` generates the token directly.
  That code uses credentials, such as an API key, that must never reach the browser.

So the shared engine configuration holds no renewal function: the server and the browser each build their own engine definition from it, and inject their own `renewAccessToken`.

The shared configuration, imported by both sides, holds no secret:

```ts
// lib/engine-config.ts (shared)

import {
  defineResultList,
  defineSearchBox,
  type SearchEngineDefinitionOptions,
} from '@coveo/headless-ssr';

export const config = {
  configuration: {
    organizationId: '<ORGANIZATION_ID>',
    accessToken: '<ACCESS_TOKEN>',
  },
  controllers: {
    searchBox: defineSearchBox(),
    resultList: defineResultList(),
  },
} satisfies SearchEngineDefinitionOptions;
```

The server-only modules generate the token and build the engine definition that fetches the static state.
The token module keeps the token it generated until it nears its expiry, so the server doesn't generate one per request:

```ts
// lib/search-token.server.ts (server only)

const TOKEN_LIFETIME_MS = 60 * 60 * 1000; // The validity you request for each token.
const RENEWAL_MARGIN_MS = 5 * 60 * 1000;

let cached: {token: string; expiresAt: number} | undefined;
let pending: Promise<string> | undefined;

export function getSearchToken({refresh = false} = {}): Promise<string> {
  if (!refresh && cached && cached.expiresAt - RENEWAL_MARGIN_MS > Date.now()) {
    return Promise.resolve(cached.token);
  }
  pending ??= requestSearchToken(process.env.COVEO_API_KEY!, TOKEN_LIFETIME_MS)
    .then((token) => {
      cached = {token, expiresAt: Date.now() + TOKEN_LIFETIME_MS};
      return token;
    })
    .finally(() => {
      pending = undefined;
    });
  return pending;
}
```

Requests that arrive while a token is being generated share that call (`pending`), so a burst of requests generates one token, not one each.

`requestSearchToken()` stands for your call to the [search token API](https://docs.coveo.com/en/56/), authenticated with an API key read from the server's environment.
This cache holds one token for every visitor; if your tokens are per user, cache them per user, or not at all.

```ts
// lib/engine.server.ts (server only)

import {defineSearchEngine} from '@coveo/headless-ssr';
import {config} from './engine-config';
import {getSearchToken} from './search-token.server';

export const {searchEngineDefinition: serverSearchEngineDefinition} = defineSearchEngine({
  ...config,
  configuration: {
    ...config.configuration,
    renewAccessToken: () => getSearchToken({refresh: true}),
  },
});
```

The browser module builds the engine definition that hydrates the static state:

```ts
// lib/engine.ts (browser)

import {defineSearchEngine} from '@coveo/headless-ssr';
import {config} from './engine-config';

export const {searchEngineDefinition} = defineSearchEngine({
  ...config,
  configuration: {
    ...config.configuration,
    renewAccessToken: async () => {
      const response = await fetch('/api/coveo-token');
      const {token} = await response.json();
      return token;
    },
  },
});
```

Each `fetchStaticState()` call builds a new engine, which starts from the `accessToken` of the configuration.
Once that token expires, every request would generate a new token and drop it, and the browser would generate another one when it hydrates.
So on the server, pass the current token to `fetchStaticState()` as `accessToken`: the request uses it, and the static state carries it to the browser, which then has a valid token from the start:

```ts
// server.ts (server only)

import {serverSearchEngineDefinition} from './lib/engine.server';
import {getSearchToken} from './lib/search-token.server';

const staticState = await serverSearchEngineDefinition.fetchStaticState({
  navigatorContext,
  accessToken: await getSearchToken(),
});
```

The browser passes the static state, as is, to `searchEngineDefinition.hydrateStaticState()`.
Both definitions are built from the same configuration and controllers, so the static state of one hydrates with the other.
With React, build the hooks and the provider from the browser module's definition (`defineSearchEngine()` of `@coveo/headless-ssr/react`), and fetch the static state with the server module's definition.

> [!IMPORTANT]
>
> Never import `lib/search-token.server.ts`, `lib/engine.server.ts` or `server.ts` from code that runs in the browser, directly or through another module, and never import them from `lib/engine-config.ts`.
> React Router refuses to bundle modules whose name ends in `.server.ts` for the browser, which protects `lib/search-token.server.ts` and `lib/engine.server.ts`, but not `server.ts`.
> Keep `server.ts`, and with other frameworks all three modules, out of every file your browser bundle starts from.

> [!TIP]
>
> With Next.js, add `import 'server-only';` at the top of `lib/search-token.server.ts` and `lib/engine.server.ts`.
> The [`server-only`](https://www.npmjs.com/package/server-only) package then makes the build fail when a browser module imports them.
> Only add it with Next.js: outside Next.js, importing `server-only` throws, so the server would crash at startup.

`renewAccessToken` is part of each engine configuration, so every engine renews its own token without changing anything shared between requests.

## Summary

| What you want to do               | How                                                                                                              |
| --------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| Use one token for every request   | Set `accessToken` in the engine definition `configuration`.                                                      |
| Use a different token per request | Pass `accessToken` to `fetchStaticState()`.                                                                      |
| Renew an expiring token           | Set a server-safe `renewAccessToken` in the `configuration`, and pass the current token to `fetchStaticState()`. |
