---
'@coveo/headless': patch
---

In the experimental commerce SSR sub-package, the facet generator now reads each facet's state from the facet controllers it builds, so the server renders the same facets as the client shows after hydration. No code change is needed.
