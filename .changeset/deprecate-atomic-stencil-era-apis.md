---
'@coveo/atomic': minor
---

`defineCustomElements` now takes the root to watch as its only argument, and logs a deprecation warning when it receives the Stencil loader arguments (window, options, root): pass the root as the only argument, or no argument to watch the whole page, instead. The autoloader logs one when it finds Atomic components in the shadow root of a Stencil element through its `hydrated` class: register that shadow root with `defineCustomElements(shadowRoot)` instead. Calling `createStyleElement` or `createScriptElement` on the search bindings logs one through the engine logger: use `document.createElement` and set the `nonce` yourself instead. The `JSX` type export is deprecated in favor of `Components`, and the `atomic/dateInputApply` event in favor of `atomic-date-input-apply`. Atomic v4 removes these APIs, and each warning is logged once rather than on every call.
