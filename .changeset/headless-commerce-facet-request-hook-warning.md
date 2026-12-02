---
'@coveo/headless': minor
---

The commerce engine now logs a deprecation warning when a `preprocessRequest` hook changes a commerce request in a way that returns different results once the Commerce API removes its legacy facet request properties in June 2027: a hierarchical facet whose `retrieveCount` differs from its `numberOfValues` under a selected value, or a facet value search without `field`. Each warning is logged once per hook, even when server-side rendering builds an engine for each request, and says what to do instead. Any other change a hook makes logs nothing.
