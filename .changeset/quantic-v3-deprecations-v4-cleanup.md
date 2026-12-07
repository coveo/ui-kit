---
'@coveo/quantic': minor
---

Added deprecation notices for three changes coming in the next major version. `c-quantic-did-you-mean` now warns when `query-correction-mode` isn't set, because its default changes from `legacy` to `next`: set it explicitly, `legacy` keeps the current behavior. `RecentQueryUtils.formatRecentQuery` from `c/quanticUtils` is deprecated and warns when called: use `getHeadlessBundle(engineId).HighlightUtils.highlightString()` from `c/quanticHeadlessLoader` instead. `c-quantic-tab` now warns when `name` isn't set, because `name` becomes required: set it on every tab, using the value of its `label` to keep the same identifier. Each warning is logged once per page.
