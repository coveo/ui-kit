---
'@coveo/atomic': minor
---

These components accept child `<svg>` elements in new icon slots. An `<svg>` assigned to one of these slots is displayed instead of the matching icon property:

- `atomic-pager` and `atomic-commerce-pager`: `previous-button-icon` and `next-button-icon`
- `atomic-result-badge`: `icon`
- `atomic-ipx-button`: `close-icon` and `open-icon`

Passing a stringified SVG to one of these icon properties is deprecated and logs a warning once, which names the slot to use instead. URLs and `assets://` values keep working unchanged.
