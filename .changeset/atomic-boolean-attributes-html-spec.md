---
'@coveo/atomic': major
'@coveo/atomic-react': major
'@coveo/atomic-angular': major
---

Every Atomic boolean option is now off by default, except `stop-propagation` on the result and product components, and boolean attributes follow the HTML standard. The options that v3 turned on by default are removed in favor of the attributes that turn them off, which v3 already supports: for example, `clear-filters` on the search boxes is replaced by `disable-clear-filters`, `analytics` on the interfaces by `disable-analytics`, and `filter-facet-count` on the facets by `disable-facet-count-filtering`. A boolean attribute set to `"false"` now turns its option on: remove the attribute instead.

See the upgrade guide, "Boolean attributes that default to `true`" and "Boolean attributes set to `"false"`".
