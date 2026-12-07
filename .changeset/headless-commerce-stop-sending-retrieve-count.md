---
'@coveo/headless': major
'@coveo/headless-react': major
---

Commerce category facets no longer send `retrieveCount`: the Commerce API stops reading it in June 2027 and counts the child values of a selected category with `numberOfValues`, which already carries the same count. `ToggleSelectCategoryFacetValuePayload` no longer has a `retrieveCount` property. Remove it from your calls to `toggleSelectCategoryFacetValue`, and read `numberOfValues` instead of `retrieveCount` in a `preprocessRequest` hook.

See the upgrade guide, "Commerce", and the Headless React upgrade guide, "Server-side rendering".
