---
'@coveo/headless': major
---

The commerce `urlManager` and `parameterManager` sub-controllers now always leave out the parameters that the Commerce API applies by default, such as the merchandiser's page size and default sort: their state holds only the parameters that the shopper changed or that were restored. The `excludeDefaultParameters` prop, which opted in to this in v3, is removed: remove it from your `urlManager` and `parameterManager` calls. Read the effective sort and page size from the `sort` and `pagination` sub-controllers. Links that carry `perPage` or `sortCriteria` still restore them, and an explicit pick of the relevance sort now appears as `sortCriteria=relevance`.

See the upgrade guide, "Default parameters in commerce URLs".
