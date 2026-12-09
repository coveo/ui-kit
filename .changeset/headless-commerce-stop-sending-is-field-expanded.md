---
'@coveo/headless': major
'@coveo/headless-react': major
---

Commerce facets no longer send `isFieldExpanded`, which the Commerce API only copies back to the response and removes from both in June 2027. The commerce facet requests of the engine state no longer have it, the commerce facet response types no longer declare it, and a `preprocessRequest` hook no longer finds it on the facets of search, listing and facet value search requests. Remove the code that reads or sets it.

See the upgrade guide, "Commerce", and the Headless React upgrade guide, "Server-side rendering".
