---
'@coveo/thermidor': minor
---

A session from `createPrivateSession` now keeps the gateway's `turnId` on each turn, as `serverTurnId` on the new `PrivateTurn` type. It comes from the `RUN_STARTED` of the request that opened or last retried the turn, and is also the id of the turn's `api.conversational.message` analytics event when the turn records one. A component action that opens no turn doesn't change it. `PrivateSession.serialize()` returns the new `PrivateSerializedSession`, whose turns keep it; the public `SerializedSession` is unchanged and its version stays 6. A session from `createSession` neither keeps nor restores `serverTurnId`.
