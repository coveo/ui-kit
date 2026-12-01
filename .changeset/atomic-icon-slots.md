---
'@coveo/atomic': minor
---

These components accept an `icon` slot. A child `<svg slot="icon">` is displayed instead of the `icon` property wherever the component draws its icon:

- `atomic-rating-facet`
- `atomic-rating-range-facet`
- `atomic-result-rating`
- `atomic-product-rating`
- `atomic-notifications`
- `atomic-search-box-query-suggestions`
- `atomic-search-box-recent-queries`
- `atomic-commerce-search-box-query-suggestions`
- `atomic-commerce-search-box-recent-queries`
- `atomic-insight-result-action`

These components copy the `<svg>` into each icon they draw, so page CSS that targets it, `::slotted` and `slotchange` don't reach the copies. Style the icon with its own attributes, such as `fill="currentColor"`, and the `--atomic-rating-icon-*` variables of the rating components.

Passing a stringified SVG to the `icon` property of these components is deprecated and logs a warning once, which names the slot to use instead. URLs and `assets://` values keep working unchanged.
