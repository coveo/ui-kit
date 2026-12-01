---
'@coveo/headless': patch
---

Commerce facet value searches now always send `field`. When the facet was no longer in the latest response, for example while a visitor kept typing in a category facet's search box or in a field suggestion, the request sent `facetId` alone, and the Commerce API plans to require `field` from June 2027. The request now sends the facet ID as `field` too. The Commerce API already uses the facet ID as the field to search, so the same values come back.
