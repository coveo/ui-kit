---
'@coveo/atomic': patch
---

On desktop, `atomic-search-layout` and `atomic-commerce-layout` keep the facets column when a query returns no results or fails, so the main section no longer jumps left and widens when the response arrives. The facets section stays hidden in those states, and the no-results and error messages are centered in the main column.
