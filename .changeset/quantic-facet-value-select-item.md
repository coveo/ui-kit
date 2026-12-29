---
'@coveo/quantic': minor
---

`c-quantic-facet-value` and `c-quantic-category-facet-value` now also send the clicked facet value in the `detail.item` of their `quantic__selectvalue` event, next to its displayed caption in `detail.value`. The Quantic facets find the clicked value by its own fields instead of its caption, so clicking one of two values that show the same caption no longer selects the other one. `detail.value` is deprecated and will be removed in the next major version: in a custom component that listens to `quantic__selectvalue`, read `evt.detail.item` instead.
