---
'@coveo/atomic': patch
---

Atomic no longer installs `cssnano`, which only its build uses, and imports the `when` directive from `lit`, which it depends on, instead of from `lit-html`.
