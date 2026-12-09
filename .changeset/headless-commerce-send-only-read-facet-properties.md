---
'@coveo/headless': major
'@coveo/headless-react': major
---

Commerce search, listing and facet value search requests now send only the facet properties that the Commerce API reads: `field`, `type` and `values` on every facet, `numberOfValues` on regular and hierarchical facets, `freezeCurrentValues` on regular facets and `interval` on numerical facets. Facet values restored from a shared link or built from a numeric response no longer carry `isAutoSelected`, `isSuggested` or `moreValuesAvailable`. A `preprocessRequest` hook no longer finds the other facet properties, such as `facetId`, `displayName` or `preventAutoSelect`: identify a facet by its `field`. The commerce facet requests of the engine state no longer have `preventAutoSelect`, `domain` or `delimitingCharacter`, and the commerce facet response types no longer declare `domain.increment` or `delimitingCharacter`: remove the code that reads or sets them.

See the upgrade guide, "Commerce", and the Headless React upgrade guide, "Server-side rendering".
