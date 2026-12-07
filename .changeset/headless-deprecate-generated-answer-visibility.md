---
'@coveo/headless': minor
---

Deprecate the `show()` and `hide()` methods, the `isVisible` state property and the `isVisible` option of `initialState` of the `GeneratedAnswer` controller, in the search and insight sub-packages. Version 4 removes them, and the generated answer is always shown. Calling `show()` or `hide()`, or setting `initialState.isVisible` to `false`, now logs a warning through the engine logger, once per engine. To save space, use `collapse()` and `expand()` instead.
