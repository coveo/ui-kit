---
'@coveo/atomic': major
---

`atomic-insight-tabs` and `atomic-ipx-tabs` render their tab bar in shadow DOM, and slot the tabs into it:

- The tabs stay children of these components, so CSS that targets the tabs still works.
- CSS that targets the tab bar or the `role="tablist"` element inside these components no longer reaches them.
- The wrappers forward the parts of the "More" button and its popover: style them with `atomic-insight-tabs::part(popover-button)` and the like.
- Tab overflow and arrow-key navigation work as before, for tabs added before or after the first render.

See the upgrade guide, "Field components in shadow DOM".
