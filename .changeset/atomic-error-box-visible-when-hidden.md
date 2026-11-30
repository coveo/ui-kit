---
'@coveo/atomic': major
---

A facet with no values and an empty `atomic-breadbox`, `atomic-did-you-mean`, `atomic-notifications` or `atomic-refine-modal` now show their error box when they have an error, instead of staying hidden. A misconfigured component that v3 hid without a trace now shows an error box on the page. Fix the errors that v3 logs to the console before you upgrade.

See the upgrade guide, "Errors on hidden facets and empty components".
