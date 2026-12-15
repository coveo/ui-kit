---
'@coveo/headless': major
---

The `loading` property of the insight attached results is removed from the `AttachedResults` controller state, the `attachedResults` engine state and the `setAttachedResults` action payload. Headless never used it. Stop reading it, omit it from the `setAttachedResults` payload, and track the loading of your attached results in your own code. See the upgrade guide, "Insight".
