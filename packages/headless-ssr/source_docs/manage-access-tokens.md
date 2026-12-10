---
title: Manage access tokens
group: Guides
slug: guides/manage-access-tokens
---

# Manage access tokens

When you render a Coveo experience on the server, you decide which access token each request uses.
This article explains how to set one token for your whole application, how to use a different token per request, and how to renew the token in the browser after hydration.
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
Configure `renewAccessToken` in the engine configuration: the engine calls it to get a new token when the current one is expired or about to expire, and retries a request once with a new token when the request is rejected as unauthorized.

The engine definition is shared by the server and the browser, so `renewAccessToken` runs in both places: on the server during `fetchStaticState()`, and in the browser after hydration.
A relative URL such as `fetch('/api/coveo-token')` only works in the browser: on the server there is no page origin to resolve it against, and the call fails.
Renew the token in a way that works in each place, for example:

```ts
// lib/engine.ts

export const {searchEngineDefinition} = defineSearchEngine({
  configuration: {
    organizationId: '<ORGANIZATION_ID>',
    accessToken: '<ACCESS_TOKEN>',
    renewAccessToken: async () => {
      if (typeof window === 'undefined') {
        // On the server: generate the token directly, without an HTTP round trip.
        const {generateSearchToken} = await import('./search-token.server.js');
        return generateSearchToken();
      }
      // In the browser: ask your own endpoint, which generates the token on the server.
      const response = await fetch('/api/coveo-token');
      const {token} = await response.json();
      return token;
    },
  },
  controllers: {
    // ...
  },
});
```

`generateSearchToken()` stands for your server-side token generation, which uses an API key that must never reach the browser.
The dynamic `import()` keeps that module out of the browser bundle; with Next.js, you can also mark it with `import 'server-only'`.
Alternatively, call your token endpoint with an absolute URL on the server.

`renewAccessToken` is part of the configuration, so every engine built from the definition renews its own token without changing anything shared between requests.

## Summary

| What you want to do               | How                                                          |
| --------------------------------- | ------------------------------------------------------------ |
| Use one token for every request   | Set `accessToken` in the engine definition `configuration`.  |
| Use a different token per request | Pass `accessToken` to `fetchStaticState()`.                  |
| Renew an expiring token           | Set a server-safe `renewAccessToken` in the `configuration`. |
