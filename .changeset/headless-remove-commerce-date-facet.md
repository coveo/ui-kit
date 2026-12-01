---
'@coveo/headless': major
'@coveo/headless-react': major
---

The commerce date facet is removed: the `DateFacet` controller and its types, `buildDateRange`, `loadDateFacetActions`, the `'dateRange'` member of `FacetType`, and the `df` and `dfExcluded` keys of `Parameters`. The Commerce API removes date range facets in June 2027, with no replacement. The facet generator no longer builds date range facets, and the `df` and `dfExcluded` URL parameters are ignored. Remove the date facet from your facet and breadcrumb rendering.

See the upgrade guide, "Commerce".
