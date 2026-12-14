---
'@coveo/headless': minor
---

The commerce facet properties that the Commerce API ignores or always returns with the same value are deprecated, with no replacement. On the commerce facet requests of the engine state, they are `preventAutoSelect`, `domain` on numerical facets and `delimitingCharacter` on hierarchical facets. In the commerce facet responses, they are `increment` in the `domain` of numerical facets, which is always `0`, and `delimitingCharacter` on hierarchical facets, which is always `|`. Headless keeps sending the request properties until the next major version, which stops sending them and removes all five. Remove any code that reads or sets them, including in a `preprocessRequest` hook.
