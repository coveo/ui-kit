---
'@coveo/atomic': major
---

In `atomic-search-box` and `atomic-commerce-search-box`, the `clear-recent-button-position` property now defaults to `bottom`: the option to clear the recent queries is a button below the suggestions, reached with the Tab key, instead of the first suggestion. The `recent-query-title-item`, `recent-query-title-content` and `recent-query-clear` parts render only when you set `clear-recent-button-position` to `top`, which keeps the v3 layout.

See the upgrade guide, "Position of the clear recent searches option".
