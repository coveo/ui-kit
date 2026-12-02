---
'@coveo/atomic': major
---

Atomic removes the Stencil-era APIs that v3 deprecated and no longer depends on `@stencil/core`. `defineCustomElements` takes the root to watch as its only argument, so call `defineCustomElements()` instead of `defineCustomElements(window)`, and pass a Stencil element's shadow root to it to load the Atomic components inside, since the autoloader no longer watches the `hydrated` class. The `JSX` type export, `createStyleElement` and `createScriptElement` on the search bindings, and the `atomic/dateInputApply` event are removed: use `Components`, `document.createElement` with your own `nonce`, and the `atomic-date-input-apply` event instead. Atomic also stops waiting for the `componentOnReady()` of Stencil elements, so await it yourself before `executeFirstSearch()` when one of your Stencil components must be ready first.

See the upgrade guide, "`defineCustomElements` arguments".
