---
status: Accepted
date: 2026-12-08
related:
  - ./ADR-009-architecture-decision-charter-v2.md
  - ./ADR-011-session-serialization.md
  - ./ADR-015-surface-and-route-derivation.md
  - ./ADR-018-session-scoped-surfaces-and-initialize.md
  - ./ADR-020-cached-and-concurrent-actions.md
  - https://a2ui.org/specification/v1_0/json/
  - https://coveord.atlassian.net/browse/KIT-6690
---

# Stream A2-UI 1.0 to the renderer unchanged

> Formerly Thermidor: this record predates the rename of `@coveo/thermidor` to the Converse SDK, `@coveo/converse`, and keeps the names of its time.

> Part of the unified-endpoint session-client family (core:
> [ADR-010](./ADR-010-unified-endpoint-session-client.md)), governed by the charter
> [ADR-009](./ADR-009-architecture-decision-charter-v2.md). Retires the
> [ADR-015 addendum on the v0.9 renderer projection](./ADR-015-surface-and-route-derivation.md#addendum-2026-09-24-the-a2-ui-v09-renderer-projection).

## Context and Problem Statement

Agent Gateway emits A2-UI v1.0, which is now the current specification. Until now every renderer
consumed v0.9, so `session.a2uiMessages` carried a downgraded copy of the stream, produced by
`a2ui-v09-projection.ts`: each `createSurface` was split into `createSurface` + `updateComponents`,
inline data-model keys became `updateDataModel` operations, `value: null` was dropped to mean a
deletion, and every envelope was stamped `version: "v0.9"`. The ADR-015 addendum recorded this as a
charter exception (ADR-009 §4 and §5) with a retirement condition: `@a2ui/web_core` publishes a v1.0
message processor, and the renderer consumers use imports it.

Both now hold. `@a2ui/web_core` 0.15.0 publishes `./v1_0` and a v1.0 path in its `MessageProcessor`,
and the Thermidor samples move from `@copilotkit/a2ui-renderer` to `@a2ui/react`, which renders from
that processor. The open question is what remains of the renderer stream, and what
`dispatchAction` accepts, once nothing needs a downgrade.

`@a2ui/react` is one renderer among others. Consumers may render with any A2-UI 1.0 renderer:
another published library, or one they build. So what follows rests on the A2-UI 1.0 specification;
`@a2ui/web_core`'s behaviour is cited only as an example of a conforming renderer.

## Decision Drivers

- **Faithful rendering (ADR-009 §4, MUST).** The renderer receives the server's stream, not a
  rewrite of it.
- **No transport DTO shapes in the public API (ADR-009 §5).** Whatever Thermidor exposes of the
  renderer's protocol stays minimal.
- **Any A2-UI 1.0 renderer.** The stream and the action handler rest on the specification, not on
  one library, and `@coveo/thermidor` depends on no renderer package.
- **One renderer per session.** A consumer feeds one long-lived renderer for the whole session
  (ADR-018), across runs and concurrent answers (ADR-020).
- **No adapter in the consumer.** The renderer's action callback is `session.dispatchAction`.
- **0.x.** A breaking change to `@coveo/thermidor` is acceptable.

## Decision Outcome

`session.a2uiMessages` stays one session-wide, append-only stream, now of Agent Gateway's A2-UI 1.0
messages unchanged, keeping only the lifecycle rules that make the concatenation of the session's
runs a valid A2-UI 1.0 stream. `session.dispatchAction` takes the specification's renderer-to-agent
`action`. Any A2-UI 1.0 renderer consumes the one and calls the other. Option B below.

The lifecycle rules are the cost of feeding one renderer from many runs, which the protocol does not
define, so they belong in the session rather than in every consumer; because they follow the
specification, any conforming renderer accepts the stream. Option A, dropping the stream, is the end
state the ADR-015 addendum foresaw, but it was written per turn, before ADR-018 made the stream
session-wide and ADR-020 added answers that no activity records. Option C, keeping a rewrite, has no
user.

### What changes

- `src/session/a2ui-v09-projection.ts` is deleted. `src/session/renderer-stream.ts` holds the stream
  (`RendererStream`, `appendToRendererStream`), fed from the fold, the concurrent lane and restore.
- `session.a2uiMessages` is `readonly A2uiMessage[]`, where `A2uiMessage` is typed no further than
  its envelope: `{readonly version: '1.0'; readonly [operation: string]: unknown}`. It replaces
  `A2uiV09Message`.
- Only messages whose `version` is `"1.0"` enter the session: the const the specification
  requires, and what Agent Gateway sends. A message with another version, `"v1.0"`
  included, is dropped with a development-only warning before its surface snapshot is folded, on
  the recorded and the concurrent lanes alike, so the activities, `session.surfaces`, the node
  registry, `session.state` and the stream all see the same messages. So is an `updateDataModel`
  without a `value`: the specification requires `value`, a null one being the deletion, so such a
  message is invalid rather than a deletion, and no renderer is handed it.
- Only well-formed envelopes enter the session either. A message is dropped, in the same way, when
  it carries no operation or more than one (the specification requires exactly one; an `actionId`
  doesn't count), or when its `createSurface`, `updateComponents`, `updateDataModel` or
  `deleteSurface` names no non-empty string `surfaceId` or carries an `actionId`. The
  specification allows no other key beside those operations, and Agent Gateway sets `actionId`
  only beside its `actionResponse`. A conforming renderer rejects such a
  message, and may reject the rest of its batch with it (`@a2ui/web_core` does). A single
  operation Thermidor does not handle is forwarded: what to do with it is the renderer's call.
- So is an `updateDataModel` whose `path` has an empty token (`/a//b`, or a trailing `/`). RFC 6901
  reads that token as the key `""`, while `@a2ui/web_core`, for one, skips it and writes a level
  up, so renderers would disagree on the key; and no contract declares a `""` field, so
  `session.state` would drop it anyway.
- Two lifecycle rules stay, each because the specification makes the case an error: a
  `deleteSurface` is inserted before a `createSurface` that re-creates a live surface, and an
  `updateComponents` or `updateDataModel` for a surface that is not live is dropped.
- A `deleteSurface` for a surface the stream has never created is dropped: the specification
  requires that the `createSurface` for its `surfaceId` was sent before. One for a surface the
  stream created and has since deleted is forwarded, since that `createSurface` was sent; how to
  treat it is the renderer's call (`@a2ui/web_core` ignores it).
- One rule goes. An `updateDataModel` with `value: null` is forwarded, because the specification defines it as
  deleting the key. `session.state` deletes it too: such an op is a deletion that skips value
  validation, on both lanes, as long as its path resolves to a known node and a declared field.
- An `updateDataModel` without a `path`, or at `"/"`, replaces the surface's whole data model, as
  the specification defines it; the stream forwards it unchanged, and `session.state` now applies
  it too, rather than ignoring it. A concurrent answer's whole-model write is still dropped, from
  the state and the stream alike: ADR-020 lets such an answer update only the data model of known
  nodes, and a whole-model write would also replace surface-level keys, such as the `isLoading`
  flag, that `session.surfaces` reads from the recorded runs alone. It reads as the root pointer `""`, although under
  RFC 6901 `"/"` would be the key `""`. A null value empties the data model. Any other value must be an
  object, of which `session.state` keeps only `state`: the renderer reads what sits beside it, such
  as the `isLoading` flag, which the session reads from the activities, and a value without `state`
  leaves no node state. The state of each node under `state` must be the whole state its contract
  accepts, for a node the surface holds; any failure drops the whole op, so the state is never
  partly replaced. No backend sends one today: Agent Gateway and
  AgentSmith write at `/state/<node>`.
- A `createSurface`'s inline `dataModel`, the surface's initial data model, now starts the
  surface's `session.state`, as it starts the renderer's: the state used to ignore it, though Agent
  Gateway sends the initial component state there. It reads as a whole-model write right after the
  `createSurface`, except that each node's state under `state` is validated on its own and left out
  alone when it fails, as a separate `updateDataModel` for that node would be; anything beside
  `state` is left out. A re-created surface starts afresh from its new `dataModel`, or empty.
- Within a snapshot, `session.state` validates each write against the components declared before
  it, as the renderer applies them in order, not against those the whole snapshot leaves: a later
  `updateComponents` that re-types a node no longer decides whether an earlier write is kept, and
  a write for a node that only a later message declares is dropped. Batching messages into one
  snapshot or splitting them across several gives the same state.
- `session.dispatchAction` takes `A2uiRendererAction` (`name`, `surfaceId`, `sourceComponentId`,
  `context?`, `timestamp?`): the `action` object of the specification's renderer-to-agent message
  (`renderer_to_agent.json`), declared structurally. A renderer that reports that object passes it
  as is; one that reports the whole message passes its `action`. `@a2ui/web_core`'s processor, for
  example, hands that object to the action handler of its constructor, so
  `new MessageProcessor(catalogs, session.dispatchAction)` type-checks. It replaces
  `A2uiClientMessage` and its `userAction` wrapper. A `submitPrompt` is told apart by having no
  `surfaceId`.
- A `createSurface` without a `catalogId` is a surface like any other, in `session.surfaces` and in
  the stream: v1.0 makes the default catalog optional. It used to be ignored, as the projection
  dropped it.

## Consequences

- **Positive:** the charter exception of the ADR-015 addendum ends: the renderer receives the
  server's messages unchanged, and the public API exposes no shape beyond what the specification
  defines: the envelope version and the renderer-to-agent `action`. Data bindings (`{"@path": …}`) and function calls (`{"@call": …}`) reach the
  renderer untouched.
- **Negative:** breaking for consumers: the message and action types change, and the samples move to
  `@a2ui/react`. `A2uiMessage` is typed no further than its envelope, so a renderer whose input is
  typed more tightly needs a cast or an untyped entry point: with `@a2ui/web_core`, `processMessages`
  is typed against its message unions, and `processMessagesWithErrors` takes `unknown`.
- **Negative:** sessions serialized before this change can no longer be restored.
  `SERIALIZED_SESSION_VERSION` goes from 6 to 7, so `createSession` throws an error named
  `UnsupportedSerializedSessionVersionError` for them instead of migrating their candidate
  `"v1.0"` messages, which would restore as surfaces with nothing to render. A consumer catches it
  and starts a new session.
- **Neutral:** `a2uiMessages` is still never persisted and is re-derived from the activities on
  restore (ADR-011). The renderer stream still bypasses in-transit validation, as before.

## Implementation and Follow-up

- Agent Gateway and the mock Converse APIs send the envelope `version: "1.0"` and `{"@path": …}`
  bindings. All of them, the samples (on `@a2ui/react` 0.16.1), and this change ship together.
- Revisit the lifecycle rules if the specification comes to treat re-creation as replacement, or
  operations on unknown surfaces as no error.

## Considered Options

### Option A: Drop the renderer stream; consumers read `activities`

- **Summary:** the ADR-015 addendum's stated end state: delete the projection and
  `session.a2uiMessages`, and let consumers feed the activities' messages to the renderer.
- **Pros:** the least code in Thermidor.
- **Cons:** the stream is the concatenation of independent runs, which is not a valid A2-UI 1.0
  stream as is. The [specification](https://github.com/a2ui-project/a2ui/blob/main/specification/v1_0/docs/a2ui_protocol.md) makes it an integrity error to create a surface whose id
  already exists without first deleting it, while ADR-018 makes re-creation a replacement for the
  session. It also requires a surface to be created before any `updateComponents` or
  `updateDataModel` is sent to it, while a run can write to a surface another run deleted. A
  conforming renderer rejects both; `@a2ui/web_core`'s processor, for example, throws and abandons
  the rest of the batch. Every consumer would re-implement the lifecycle tracking, and the
  concurrent answers of ADR-020 are in no activity at all.

### Option B (selected): Keep a session-wide stream of unchanged v1.0 messages

- **Summary:** `session.a2uiMessages` keeps its name and append-only semantics, but carries the
  gateway's v1.0 messages unchanged, applying only the lifecycle rules that make it a valid A2-UI 1.0
  stream.
- **Pros:** meets every driver. The renderer sees the server's messages byte for byte, and the
  consumer's integration stays one line per side.
- **Cons:** Thermidor inserts a `deleteSurface` before a replacement and leaves out the updates the
  specification makes errors, so the stream is not a byte-for-byte copy of the activities. No
  renderer misses anything it could have applied: the inserted delete is what a replacement means,
  and a conforming renderer would reject the updates left out. The difference shows only when
  comparing the stream with the raw transport.

### Option C: Keep the projection to a v1.0 renderer shape

- **Summary:** keep a module that rewrites messages, in case a renderer needs a variant.
- **Cons:** a conforming renderer needs none, and a variant for one library would favour it over
  the others; it keeps the charter exception for nothing.
