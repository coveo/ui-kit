---
'@coveo/atomic': patch
---

`atomic-commerce-facet` no longer wires its facet values to the exclusion methods that Headless removes from commerce facets. `atomic-commerce-numeric-facet` no longer documents a `value-exclude-button` part, and `atomic-commerce-breadbox` drops its styles for excluded values: neither component ever rendered them, so nothing changes on the page.
