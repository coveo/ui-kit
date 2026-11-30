---
'@coveo/atomic': patch
---

Add an internal controller that tracks a component's slotted `<svg>` icon and logs a deprecation warning when an icon property holds a stringified SVG. No component uses it yet.
