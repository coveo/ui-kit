---
status: Accepted
date: 2026-11-30
related:
  - ./0009-architecture-decision-charter-v2.md
  - ./0018-session-scoped-surfaces-and-initialize.md
  - ./0019-turn-opening-actions.md
  - ./0020-cached-and-concurrent-actions.md
  - https://coveord.atlassian.net/wiki/spaces/RD/pages/7176880290/Thermidor+Analytics
  - https://coveord.atlassian.net/browse/KIT-6810
---

# Log-only actions the producer announces are always sent, never aborted, and survive navigation

> Formerly Thermidor: this record predates the rename of `@coveo/thermidor` to the Converse SDK, `@coveo/converse`, and keeps the names of its time.

This ADR amends [ADR-020](./0020-cached-and-concurrent-actions.md) for the concurrent actions a
producer announces as log-only.

## Context and Problem Statement

The [Thermidor Analytics RFC](https://coveord.atlassian.net/wiki/spaces/RD/pages/7176880290/Thermidor+Analytics)
logs shopper interactions through agent-gateway: the producer writes an `analyticsRef` on each
item, the renderer dispatches the item's action with it, and agent-gateway sends the analytics
event. Some of these actions only log, such as a product click: they change nothing the shopper
sees. The RFC requires that none is lost while an answer streams, across navigation, or when
several follow each other.

The session cannot meet that today:

- **An ordinary action is withheld during a request** (ADR-018). A click during a streaming answer,
  exactly when new products appear, is lost.
- **A concurrent action can be aborted** (ADR-020). Only the latest dispatch per source node is
  kept, so a click on any product of a `ProductList`, the same one or another, aborts the previous
  click's request. ADR-020 names a click log as an uncached concurrent action, so it would be
  aborted this way.
- **A page unload cancels a request in flight.** A click usually navigates away, and the browser
  cancels a pending `fetch` when the document unloads, unless it was made with `keepalive`.
- **The package names `productClick`.** `create-session.ts` exempts it by name from the rule that
  restored, read-only surfaces send nothing, against ADR-019's rule that the package names no
  action.

Relay, which Headless and Atomic use to send analytics events from the browser, already solves the
navigation problem: it sends every event with `fetch` and `keepalive: true`, with an
`Authorization` header, and does nothing more
(`packages/relay/src/environment/browser/browser.ts`).

## Decision Drivers

- **The fact belongs to whoever answers the action.** As in ADR-019 and ADR-020, the producer says
  which actions only log; the package names no action and imports no schema.
- **No interaction is lost to the session's own rules**, and a renderer only dispatches: no queue,
  retry or beacon of its own.
- **It never delays, blocks or fails** a prompt, an answer or another action.
- **As Relay does**, so the browser behavior is one Coveo already ships.

## Decision Outcome

The producer announces log-only actions with a `logOnly` flag on its `concurrentActions`
announcement, and the session sends them as Relay sends its events. Option A below.

The flag states what the action is, not how to send it, so the producer needs no knowledge of the
browser, and the session can keep its transport in step with Relay's. Option B asks the producer to
know that transport and keep several flags consistent with how it answers. Option C puts the fact
in the schema, which the package cannot read. Option D cannot carry the `Authorization` header the
Converse endpoint requires.

### Announcement

```json
"metadata": {
  "concurrentActions": {
    "<surfaceId>": {
      "productClick": {"logOnly": true},
      "fetchInstantProducts": {"cache": {"ttlMs": 60000}}
    }
  }
}
```

ADR-020's rules for the announcement hold. A log-only action is never cached: a `cache` beside
`logOnly` is ignored, even a malformed one.

### What the session does

For an action its surface announces as log-only, the session:

- **sends every dispatch at once**, whatever request is in flight;
- **never aborts or supersedes it**: a newer dispatch, a prompt, `cancel()` or a revoked
  announcement leaves it running;
- **sends it with `keepalive: true`**, as Relay does, so it survives navigation. `dispatchAction`
  reaches `fetch` without awaiting anything, so a renderer that dispatches then navigates in the
  same event handler has started the request;
- **applies nothing from its answer**, which writes nothing by definition;
- **sends it from any surface it holds**, restored read-only surfaces and replaced shells included.
  This replaces the exemption of `productClick` by name.

A failure is only a development warning, and is not retried. Like any concurrent action, it sets no
`actionError`; unlike one, it is not listed in `concurrentRequests` or `concurrentFailures`.

### What the producer does

agent-gateway:

- **accepts a log-only action at any time and from any surface the session held, as long as it holds
  the session**, outside the turn slot, and announces an action as log-only only once it does. The
  action's `analyticsRef` carries the turn and the position, so the producer does not look the
  surface up;
- **logs the interaction even when the client is gone**: after an unload, the browser may drop the
  connection once the answer starts;
- **answers it with an empty run**, `RUN_STARTED` then `RUN_FINISHED`, so an SDK that does not read
  `logOnly` reads the answer as any other run.

## Impact on the Charter

- **Faithful transmission and rendering (MUST):** improved. The session no longer drops a click
  because a turn is running or the shopper navigates.
- **Public API independence (MUST):** improved. One more key of an existing convention, and the
  package stops naming `productClick`.
- **Best-in-class DX (MUST):** improved. A renderer dispatches and navigates.
- **Simplicity (SHOULD):** slightly worse: a third kind of dispatch beside ADR-018's and ADR-020's.

## Consequences

- **Positive:** a click is delivered while an answer streams, when the shopper clicks twice, and
  when they navigate away. A new log-only action is an announcement from the producer.
- **Negative:**
  - A log-only action is lost when it is withheld (no session token yet, or a payload the contracts
    reject), when the session has expired at the producer, when the network fails, or when the
    browser rejects it. A producer that does not deduplicate counts every dispatch.
  - A document may keep 64 KiB of `keepalive` bodies in flight, shared with its other scripts; a
    request over it is rejected. A click carries its request context, a few kilobytes unless the
    cart is large, so only a burst reaches it. Accepted, as in Relay.
  - It relies on `keepalive` with a CORS preflight, supported in current engines and already relied
    on by Relay. A test that clicks a product and navigates at once, in Chromium, Firefox and
    WebKit, checks it.
  - Older SDKs read `{"logOnly": true}` as a plain concurrent action: they send it beside the turn,
    abort it on a second dispatch from the same node, lose it on navigation, and list it in
    `concurrentRequests` and `concurrentFailures`, which a renderer may show.
- **Neutral:** an action is log-only as long as the producer announces it so. `updateCart`, whose
  answer writes nothing today, can be; once the producer wants it to steer the conversation, it
  stops announcing it, with no client release.

## Implementation and Follow-up

- agent-gateway ships first: it accepts log-only actions as above, then announces `productClick` and
  the RFC's new `documentClick` as log-only. The package ships after, since it drops the exemption
  of `productClick` by name.
- A rollback reverts the package before agent-gateway, the reverse of the rollout. A session
  restored afterwards still holds the log-only announcements, so it sends its clicks beside a
  running turn, which a gateway without log-only actions refuses with `ACTION_IN_FLIGHT`; the
  session does not retry them. These clicks are lost until those sessions end.
- agent-gateway reads a click's response from its `analyticsRef`, instead of from the surfaces it
  keeps, so a click on a surface it evicted still counts.
- `announced-actions.ts` reads `logOnly`; the concurrent lane sends log-only actions outside
  `Lanes`, with `keepalive`; `create-session.ts` drops `PRODUCT_CLICK`.
- The README's "Concurrent and cached actions" section documents log-only actions. The README's
  restored-session paragraph, the `readOnly` TSDoc in `src/session/types.ts`,
  `contributors/architecture.md` and ADR-018 stop naming `productClick` as the exception to the
  read-only rule: a restored surface sends the actions its producer announces as log-only. ADR-020's
  mention of a click log is amended by this decision.
- agent-gateway documents `logOnly` in `docs/commerce-protocol.md`, under `concurrentActions`, as a
  promise any consumer can keep: send every dispatch, never abort one, make it outlive the view that
  sent it, and apply nothing from its answer. It documents there how it throttles and limits
  log-only actions. Its `ConcurrentActionsMetadata` gains `logOnly`. The Explore team, which owns
  agent-gateway, reviews this ADR.
- Where repeated dispatches are dropped is a decision of its own. Until it is made, the session
  sends every dispatch; a decision that drops repeats in the session amends this ADR.
- How the app's own pages dispatch actions, such as `productView` and `purchase`, is decided in
  KIT-6813.

## Amendment: a refused access token is renewed

Accepted on 2026-12-15 (KIT-7004). With `renewAccessToken`, a log-only action the endpoint rejects
with a `401` or `419` is renewed and sent once more, with the request of its dispatch and
`keepalive`. It is still sent at once, never waiting for a renewal. Any other failure is still not
retried.

## Considered Options

### Option A (selected): a `logOnly` flag on the `concurrentActions` announcement

- **Summary:** the producer announces a log-only action as a concurrent action with
  `"logOnly": true`, and the session derives how to send it.
- **Pros:** one announcement, read where ADR-020 already reads it. The flag states what the action
  is, not how to send it. It says the action _only_ logs, for as long as the producer announces it.
- **Cons:** a second kind of concurrent action, with rules of its own.

### Option B: transport flags, such as `"keepalive": true` and `"supersede": false`

- **Summary:** the producer announces how to send each action, one flag per behavior.
- **Pros:** each behavior can be chosen on its own.
- **Cons:** the producer must know the browser's transport and keep the flags consistent with how
  it answers. A single enum, such as `"delivery": "log"`, is Option A under another name.

### Option C: the schema declares log actions

- **Summary:** thermidor-schema's proposed ADR-023: log actions compose `base/log-action`.
- **Pros:** the fact is visible and typed in the contract, for every consumer.
- **Cons:** the package cannot read the schema (ADR-019, Option B), and the schema has no kind of
  action today; its lookup annotation (thermidor-schema ADR-020) was withdrawn for its cost. The
  RFC carries `analyticsRef` on ordinary actions instead.

### Option D: `navigator.sendBeacon`

- **Summary:** the session sends log-only actions as beacons instead of `fetch` requests.
- **Pros:** designed to survive unload.
- **Cons:** a beacon cannot set the `Authorization` header the Converse endpoint requires.
