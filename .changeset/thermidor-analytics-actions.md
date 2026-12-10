---
'@coveo/thermidor': minor
---

Send analytics actions and the shopper's consent to analytics.

- The navigator context gains an optional `capture`, the shopper's consent to analytics, sent with every request as `context.capture`. The session sends `false` whenever `clientId` is blank, since the endpoint rejects a request that captures without a client id; otherwise it sends the app's value, or `true` when the app provides none. With `false`, the endpoint sends no analytics event for the shopper's interactions and still records the turn for usage. A request that carries `false` has no `clientId`, and a `null` `referrer` and `userAgent`.
- An action the producer announces as log-only, with `"logOnly": true` in its `concurrentActions` entry, is sent at once whatever request is in flight, with `keepalive` so it survives navigation, and is never aborted. Nothing from its answer is applied, it is listed in neither `concurrentRequests` nor `concurrentFailures`, and a failure is only a development warning. It is sent from any surface the session holds, the `readOnly` surfaces of a restored session included.
- `productClick` is no longer sent from a `readOnly` surface unless the producer announces it as log-only.
