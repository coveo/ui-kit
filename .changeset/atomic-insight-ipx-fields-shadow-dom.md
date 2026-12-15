---
'@coveo/atomic': major
---

The following Insight result actions and IPX result link render in shadow DOM:

- `atomic-insight-result-action`
- `atomic-insight-result-attach-to-case-action`
- `atomic-insight-result-quickview-action`
- `atomic-ipx-result-link`

What changes for templates:

- A `<style>` element in a result template no longer reaches the elements inside them, such as `atomic-insight-result-action-bar button` or `atomic-ipx-result-link a`.
- Style them with their parts, such as `::part(result-action-button)` and `::part(link)`, or with `--atomic-insight-result-action-size` and the `--atomic-ipx-result-link-*` custom properties.

See the upgrade guide, "Field components in shadow DOM".
