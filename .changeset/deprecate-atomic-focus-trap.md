---
'@coveo/atomic': minor
---

Deprecate `atomic-focus-trap`. Atomic's modals and facet popovers no longer use it: they trap the focus themselves, with the same behavior. `atomic-focus-trap` still works and logs a deprecation warning in the console, once per page. Version 4 removes it: use the native `<dialog>` element opened with `showModal()` instead.
