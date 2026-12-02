---
'@coveo/atomic': major
---

A facet with no values or disabled by an unmet `depends-on`, an empty `atomic-breadbox`, `atomic-did-you-mean` or `atomic-notifications`, a closed `atomic-refine-modal`, and an `atomic-field-condition` or `atomic-product-field-condition` whose conditions are not met now show their error box when they have an error, instead of staying hidden. The two field conditions now hide themselves with the `empty` custom state instead of the `hidden` attribute. A misconfigured component that v3 hid without a trace now shows an error box on the page. Fix the errors that v3 logs to the console before you upgrade.

See the upgrade guide, "Errors on hidden facets and empty components".
