---
'@coveo/atomic': major
---

An invalid property value on `atomic-automatic-facet-generator`, `atomic-category-facet`, `atomic-color-facet`, `atomic-insight-facet`, `atomic-insight-timeframe-facet`, `atomic-rating-facet`, `atomic-rating-range-facet`, `atomic-timeframe-facet` or `atomic-timeframe` now sets the component's `error` and shows the error box, instead of logging a "Prop validation failed" warning and rendering anyway. The timeframe facets show the error of an invalid `atomic-timeframe` child. Fix each "Prop validation failed" warning that v3 logs before you upgrade.

See the upgrade guide, "Invalid component properties".
