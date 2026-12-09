---
'coveo.analytics': minor
---

`coveo.analytics` now declares which of its files have side effects in the `sideEffects` field of its `package.json`: only the `coveoua` browser scripts, which set the `coveoua` global. A bundler drops the modules of the ES module build that your code doesn't import. Nothing changes in how your page behaves.
