---
'@coveo/converse': patch
---

Converse no longer depends on `@ag-ui/core`, or on Zod 3 through it, at runtime: it checks the AG-UI events it reads by hand. An app on Zod 4 no longer bundles a second copy of Zod for converse, and converse is about 2 kB smaller.
