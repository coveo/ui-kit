---
'@coveo/atomic': patch
---

Fix `atomic-sort-dropdown`, `atomic-commerce-sort-dropdown` and the sort sections of `atomic-refine-modal` and `atomic-commerce-refine-modal` showing a stale option after the browser Back or Forward button. Once the user had picked a sort in the dropdown, a later sort change from outside the dropdown, such as restoring it from the URL, updated the results but not the option shown. The dropdown now always shows the applied sort.
