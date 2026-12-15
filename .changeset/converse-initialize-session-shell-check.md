---
'@coveo/converse': patch
---

`createSession` and `retryInitialization()` accept contracts whose `SessionShell` declares no `initialize` action. Unless you pass `initialize: false`, they throw only when the contracts don't declare `SessionShell` at all, and they no longer check the `initialize` payload against the contracts. Contracts that declare `SessionShell` open the session with `initialize`, as before.

Take this release before the `@coveo/converse-schema` beta that declares `initialize` on no component: with that schema, `createSession` throws in every earlier release from 0.11.0 on, `@coveo/thermidor` 0.11.0 to 0.13.0 included.
