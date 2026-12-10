---
'@coveo/headless': major
'@coveo/headless-react': major
---

Commerce category facets no longer send `retrieveCount`: the Commerce API stops reading it in June 2027 and counts the child values of a selected category with `numberOfValues`. After a show more, a category picked from facet search or a category filter suggestion now shows the initial number of child values, where v3 kept the larger count. `ToggleSelectCategoryFacetValuePayload` no longer has a `retrieveCount` property. Remove it from your calls to `toggleSelectCategoryFacetValue`, and read `numberOfValues` instead of `retrieveCount` in a `preprocessRequest` hook.

See the upgrade guide, "Commerce", and the Headless React upgrade guide, "Server-side rendering".
