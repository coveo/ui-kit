---
'@coveo/headless': major
---

The `GeneratedAnswer` controller, in the search and insight sub-packages, no longer has the `show()` and `hide()` methods, the `isVisible` state property or the `isVisible` option of `initialState`: the answer is always shown. The show and hide analytics events are no longer logged, and Coveo Usage Analytics search events no longer include the `showGeneratedAnswer` custom data. Remove these calls and options. To save space, use `collapse()` and `expand()` instead.

See the upgrade guide, "Generated answer".
