---
'@coveo/headless': patch
---

Fix a stale `clientId` in requests when a custom `navigatorContextProvider` returns a new value after the engine starts. Commerce requests could send an empty `clientId` with `capture: true`, which the Commerce API rejects with `CLIENT_ID_REQUIRED`. Search requests with `analyticsMode: 'next'` had the same stale `clientId`. Headless now calls the provider each time it needs a value, so the provider should be fast and return the same values until the context changes.
