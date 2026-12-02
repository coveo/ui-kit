---
'@coveo/headless': patch
---

Fix `fetchStaticState()` of the experimental commerce SSR sub-package so the search or listing request it sends keeps the facets, the sort and the page of `searchParams`. Building the context used to reset them after they were restored, so a shared or reloaded URL rendered the unfiltered first page while the parameter manager still reported the URL's parameters. No change to your code is needed.
