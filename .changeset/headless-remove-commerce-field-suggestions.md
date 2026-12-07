---
'@coveo/headless': major
---

The commerce sub-package no longer exports the alpha field suggestion APIs: `buildFieldSuggestionsGenerator`, `FieldSuggestionsGenerator`, `GeneratedFieldSuggestionsControllers`, `CategoryFieldSuggestions` and `CategoryFieldSuggestionsState`. Use `buildFilterSuggestionsGenerator` instead, and read its controllers from `filterSuggestions` rather than `fieldSuggestions`.

See the upgrade guide, "Commerce".
