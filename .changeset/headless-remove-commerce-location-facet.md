---
'@coveo/headless': major
---

The deprecated commerce location facet members are removed from `@coveo/headless/commerce`: `loadLocationFacetActions`, `LocationFacetActionCreators`, `ToggleSelectLocationFacetValuePayload`, `LocationFacet`, `LocationFacetState`, `LocationFacetValue` and `LocationFacetValueRequest`. Commerce location facets were a retired experimental feature, and these members had no effect since v3. Delete any import of them. Links that carry `lf` URL parameters still load, and the parameters are still ignored and removed from the URL.

See the upgrade guide, "Commerce".
