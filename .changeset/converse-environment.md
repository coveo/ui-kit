---
'@coveo/converse': minor
---

`createSession` accepts an `environment` option, `prod` (the default), `dev`, `stg` or `hipaa`, that picks the host of the converse URL the session derives from `organizationId`, so an organization outside production no longer needs the full `endpoint`. `endpoint` still overrides it, and `createSession` throws on any other value.
