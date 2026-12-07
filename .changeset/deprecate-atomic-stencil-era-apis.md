---
'@coveo/atomic': minor
---

Deprecate the Stencil-era APIs that Atomic v4 removes. Use instead:

- `defineCustomElements(window, options, root)` and its shorter forms: pass only the root to watch (an element, a shadow root, a fragment or the document), or nothing to watch the whole page. A page that already passes one node now watches only that node, not the whole document.
- Loading Atomic components from a Stencil element's shadow root when it gets the `hydrated` class: register that shadow root with `defineCustomElements(shadowRoot)` in the element's `componentWillLoad()` or `componentDidLoad()`.
- `createStyleElement` and `createScriptElement` on the search bindings: `document.createElement`, then set the `nonce` yourself.
- Waiting for a Stencil element's `componentOnReady()` in `initialize()`, `updateComplete` and the `atomic-format-*` components, which warns only for an element that hasn't loaded yet: if the element must be ready before the interface's first request, await its `componentOnReady()` before you send that request, and add an `atomic-format-*` component to a Stencil parent once the parent's `componentOnReady()` resolves.
- The `JSX` type export: `Components`.
- The `atomic/dateInputApply` event: `atomic-date-input-apply`.

The first four log a deprecation warning once instead of on every use.
