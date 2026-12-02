---
'@coveo/headless': patch
---

In the experimental commerce SSR sub-package, the facet generator now reads each facet's state from the facet controllers it builds, so its state matches what the client shows after hydration. Each facet's `isLoading` now follows the requests, where it used to keep the value it had when the facet generator was built.
