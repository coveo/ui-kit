---
'@coveo/quantic': major
---

`QuanticTab` now requires the `name` property. A tab without `name` no longer falls back to its `label` as its identifier: it logs an error and displays the component error instead of the tab. Set `name` on every `c-quantic-tab`. To keep the same tab identifier and `originLevel2` as before, use the value of its `label`.

See the upgrade guide, "Quantic APIs and labels".
