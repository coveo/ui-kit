---
'coveo.analytics': major
---

`coveo.analytics` removes its deprecated synchronous visitor ID and history methods, which didn't work in React Native: the `currentVisitorId` getter and setter of `CoveoAnalyticsClient` and the `AnalyticsClient` interface, and the `addElement` and `getHistory` methods of `HistoryStore`. Use `getCurrentVisitorId()`, `setCurrentVisitorId()`, `addElementAsync()` and `getHistoryAsync()` instead, and `await` the promises they return. `getCurrentVisitorId()` is now required on the `AnalyticsClient` interface. `addElementAsync()` and `clear()` calls on the same storage now run one after the other, so overlapping calls no longer drop elements and a clear can no longer be undone by an element still being added; `getHistoryAsync()` waits for them. See the upgrade guide, "Synchronous visitor ID and history methods".
