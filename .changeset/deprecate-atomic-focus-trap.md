---
'@coveo/atomic': minor
---

Deprecate `atomic-focus-trap`. It still works and logs a deprecation warning in the console, once per page. Version 4 removes it: use the native `<dialog>` element opened with `showModal()` instead.
