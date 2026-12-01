---
'@coveo/headless': major
'@coveo/headless-react': major
---

Commerce facet values no longer expose `isAutoSelected` and `isSuggested`, and regular and numeric facet values no longer expose `moreValuesAvailable`: the Commerce API stops returning them in June 2027. Use `canShowMoreValues` in the facet state to know whether more values are available. `loadCoreFacetActions` no longer returns `updateCoreFacetIsFieldExpanded` and `updateAutoSelectionForAllCoreFacets`, which set request properties that the Commerce API ignores. Use the `showMoreValues` and `showLessValues` methods of the facet controller instead of the first, and remove calls to the second.

See the upgrade guide, "Commerce", and the Headless React upgrade guide, "Server-side rendering".
