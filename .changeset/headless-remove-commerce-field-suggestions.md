---
'@coveo/headless': major
---

The commerce sub-package no longer exports the alpha field suggestion APIs: `buildFieldSuggestionsGenerator`, `FieldSuggestionsGenerator`, `GeneratedFieldSuggestionsControllers`, `CategoryFieldSuggestions` and `CategoryFieldSuggestionsState`. Use `buildFilterSuggestionsGenerator` instead and read its controllers from `filterSuggestions`. These controllers also cover regular facets, so check their `type`. Call `updateQuery` instead of `updateText` and `search`. Their `select` method also clears the selected facet values and sets the query before it runs the search; from a standalone search box, use `getSearchParameters` instead.

See the upgrade guide, "Commerce field suggestions".
