---
'@coveo/atomic': major
---

An invalid property value now sets the component's `error` and shows the error box on every Atomic component. The result lists, the generated answers, the smart snippet suggestions, `atomic-sort-expression` and 11 other components used to log a "Prop validation failed" warning and keep rendering. Fix each "Prop validation failed" warning that v3 logs before you upgrade.

See the upgrade guide, "Invalid component properties".
