---
'@coveo/atomic': minor
---

Components with an icon property now accept the icon as a child `<svg>` element, whose `slot` is the name of the property's attribute, for example `<svg slot="next-button-icon">` in `atomic-pager`. The child `<svg>` is displayed instead of the property value.

- `atomic-pager` and `atomic-commerce-pager` accept `previous-button-icon` and `next-button-icon` slots, `atomic-result-badge` an `icon` slot, and `atomic-ipx-button` `close-icon` and `open-icon` slots.
- `atomic-rating-facet`, `atomic-rating-range-facet`, `atomic-result-rating`, `atomic-product-rating`, `atomic-notifications`, `atomic-search-box-query-suggestions`, `atomic-search-box-recent-queries`, `atomic-commerce-search-box-query-suggestions`, `atomic-commerce-search-box-recent-queries` and `atomic-insight-result-action` accept an `icon` slot. These components sanitize the `<svg>` once and display a copy of it wherever they draw the icon.

Passing a stringified SVG to one of these icon properties is deprecated and logs a warning once, which names the slot to use instead. URLs and `assets://` values keep working unchanged.
