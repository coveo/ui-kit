---
'@coveo/headless-ssr': minor
---

`@coveo/headless-ssr/commerce` no longer exports the `ToggleExcludeFacetValuePayload` and `ToggleExcludeNumericFacetValuePayload` types, and its parameter serializer ignores the `fExcluded`, `nfExcluded` and `mnfExcluded` URL parameters and removes them from the URL. The Commerce API never supported facet value exclusion.
