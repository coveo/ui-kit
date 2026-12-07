---
'@coveo/quantic': patch
---

Facets inside a `quantic-facet-manager` keep updating after the facet manager reorders them. Moving a facet in the DOM disconnects and reconnects it, and the facet now subscribes to its Headless controllers again when it reconnects.
