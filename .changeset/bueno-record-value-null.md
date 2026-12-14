---
'@coveo/bueno': patch
---

`RecordValue` now treats `null` as a missing value, as `ArrayValue` does, instead of throwing a `TypeError` when its schema lists values. An optional record accepts `null`, and a required one returns a "value is required" message. In Headless, an engine option such as `analytics: null` or `search: null` no longer crashes `buildSearchEngine`, and `null` in a required option, such as the commerce engine's `analytics`, now throws a `SchemaValidationError` that names it.
