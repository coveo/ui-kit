---
'@coveo/atomic': minor
---

`atomic-icon` now accepts a child `<svg>` element. When there is one, it's displayed instead of the `icon` value, and it's sized and colored like the other icons. Adding, replacing or removing the child `<svg>` after the first render updates the icon. The `icon` property also accepts `data:` URLs and root-relative URLs that start with `/`, which bundlers emit. An `atomic-icon` with neither an `icon` value nor a child `<svg>` now renders nothing instead of throwing an error.
