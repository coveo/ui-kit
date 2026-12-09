---
'@coveo/headless': minor
---

The `loading` property of the insight attached results is deprecated, in the `AttachedResults` controller state, the `attachedResults` engine state and the `setAttachedResults` action payload. Headless never uses it, and the next major version removes it with no replacement. Stop reading it, omit it from the `setAttachedResults` payload, and track the loading of your attached results in your own code. Passing it to `setAttachedResults` now logs a deprecation warning once per engine.
