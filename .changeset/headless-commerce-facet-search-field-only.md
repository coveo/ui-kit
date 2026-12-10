---
'@coveo/headless': major
'@coveo/headless-react': major
---

Commerce facet value searches no longer send `facetId`: they identify the facet by `field` alone, which is what the Commerce API reads. In a `preprocessRequest` hook, read or set `field` instead of `facetId` on these requests.
See the upgrade guide, "Commerce", and the Headless React upgrade guide, "Server-side rendering".
