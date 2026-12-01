---
'@coveo/headless': patch
---

Selecting a commerce category facet value now works when the Commerce API returns `null` as the value's `moreValuesAvailable`, which it may do once it simplifies its facet responses in June 2027. Before, the selection failed validation, Headless logged an "Action dispatch error", and the facet stayed unchanged. The API leaves that property out today, so nothing changes until then, and you don't need to do anything.
