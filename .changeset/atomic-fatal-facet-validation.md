---
'@coveo/atomic': major
---

An invalid property value on a facet or on `atomic-timeframe` now sets the component's `error` and shows the error box, instead of logging a "Prop validation failed" warning and rendering anyway. The timeframe facets show the error of an invalid `atomic-timeframe` child. Fix each "Prop validation failed" warning that v3 logs before you upgrade.

See the upgrade guide, "Invalid component properties".
