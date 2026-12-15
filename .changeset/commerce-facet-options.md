---
'@coveo/atomic': minor
---

Add the `atomic-commerce-facet-options` component, which sets presentation options for the generated commerce facets that match a facet ID or a field. Its first option formats the values of a numeric facet, in the facet and in the breadbox, with an `atomic-format-number`, `atomic-format-currency` or `atomic-format-unit` child. An `atomic-format-currency` without a `currency` uses the currency of the commerce context.

The commerce breadbox now formats a price breadcrumb in the context currency when the facet ID of an `ec_price` or `ec_promo_price` facet differs from its field.
