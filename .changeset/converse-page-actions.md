---
'@coveo/converse': minor
---

Dispatch analytics actions from the app's own pages, such as a product view on a product page, a cart change in the app's cart or a purchase at checkout.

- `session.dispatchAction` accepts a page action, `{event: {name, context}}`, typed with the schema's `SessionShellAction`: one of the actions of the contracts' `SessionShell` other than `initialize`, such as `productView`, `updateCart` and `purchase`. Its parameter type, the new `PageAction`, derives their names and payloads from your contracts, and rejects `initialize`, a component's action and an `analyticsRef`. While the schema declares `initialize` on `SessionShell`, as `@coveo/converse-schema` 1.0.0-beta.66 does, a `SessionShellAction` value passes only where TypeScript has narrowed it from its initializer: type a function parameter or an imported value with `PageAction<typeof ComponentContractsSchema>`.
- The session validates the payload against `SessionShell`'s contract, then sends the action with no `surfaceId` or `sourceComponentId`, as a log-only action is sent: at once, whatever request is in flight, with `keepalive` so it survives navigation, and never aborted. Nothing from its answer is applied, it is listed in neither `concurrentRequests` nor `concurrentFailures`, and a failure is only a development warning.
- A page action needs no surface and no session token, so a page can dispatch it as it loads, before `initialize` answers, after it failed or with `initialize: false`. It carries the session's keys once the session has them, and the shopper's consent as `context.capture`, as any request does. It doesn't suppress `initialize`.
- An unknown name, `initialize` or an invalid payload, such as one with an `analyticsRef`, is dropped with a development warning, and nothing is sent.
