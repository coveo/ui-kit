---
'@coveo/atomic': minor
---

`atomic-icon` now accepts a child `<svg>` element. When there is one, it's displayed instead of the `icon` value, and it's sized and colored like the other icons. Adding, replacing or removing the child `<svg>` after the first render updates the icon. The `icon` property also accepts `data:image/svg+xml` URLs, which are decoded locally instead of fetched, and root-relative URLs that start with `/`, which bundlers emit.
