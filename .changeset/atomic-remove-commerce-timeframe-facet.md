---
'@coveo/atomic': major
'@coveo/atomic-react': major
'@coveo/atomic-angular': major
---

The `atomic-commerce-timeframe-facet` component is removed, along with its React and Angular wrappers. The Commerce API removes date range facets in June 2027, with no replacement, so `atomic-commerce-facets` and `atomic-commerce-breadbox` no longer display them. Remove the date range facets from your commerce facet configuration, and any code that uses or styles this component.

See the upgrade guide, "Facets".
