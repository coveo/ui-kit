---
'coveo.analytics': major
---

`coveo.analytics` removes its deprecated synchronous visitor ID and history methods, which didn't work in React Native: the `currentVisitorId` getter and setter of `CoveoAnalyticsClient` and the `AnalyticsClient` interface, and the `addElement` and `getHistory` methods of `HistoryStore`. Use `getCurrentVisitorId()`, `setCurrentVisitorId()`, `addElementAsync()` and `getHistoryAsync()` instead, and `await` the promises they return. `getCurrentVisitorId()` is now required on the `AnalyticsClient` interface. On the same storage, `addElementAsync()`, `setHistory()`, `clear()` and `getHistoryAsync()` now run one after the other, in call order, each waiting for the storage to finish the previous one, so overlapping calls no longer drop elements and a clear can no longer be undone by an element still being added. `WebStorage.removeItem` may now return a promise, as `setItem` already could. See the upgrade guide, "Synchronous visitor ID and history methods".
