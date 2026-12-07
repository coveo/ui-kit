---
'@coveo/atomic': major
---

The icon properties of Atomic components, such as `icon` on `atomic-icon` and `atomic-rating-facet` or `next-button-icon` on `atomic-pager`, now accept only a URL (including a `data:image/svg+xml` URL) or an `assets://` value. A stringified SVG is ignored and logs an error: `atomic-icon` renders nothing and the other components display their default icon, if they have one. Pass the SVG as a child `<svg>` of `atomic-icon`, or as an `<svg slot="...">` child of the other components, and sanitize it yourself when it comes from an untrusted source. When these properties aren't set, they stay `undefined` instead of holding the built-in SVG. See the upgrade guide, "Stringified SVG in icon properties".
