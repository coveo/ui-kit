---
'@coveo/atomic': minor
---

`atomic-pager` and `atomic-commerce-pager` accept `previous-button-icon` and `next-button-icon` slots, `atomic-result-badge` an `icon` slot, and `atomic-ipx-button` `close-icon` and `open-icon` slots. A child `<svg>` assigned to one of these slots is displayed instead of the matching icon property.

Passing a stringified SVG to one of these icon properties is deprecated and logs a warning once, which names the slot to use instead. URLs and `assets://` values keep working unchanged.
