---
'@coveo/atomic': minor
---

`atomic-rating-facet`, `atomic-rating-range-facet`, `atomic-result-rating`, `atomic-product-rating`, `atomic-notifications`, `atomic-search-box-query-suggestions`, `atomic-search-box-recent-queries`, `atomic-commerce-search-box-query-suggestions`, `atomic-commerce-search-box-recent-queries` and `atomic-insight-result-action` accept an `icon` slot. A child `<svg slot="icon">` is sanitized once and displayed instead of the `icon` property wherever the component draws its icon.

Passing a stringified SVG to the `icon` property of these components is deprecated and logs a warning once, which names the slot to use instead. URLs and `assets://` values keep working unchanged.

Search box suggestion bindings have a new `rerenderSuggestions` method, which renders the displayed suggestions again without fetching new ones.
