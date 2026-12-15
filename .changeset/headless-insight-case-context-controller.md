---
'@coveo/headless': minor
---

Added the `CaseContext` controller to `@coveo/headless/insight`. Build it with `buildCaseContext(engine)`, then set the case of an insight panel with `setCaseId`, `setCaseNumber` and `setCaseSubject`, and any other value, such as `Case_Description`, with `setCaseContext`. The controller also sends the ID, number and subject with the insight requests, under the `Case_ID`, `Case_Number` and `Case_Subject` keys of the case context, so `setCaseContext` throws when you pass one of these keys. The actions of `loadCaseContextActions` still work as before.

With `analyticsMode: 'next'`, the insight panel events now include the subject of the case as `caseSubject` when the case context has a `Case_Subject` key, which `setCaseSubject` sets.
