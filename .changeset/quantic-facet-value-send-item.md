---
'@coveo/quantic': minor
---

`c-quantic-facet-value` and `c-quantic-category-facet-value` now also send the clicked facet value in the `detail.item` of their `quantic__selectvalue` event. The Quantic facets find the clicked value by its own fields, so clicking one of two values that show the same caption no longer selects the other one.

`detail.value`, the displayed caption, is deprecated: reading it logs a warning, and the next major version removes it. In a custom component that listens to `quantic__selectvalue`, read `evt.detail.item` and find the value by its own fields: `value` for a facet value, `value` and `path` for a category facet value, `start` and `end` for a numeric or date range.
