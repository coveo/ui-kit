---
'@coveo/atomic': major
'@coveo/atomic-react': major
'@coveo/atomic-angular': major
---

Every Atomic boolean attribute now follows the HTML standard: it's off when absent and on when present, whatever its value. The options that were on by default stay on, but you now turn them off with an attribute that v3 already supports: for example, `clear-filters` on the search boxes is replaced by `disable-clear-filters`, `analytics` on the interfaces by `disable-analytics`, and `filter-facet-count` on the facets by `disable-facet-count-filtering`. A boolean attribute set to `"false"` now turns its option on: remove the attribute instead. `stop-propagation` on the result and product components is the exception: without it, the links still stop click propagation, so set the `stopPropagation` property to `false` to let them bubble. Replace `searchInterface.analytics = consentGiven` with `searchInterface.disableAnalytics = !consentGiven`.

See the upgrade guide, "Boolean attributes that default to `true`" and "Boolean attributes set to `"false"`".
