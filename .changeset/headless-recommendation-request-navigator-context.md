---
'@coveo/headless': patch
---

Recommendation requests sent in `next` analytics mode now take the client ID, `capture`, referrer and page URL from the engine's navigator context, as search requests do. They previously sent the visitor ID stored by coveo.analytics, `capture: true` and `originLevel3` as the referrer, so with a custom `navigatorContextProvider`, a recommendation request and the click on one of its results carried different client IDs. Requests in `legacy` analytics mode are unchanged.
