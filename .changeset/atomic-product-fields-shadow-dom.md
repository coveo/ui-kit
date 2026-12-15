---
'@coveo/atomic': major
---

The following product field components render in shadow DOM:

- `atomic-product-text`
- `atomic-product-link`
- `atomic-product-price`
- `atomic-product-rating`
- `atomic-product-description`
- `atomic-product-excerpt`
- `atomic-product-children`
- `atomic-product-numeric-field-value`

What changes for templates:

- A `<style>` element in a product template no longer reaches the elements inside them, such as `atomic-product-price .original-price` or `.product-child`.
- Style them with the parts and CSS custom properties that each component documents, such as `atomic-product-price::part(original-price)` or `--atomic-product-child-width`.
- The layout of the fields doesn't change.

See the upgrade guide, "Field components in shadow DOM".
