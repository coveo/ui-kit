---
status: Accepted
date: 2026-12-08
related:
  - ./0009-architecture-decision-charter-v2.md
  - ./0011-session-serialization.md
  - ./0018-session-scoped-surfaces-and-initialize.md
  - ./0019-turn-opening-actions.md
  - ./0020-annex-instant-products-in-code.md
  - thermidor-schema ADR-022 (instant products)
  - https://coveord.atlassian.net/browse/KIT-6466
---

# Actions the producer announces as cached or concurrent skip the session's single request

> Formerly Thermidor: this record predates the rename of `@coveo/thermidor` to the Converse SDK, `@coveo/converse`, and keeps the names of its time.

This ADR amends [ADR-018](./0018-session-scoped-surfaces-and-initialize.md) (one request at a
time, and no request lane of the session's own) for the actions a producer announces, using the
announcement mechanism of [ADR-019](./0019-turn-opening-actions.md).
[The annex](./0020-annex-instant-products-in-code.md) shows the session's side and a renderer's
side in code.

## Context and Problem Statement

`thermidor-schema` ADR-022 decides how instant products work:

- an `InstantProducts` component, a child of the shell's `SearchBox`, has a
  `fetchInstantProducts { query }` action, asked for the highlighted suggestion;
- the producer answers it beside the turn: it takes no turn slot, and writes the component's whole
  state, `{ query, products }`;
- its answers are cached per session for a lifetime the producer announces, so a revisited query
  costs no `productSuggest`. Each call counts toward the organization's queries per month, and its
  results are per visitor.

The session cannot support this today:

- **One request at a time.** `sendRequest` withholds any dispatch made while a request is in flight.
  A highlight change during an agent answer, a `fetchSuggestions` or another highlight is dropped,
  and a renderer must hold it back and resend it, as `fetchSuggestions` does under ADR-018.
- **No reuse of an answer.** Every dispatch is sent. Moving back and forth between two suggestions
  would call `productSuggest` every time, unless each renderer kept its own cache.
- **Every answer is recorded.** An action's surface snapshots are folded into the active turn's
  activities, which are serialized and replayed on restore. A product slice written on every
  highlight would grow every persisted session.

## Decision Drivers

- **No cache in the renderer.** A renderer of `InstantProducts` dispatches the highlighted query;
  caching is the session's.
- **The fact belongs to whoever answers the action.** As in ADR-019, the package names no action and
  imports no schema; the producer says which actions can be reused or sent concurrently, and for how
  long.
- **Faithful rendering (charter MUST).** A cached answer reaches the renderer exactly as the
  producer sent it.
- **A newer highlight wins.** An older answer never replaces a newer one's.
- **No paid call twice.** A cached action's request runs to the end, so its answer is cached even
  when the shopper moved on; an uncached request no one waits for is aborted.
- **Bounded and ephemeral.** Neither the cache nor the answers it holds outlive the page, grow
  without bound or enter a serialized session.
- **Prompts and other actions are unaffected.** Their single-request rule, turn recording and
  failure reporting stay as they are.

## Considered Options

### Option A: the renderer caches and sends when free

- **Summary:** what ADR-018 asks of `fetchSuggestions`: each renderer holds back its latest query
  until the session is free, and keeps its own per-query cache.
- **Pros:** no change to the package.
- **Cons:** every integrator writes the same cache and the same retry. Highlights wait behind every
  answer and every suggestions request, and a slow `productSuggest` delays the next keystroke's
  suggestions and the shopper's submit.

### Option B: a cache in the package, on the single request

- **Summary:** the session caches announced actions, but sends misses through the single request.
- **Pros:** one new concept. Revisits are instant and free.
- **Cons:** misses still wait and block as in Option A, and renderers still hold their query back
  until the session is free.

### Option C: a cache and a concurrent lane, announced by the producer

- **Summary:** the producer announces, in surface metadata, which actions are sent concurrently,
  and for each, whether and for how long its answer is cached. A concurrent action is sent in a lane
  of its own, latest wins per source node, and its state writes are applied without being recorded
  in a run. A cached action's answer is reused within its lifetime.
- **Pros:** meets every driver. A renderer only dispatches.
- **Cons:** a second request path in the session, and an announcement the producer must keep
  consistent with how it answers.

### Option D: a lookup lane declared by the schema

- **Summary:** ADR-017's lookups (withdrawn): the contract marks actions as lookups, and the session
  sends them in a second lane.
- **Pros:** the fact is visible in the contract.
- **Cons:** the package cannot read the schema (ADR-019, Option B). Whether an action can run beside
  a turn depends on how the producer answers it, not on the component.

## Decision Outcome

Option C.

### Announcements

The producer announces its concurrent actions with the `ACTIVITY_SNAPSHOT` that creates or updates
a surface, under a `concurrentActions` `metadata` key keyed by surface id, as `turnOpeningActions`
is. Each action has an optional `cache` policy, the lifetime of its answers:

```json
"metadata": {
  "concurrentActions": {
    "<surfaceId>": {"fetchInstantProducts": {"cache": {"ttlMs": 60000}}}
  }
}
```

The latest announcement for a surface wins, an empty entry revokes it, and an announcement with
another shape is ignored. An action announced as both concurrent and turn-opening is sent as
concurrent, with a development warning.

The cache is a policy of a concurrent action, so a cached answer never races the session's single
request. A concurrent action without one is sent beside the turn and never reused, as fits an
action whose answer depends on more than its payload, such as a facet search that reads the
surface's current filters. An action that must reach the producer every time, such as a click
log, is announced as log-only instead ([ADR-021](./0021-delivered-log-actions.md)).

### The concurrent lane

A concurrent action is sent at once, whatever request is in flight.

- **Latest wins per source node.** Only the latest dispatch of an action from a node is applied,
  checked before each write. An older request in flight is aborted, unless the action is cached:
  then it completes and its answer is cached, and a dispatch with the same cache key joins it
  instead of sending another.
- **Not a request of the session.** `session.request` does not change, so a renderer waiting for the
  session to be free, and the single request of prompts and other actions, ignore it. A prompt or
  `cancel()` does not abort it. `session.concurrentRequests` lists it instead, by surface, node and
  action name, while the latest dispatch from its node awaits its answer, so a renderer reads
  whether an answer is coming without counting its own dispatches.
- **State writes on known nodes only.** Its answer may only update the data model of nodes the
  session's recorded runs already hold. Any other message, such as a new surface or component, is
  dropped with a development warning before it reaches the state or the renderer stream, and the answer's metadata is not read: announcements, nodes
  and the actions a renderer can dispatch come from recorded runs alone.
- **Applied, not recorded.** Its writes are folded into no run's activities. They reach the
  renderer stream, and an in-memory layer over the recorded state: `session.state` shows the layer
  on top, a later recorded write to the same path replaces it, and serialization saves the recorded
  state alone. A restored session holds the component's state as the last recorded run left it,
  and the renderer asks again.
- **Failures are reported apart, not retried.** A concurrent action's failure is listed per node
  action in `session.concurrentFailures`, and never retried. It never sets or clears `actionError`,
  which the single request's prompts and actions clear as they are sent: sharing it, a background
  failure would erase a visible one, and an ordinary action would erase a failure a renderer still
  shows. A renderer reads the outcome of its node's latest dispatch from `concurrentRequests` and
  `concurrentFailures`, while `dispatchAction` keeps resolving with nothing, so
  `onAction={session.dispatchAction}` keeps type-checking against a renderer's `void` handler. The
  README's "Concurrent and cached actions" section details the failure kinds, superseded and joined
  dispatches, and the handoff once the producer revokes the announcement.
- **It needs a session.** Before the session has a token, a concurrent action is withheld.

### The cache

A cached action's answer is reused while it is younger than the lifetime currently announced.

- **Keyed** by surface id, source node, action name and payload, with the payload serialized with
  sorted keys.
- **A hit sends nothing.** The hit becomes the node's latest dispatch, and the session applies the
  cached writes as it applies a concurrent answer. A late answer from that node is no longer the
  latest, so it is cached but not applied.
- **A miss is sent** in the concurrent lane. The answer's writes are cached when the stream
  completes without error.
- **Eventually correct.** The key holds no request context, as in Headless: a change of page URL or
  custom context reaches a cached query when its entry expires.
- **Bounded:** a fixed number of entries per session, least recently used first out, and entries
  expire with their lifetime. The cache lives in memory, is never serialized, and is dropped with
  the session.

### Out of scope

Debouncing a highlight, hiding instant products on small screens and showing products only while
their `query` is highlighted are the renderer's.

## Consequences

- **Positive:** a renderer of instant products dispatches its highlighted query and draws its props;
  it holds no cache, no retry and no session-free wait. Revisits cost no request. Highlights neither
  wait for nor block an answer, suggestions or a submit.
- **Positive:** the mechanism names no action. `fetchSuggestions` can join the concurrent lane once
  the producer announces it.
- **Negative:** a second request path, with its own abort and failure rules, beside ADR-018's.
- **Negative:** the renderer stream keeps every applied answer, cached or not, for the session's
  lifetime, as it keeps every write.
- **Neutral:** a producer that announces nothing gets today's behavior.

## Implementation and Follow-up

- The session reads the announcement from the activity log, as `isTurnOpeningAction` does.
- `dispatchAction` routes an announced action before `sendRequest`; `cancel()`, `submitPrompt` and
  `session.request` are unchanged.
- The store keeps unrecorded writes apart from the recorded state; `serializeSession` saves the
  recorded state only.
- demo-schema-react: `SearchBox` exposes the highlighted query to its children, and an
  `InstantProducts` renderer dispatches it. `QuerySuggestions` keeps `useLatestWhenFree` until the
  producer announces `fetchSuggestions` as concurrent.
- The mock converse service announces `fetchInstantProducts` on the shell, and answers `fetchInstantProducts`
  without taking its turn slot.

## Amendment: a refused access token is renewed

Accepted on 2026-12-15 (KIT-7004). With `renewAccessToken`, a concurrent action the endpoint
rejects with a `401` or `419` before streaming is renewed and sent once more, with the request of
its dispatch. Any other failure is still never retried.
