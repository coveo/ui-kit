---
'@coveo/atomic-hosted-page': minor
---

Atomic Hosted Page now declares which of its files have side effects in the `sideEffects` field of its `package.json`: the autoloader and the `atomic-hosted-ui` component, which registers its custom element. A bundler drops the other modules your code doesn't import, and importing the package still registers `atomic-hosted-ui`. Nothing changes in how your page behaves.
