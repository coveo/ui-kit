---
'@coveo/headless': patch
---

Search, insight, case assist and recommendation analytics events sent in `next` analytics mode now use the engine's `navigatorContextProvider`. In the browser, these events previously carried the visitor ID that the event protocol client stored itself, along with the browser's location, referrer and user agent, instead of the values the provider returns.
