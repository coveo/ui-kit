---
'@coveo/headless': major
'@coveo/headless-react': major
---

`moreValuesAvailable` on commerce category facet values is now typed `boolean | null`. The simplified facet responses of the Commerce API, planned for summer 2027, set it only on the selected value and return `null` on every other value. Use `canShowMoreValues` in the category facet state, which version 3 already has, to know whether more values are available: the selected value's children, or the root values when nothing is selected. Handle `null` wherever you read `moreValuesAvailable` on a value.

See the upgrade guide, "`moreValuesAvailable` on commerce category facet values", and the Headless React upgrade guide entry of the same name.
