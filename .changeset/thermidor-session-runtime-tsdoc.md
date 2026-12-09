---
'@coveo/thermidor': patch
---

The reference documentation of `createSession`, `Session` and `SessionConfig` now matches the session's behaviour. It says which messages `a2uiMessages` leaves out, that a write the contracts reject stays out of `state` but reaches `a2uiMessages`, which dispatches are dropped, what `cancel()` does to an action that opens no turn, what `serialize()` leaves out, and that `createSession` throws when the contracts don't accept `initialize`. It no longer refers to internal design records.
