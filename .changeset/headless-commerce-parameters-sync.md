---
'@coveo/headless': patch
---

A commerce parameter manager or URL manager built with `excludeDefaultParameters: true` now stays in sync with the engine in two cases. A context change, such as `setCurrency` on the `Context` controller, now clears the page, sort and facet parameters, as the engine does. It keeps the query, the page size and the manual numeric ranges, which the engine also keeps. Before, the manager kept returning the cleared parameters, so a URL could restore facet values the engine no longer applied. The SSR parameter managers always exclude default parameters, so SSR storefronts were affected. `updateNumericFacetValues` now replaces the facet's selected and excluded numeric range parameters with the values it receives.
