---
'@coveo/create-atomic': patch
'@coveo/create-atomic-component': patch
'@coveo/create-atomic-result-component': patch
'@coveo/create-atomic-component-project': patch
---

`@coveo/create-atomic`, `@coveo/create-atomic-component` and `@coveo/create-atomic-result-component` no longer declare a `main` field: they are run as commands, through `npm init`, and their `bin` field still points to the same script. `@coveo/create-atomic-component-project`, which the other two generators import, declares an `exports` field for its root next to `main`.
