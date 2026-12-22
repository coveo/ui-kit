---
'@coveo/converse': minor
---

`createSession` accepts an `environment` option, `prod` (the default), `dev`, `stg` or `hipaa`, that picks the host of the converse URL the session derives from `organizationId`, so a dev or staging organization no longer needs the full `endpoint`. `endpoint` still overrides it, and `createSession` throws on any other value. The converse API has no consumers on HIPAA yet.
