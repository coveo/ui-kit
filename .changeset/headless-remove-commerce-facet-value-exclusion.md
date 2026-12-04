---
'@coveo/headless': major
'@coveo/headless-react': major
---

Commerce facets no longer support excluding values: the Commerce API doesn't support facet value exclusion: it ignores an excluded value and returns it as `idle`. The regular and numeric facet controllers no longer expose `toggleExclude`, `toggleSingleExclude` and `isValueExcluded`, and the regular facet's `facetSearch` no longer exposes `exclude` and `singleExclude`. `loadRegularFacetActions` and `loadNumericFacetActions` no longer return `toggleExcludeFacetValue` and `toggleExcludeNumericFacetValue`, the `ToggleExcludeFacetValuePayload` and `ToggleExcludeNumericFacetValuePayload` types are removed, and the regular and numeric facet actions reject an `'excluded'` state. The `fExcluded`, `nfExcluded` and `mnfExcluded` keys of `Parameters` are removed, and the matching URL parameters are ignored and removed from the URL, like the `df` and `lf` parameters of the retired facets. Remove the exclusion controls from your commerce facets and breadcrumbs.

See the upgrade guide, "Commerce", and the Headless React upgrade guide, "Server-side rendering".
