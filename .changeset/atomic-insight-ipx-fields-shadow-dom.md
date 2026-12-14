---
'@coveo/atomic': major
---

The Insight result actions and the IPX result link render in shadow DOM: `atomic-insight-result-action`, `atomic-insight-result-attach-to-case-action`, `atomic-insight-result-quickview-action` and `atomic-ipx-result-link`. A `<style>` element in a result template no longer reaches the elements inside them, such as `atomic-insight-result-action-bar button` or `atomic-ipx-result-link a`: style them with their parts, such as `::part(result-action-button)` and `::part(link)`, or with `--atomic-insight-result-action-size` and the `--atomic-ipx-result-link-*` custom properties.

See the upgrade guide, "Field components in shadow DOM".
