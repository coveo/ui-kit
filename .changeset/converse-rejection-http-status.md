---
'@coveo/converse': minor
---

Tell why the endpoint rejected a request before streaming: a failed `Turn`, `SessionInitialization`, `ActionError` and `ConcurrentFailure` carry the HTTP status of the rejection as `httpStatus`, such as `401` or `419` for an access token the endpoint refused.

- `errorCode` now also holds the `errorCode` of the rejection's JSON body, as it holds a `RUN_ERROR`'s code.
- `httpStatus` is absent for a network error, a `RUN_ERROR`, a stream that breaks and a request never sent. A request sent again after a conflict or a transient failure reports its last attempt.
- `error` messages are unchanged.
- `serialize()` keeps a turn's and the initialization's `httpStatus`. The serialized `version` stays 8: an earlier snapshot, which has none, restores as before.
