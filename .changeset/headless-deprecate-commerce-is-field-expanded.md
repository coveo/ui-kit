---
'@coveo/headless': minor
---

The `isFieldExpanded` property of commerce facet requests and responses is deprecated, with no replacement: the Commerce API only copies it from the request to the response, and removes it from both in June 2027. Headless keeps sending it until the next major version, which stops sending it and removes the property. Remove any code that reads or sets `isFieldExpanded` on commerce facets, including in a `preprocessRequest` hook.
