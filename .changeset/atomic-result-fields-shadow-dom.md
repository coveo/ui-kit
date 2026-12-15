---
'@coveo/atomic': major
---

The following result field components render in shadow DOM:

- `atomic-result-text`
- `atomic-result-link`
- `atomic-result-printable-uri`
- `atomic-result-image`
- `atomic-result-html`
- `atomic-result-date`
- `atomic-result-number`
- `atomic-result-localized-text`
- `atomic-result-timespan`
- `atomic-result-fields-list`

What changes for templates:

- A `<style>` element in a result template no longer reaches the elements inside them, such as `atomic-result-text b` or `atomic-result-link a`.
- Style them with the parts and CSS custom properties that each component documents, such as `atomic-result-link::part(link)` or `--atomic-result-link-color`.
- The layout of the fields doesn't change.

See the upgrade guide, "Field components in shadow DOM".
