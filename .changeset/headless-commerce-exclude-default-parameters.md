---
'@coveo/headless': major
---

The commerce `urlManager` and `parameterManager` sub-controllers now always leave out the parameters that the Commerce API applies by default, such as the merchandiser's page size and default sort: their state holds only the parameters that the shopper changed or that were restored. The `excludeDefaultParameters` prop, which opted in to this in v3, is removed: remove it from your `urlManager` and `parameterManager` calls. Read the effective sort and page size from the `sort` and `pagination` sub-controllers. Links that carry `perPage` or `sortCriteria` still restore them, and an explicit pick of the relevance sort now appears as `sortCriteria=relevance`. A URL that leaves them out, such as the one that Back returns to, restores the page size and sort that were in effect when the manager was built. The `urlManager` also notifies its subscribers when a request completes and the fragment changed, for example when the response returns a different page than the one requested. Use `history.replaceState` for a notification that arrives while no request is loading, so that this correction doesn't add a history entry.

See the upgrade guide, "Default parameters in commerce URLs".
