---
'@coveo/headless': major
---

`loadSearchParameterActions` no longer returns `restoreTab`. Use `updateActiveTab` from `loadTabSetActions` instead. It also resets pagination and deselects the facets hidden on that tab, so dispatch it before you restore them.

See the upgrade guide, "Search".
