---
'@coveo/quantic': major
---

`c-quantic-facet-value` and `c-quantic-category-facet-value` now send the clicked facet value object in the `detail.item` of their `quantic__selectvalue` event, instead of its displayed caption in `detail.value`. The Quantic facets find the clicked value by its own fields, so clicking one of two values that show the same caption no longer selects the other one. In a custom component that listens to `quantic__selectvalue`, read `evt.detail.item` instead of `evt.detail.value`.

See the upgrade guide, "`quantic__selectvalue` of the Quantic facet values".
