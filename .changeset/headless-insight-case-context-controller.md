---
'@coveo/headless': minor
---

Added the `CaseContext` controller to `@coveo/headless/insight`. Build it with `buildCaseContext(engine)`, then set the case of an insight panel with `setCaseId`, `setCaseNumber`, `setCaseSubject` and `setCaseContext`. The actions of `loadCaseContextActions` still work.

With `analyticsMode: 'next'`, the insight panel events now include the subject of the case as `caseSubject` when the case context has a `Case_Subject` key, which `setCaseSubject` sets.
