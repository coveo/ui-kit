---
'@coveo/quantic': patch
---

Every Quantic Lightning web component now uses API version 65.0, the same version as the Quantic project. Before, components used versions from 52.0 to 66.0, so the LWC compiler treated some of them differently. The public API of the components doesn't change, but from API version 61.0 a component moved in the DOM is disconnected and reconnected. Facets inside a `quantic-facet-manager` now subscribe to their Headless controllers again when the facet manager reorders them, so they keep updating.
