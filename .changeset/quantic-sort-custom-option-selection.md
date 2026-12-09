---
'@coveo/quantic': minor
---

`c-quantic-sort` now checks the selected custom sort option and shows its label. It used to match each `c-quantic-sort-option` by its `value`, so unless `value` was exactly the sort expression that Headless returns, such as `date descending`, the dropdown showed that expression and no option was checked. `c-quantic-sort` now computes the value from the `criterion`, as it already did for its default options, so the `value` property of `c-quantic-sort-option` is ignored and deprecated, and setting it logs a deprecation warning once per page. Remove `value` from every `c-quantic-sort-option`: the next major version removes it.
