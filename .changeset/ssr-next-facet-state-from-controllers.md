---
'@coveo/headless-ssr': patch
---

Compared with the experimental commerce SSR sub-package of `@coveo/headless`, the facet generator of `@coveo/headless-ssr/commerce` now reads each facet's state from the facet controllers it builds, so its state matches what the client shows after hydration. Each facet's `isLoading` now follows the requests, where it used to keep the value it had when the facet generator was built, so the facet generator also notifies its subscribers when a request starts, while each facet still holds the values of the previous response. While the parameters of the URL are being restored, a facet that the previous response didn't return appears with an empty display name and no values until the next response arrives. The engine that `hydrateStaticState()` returns now exposes the current `configuration` and `relay` of the engine, where it used to expose copies taken when it was built: a renewed access token, for example, now shows in `engine.configuration`.
