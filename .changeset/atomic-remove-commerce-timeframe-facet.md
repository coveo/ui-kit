---
'@coveo/atomic': major
'@coveo/atomic-react': major
'@coveo/atomic-angular': major
---

The `atomic-commerce-timeframe-facet` component is removed, along with its React and Angular wrappers. The Commerce API removes date range facets in June 2027, with no replacement, so `atomic-commerce-facets` and `atomic-commerce-breadbox` no longer display them. Remove the component from your pages, and any style that targets its parts.

See the upgrade guide, "Facets".
