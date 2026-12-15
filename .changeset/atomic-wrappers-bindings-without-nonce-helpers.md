---
'@coveo/atomic-react': major
'@coveo/atomic-angular': major
---

The `Bindings` type that Atomic React and Atomic Angular re-export from Atomic no longer has `createStyleElement` or `createScriptElement`. Create the element with `document.createElement` and set its `nonce` yourself instead.

See the upgrade guide, "Custom components".
