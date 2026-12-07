---
'@coveo/headless': patch
---

In the experimental SSR sub-packages, the static state types each controller state as the server sends it: a JSON copy, with none of the functions of the live state. A breadcrumb value of the static state, for example, has no `deselect()`; call it on the hydrated controller. A static state typed the way a framework types the data its server sends, such as React Router loader data, now fits `hydrateStaticState()` and the `staticState` prop of the React providers without a cast.
