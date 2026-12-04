---
'@coveo/headless': minor
---

Commerce facet value exclusion is deprecated, with no replacement: the Commerce API doesn't support it. It ignores an excluded value and returns it as idle, so exclusion has no effect. This covers the `toggleExclude`, `toggleSingleExclude` and `isValueExcluded` methods of regular and numeric commerce facets, the `exclude` and `singleExclude` methods of the regular commerce facet's `facetSearch`, the `toggleExcludeFacetValue` and `toggleExcludeNumericFacetValue` action creators of `loadRegularFacetActions` and `loadNumericFacetActions` with their payload types, and the `fExcluded`, `nfExcluded` and `mnfExcluded` keys of `Parameters`. Calling one of these methods or action creators now logs a deprecation warning once per engine. Remove facet value exclusion from your commerce interface before you upgrade to the next major version, which removes these members.
