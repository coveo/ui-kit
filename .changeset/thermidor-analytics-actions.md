---
'@coveo/thermidor': minor
---

Send analytics actions as the Thermidor Analytics RFC describes (ADR-021).

- The navigator context gains an optional `capture`, the shopper's consent to analytics, sent with every request as `context.capture`. When the app provides none, the session sends `true` when `clientId` is not blank and `false` otherwise, as Headless does. A request that carries `false` has no `clientId`, and a `null` `referrer` and `userAgent`.
- An action the producer announces as log-only, with `"logOnly": true` in its `concurrentActions` entry, is sent at once whatever request is in flight, with `keepalive` so it survives navigation, and is never aborted. Nothing from its answer is applied, it is listed in neither `concurrentRequests` nor `concurrentFailures`, and a failure is only a development warning. It is sent from any surface the session holds, the `readOnly` surfaces of a restored session included.
- `productClick` is no longer sent from a `readOnly` surface unless the producer announces it as log-only.
