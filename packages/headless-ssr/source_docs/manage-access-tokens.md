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

## Renew the token in the browser

After hydration, the engine keeps running in the browser, so its token eventually expires.
Configure `renewAccessToken` in the engine configuration: the engine calls it to get a new token when the current one is expired or about to expire, and retries a request once with a new token when the request is rejected as unauthorized.

```ts
// lib/engine.ts

export const {searchEngineDefinition} = defineSearchEngine({
  configuration: {
    organizationId: '<ORGANIZATION_ID>',
    accessToken: '<ACCESS_TOKEN>',
    renewAccessToken: async () => {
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

`renewAccessToken` is part of the configuration, so every engine built from the definition, on the server and in the browser, can renew its token without changing anything shared between requests.

## Summary

| What you want to do               | How                                                         |
| --------------------------------- | ----------------------------------------------------------- |
| Use one token for every request   | Set `accessToken` in the engine definition `configuration`. |
| Use a different token per request | Pass `accessToken` to `fetchStaticState()`.                 |
| Renew an expiring token           | Set `renewAccessToken` in the engine `configuration`.       |
