---
'@coveo/headless': major
---

The `registerFacet`, `registerCategoryFacet`, `registerDateFacet` and `registerNumericFacet` payloads no longer accept `activeTab`, which Headless never read: remove it. The facet controllers no longer add it to the facets of the Search API request, so a `preprocessRequest` hook no longer finds it there. To know the active tab, read the state of the `TabManager` controller.

See the upgrade guide, "Search", and the "Upgrade from Headless React 2.x" guide, "Server-side rendering".
