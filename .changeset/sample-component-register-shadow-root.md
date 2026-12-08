---
'@coveo/create-atomic': patch
'@coveo/create-atomic-component': patch
---

The sample component registers its shadow root with `defineCustomElements` once it loads, so the Atomic components it renders there still load with Atomic v4, which no longer finds them through the `hydrated` class.
