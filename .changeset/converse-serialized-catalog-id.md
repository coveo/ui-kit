---
'@coveo/converse': minor
---

`session.serialize()` records the session's `catalogId` in the `SerializedSession`, whose `version` is now 8.

**Breaking:** `createSession` and `createPrivateSession` throw when `sessionToRestore` was serialized with another `catalogId` than the session's (an error named `SerializedSessionCatalogIdMismatchError`), or by an earlier release (`UnsupportedSerializedSessionVersionError`). Catch it and start a new session. A `SerializedSession` built by hand needs a `catalogId`.
