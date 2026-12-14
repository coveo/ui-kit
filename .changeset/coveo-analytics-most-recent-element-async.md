---
'coveo.analytics': minor
---

`HistoryStore` adds `getMostRecentElementAsync()`, which returns the most recent history element, or `null` when the history is empty, reading the storage asynchronously so it also works in React Native. The synchronous `getMostRecentElement()` is now deprecated and will be removed in the next major version: use `getMostRecentElementAsync()` instead.
