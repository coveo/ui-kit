---
'@coveo/atomic': patch
---

Atomic no longer writes its built-in SVG icons into HTML attributes.

- When you don't set them, these attributes are now absent from the host: `previous-button-icon` and `next-button-icon` on `atomic-pager` and `atomic-commerce-pager`, `icon` on `atomic-rating-facet`, `atomic-rating-range-facet`, `atomic-result-rating` and `atomic-product-rating`, and `close-icon` and `open-icon` on `atomic-ipx-button`. Icon values that you set yourself still reflect to these attributes. Removing one of these attributes now restores the built-in icon, where it used to set the property to `null`.
- The `atomic-icon` elements that Atomic renders inside its components no longer have an `icon` attribute, even when they display an icon that you set on the host. A selector such as `atomic-icon[icon]` no longer matches them.
- An `atomic-icon` with no icon now renders nothing instead of an error.
