---
title: Send context
group: Guides
slug: guides/send-context
---

# Send context

Custom context values, such as the segment of the visitor, let the Coveo query pipeline personalize the results.
Every search engine definition includes a built-in `context` controller, so you don't declare one.

> [!NOTE]
>
> This article covers the custom context of search pages.
> For commerce, pass the commerce context (language, country, currency and page URL) as the `context` option of `fetchStaticState()`, and read it with the built-in `context` controller (`useCommerceContext` with React).

## Send context from the server

Pass the context values of the request as the `context` option of `fetchStaticState()`:

```ts
// server.ts

const staticState = await searchEngineDefinition.fetchStaticState({
  navigatorContext,
  context: {
    region: 'Canada',
    role: getRole(request),
  },
});
```

The values are added to every search request, starting with the one `fetchStaticState()` executes.
The static state carries them, so the hydrated engine keeps sending them from the browser.

## Change the context in the browser

Once the page is hydrated, the `context` controller can change the values.

With `@coveo/headless-ssr/react`, use the `useSearchContext` hook of the engine definition (the built-in `context` controller is exposed as `useSearchContext` so that it doesn't shadow React's `useContext`):

```ts
// lib/engine.ts

export const {
  searchEngineDefinition,
  controllers: {useSearchContext},
} = defineSearchEngine({
  // ...
});
```

```tsx
// components/region-selector.tsx

'use client';

import {useSearchContext} from '../lib/engine';

export default function RegionSelector() {
  const {state, methods} = useSearchContext();

  return (
    <select
      aria-label="Region"
      value={String(state.values.region ?? '')}
      disabled={!methods}
      onChange={(e) => methods?.add('region', e.target.value)}
    >
      <option value="Canada">Canada</option>
      <option value="France">France</option>
    </select>
  );
}
```

Without React, use the `context` controller of the hydrated state:

```ts
const {controllers} = await searchEngineDefinition.hydrateStaticState(staticState);

controllers.context.add('region', 'France');
```

The new values apply to the next search requests.
