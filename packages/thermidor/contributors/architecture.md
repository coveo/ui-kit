# Architecture Guide

This document explains how the `@coveo/thermidor` library is structured, why each part exists, and how they connect. It is written for Coveo engineers; Coveo context (org IDs, access tokens, the unified converse endpoint) is assumed.

The decisions of record are the accepted ADRs [ADR-009](./adr/ADR-009-architecture-decision-charter-v2.md) (charter v2) through [ADR-016](./adr/ADR-016-inline-state-consumption-remove-remote-controller.md). This guide describes the **shipped** architecture; it supersedes the earlier engine/interface/Redux/facade description.

## The core idea

`@coveo/thermidor` is a lean client for a single, stateful, intent-routing **unified converse endpoint**. The server streams its response over AG-UI SSE — conversational messages and tool calls, alongside schema-defined A2UI components — and the client renders what the server sends. Thermidor transmits consumer input, folds the streamed result into an observable list of `Turn`s, and validates component state and actions against a consumer-injected contract — nothing more. Component state travels inline through the A2-UI data model (`/state/<id>` `updateDataModel` operations); renderers read it through `{ "@path" }` bindings, and every action goes through the single `session.dispatchAction` entry point ([ADR-016](./adr/ADR-016-inline-state-consumption-remove-remote-controller.md)).

Everything the previous revision described (an `Engine` class, a library-agnostic `interface/` layer, Redux Toolkit slices, per-endpoint facades) has been **removed wholesale** ([ADR-010](./adr/ADR-010-unified-endpoint-session-client.md)). The current package has no engine, no interface layer, no Redux/RTK, and no facades.

## Public surface

The package entry (`src/index.ts`) exports the session-client surface — `createSession`, the `Session` handle, the `Turn` / `TurnResponse` domain model (including `A2uiMessage` and `DiscoveredSurface`), the renderer action `A2uiRendererAction`, `SessionConfig`, the injected-contract types (`ContractsSchema`, `ComponentContractSchema`, `ParsableSchema`), the client-owned context types, and the versioned `SerializedSession` shape. It also exports the request types (`SessionRequest`, `InitializeRequest`, `PromptRequest`, `ActionRequest`) and the initialization (`SessionInitialization`, `SerializedInitialization`). It is intentionally free of state-library concepts (no store, slice, selector, thunk, or reducer types) and free of raw transport DTO shapes; `src/index.test-d.ts` fails the typecheck if one leaks into the entry.

A second entry point, `@coveo/thermidor/private` (`src/private.ts`), is **for internal Coveo use only**: not supported for customers, and it may change without notice. It exports `createPrivateSession`, `PrivateSessionConfig`, `PrivateSession`, `PrivateSessionSnapshot`, `PrivateTurn`, `PrivateSerializedSession` and `PrivateSerializedTurn`, and re-exports the root entry. A `PrivateSession`'s turns are `PrivateTurn`s, which add `serverTurnId`: the `turnId` the gateway sends on the `RUN_STARTED` of the request that opened or last retried the turn, which is also the id of its `api.conversational.message` analytics event when the turn records one. The runtime holds turns as the internal `StoredTurn`, the same shape, and keeps the id only when `createPrivateSession` asks it to (`keepServerTurnIds`), so a public session neither folds nor restores it. The run of an action that opens no turn folds only its `ACTIVITY_SNAPSHOT`s into the active turn and skips its `RUN_STARTED`, so it can't replace the id. `PrivateSession.serialize()` returns a `PrivateSerializedSession`, whose turns carry `serverTurnId` (internally `StoredSerializedTurn`); the public `SerializedTurn` has no such field. The blob is the same `SerializedSession` version, so `createSession` restores one and drops the ids. The root entry never exports them, and `SessionConfig` keeps its required ids; `src/index.test-d.ts` checks both.

```mermaid
graph TB
    subgraph "Public surface (src/index.ts)"
        CS["createSession(config)"]
        SESSION["Session&lt;TContracts&gt;<br/>contracts · turns · initialization · surfaces · a2uiMessages · state · actionError · request<br/>subscribe · getSnapshot · dispatchAction<br/>cancel · retry · retryInitialization · serialize"]
    end

    subgraph "Internal (not exported)"
        STORE["Observable store<br/>{ turns, activeTurnId,<br/>sessionId, sessionToken,<br/>request }"]
        FOLD["Pure fold<br/>foldActivity(turn, activity) → turn"]
        VALID["In-transit validation<br/>action-payload validation"]
        GATE["Request gate<br/>(one request at a time)"]
        LANE["Concurrent lane<br/>(announced actions · cache)"]
        API["Unified endpoint client<br/>request builder · SSE parser"]
    end

    CS --> SESSION
    SESSION -->|drives| STORE
    SESSION -->|folds stream via| FOLD
    FOLD -->|validates inbound ops| VALID
    SESSION -->|validates payloads| VALID
    SESSION -->|sends prompts and actions| GATE
    GATE -->|POST + stream| API
    SESSION -->|sends announced actions| LANE
    LANE -->|POST + stream| API

    style CS fill:#28a745,color:#fff
    style SESSION fill:#28a745,color:#fff
    style STORE fill:#4a9eff,color:#fff
    style FOLD fill:#4a9eff,color:#fff
    style VALID fill:#4a9eff,color:#fff
    style GATE fill:#4a9eff,color:#fff
    style LANE fill:#4a9eff,color:#fff
    style API fill:#6c757d,color:#fff
```

## Package structure

```
src/
├── index.ts                       # Public surface (ADR-010 / ADR-014 / ADR-016)
├── private.ts                     # @coveo/thermidor/private, for internal Coveo use only
├── session/
│   ├── create-session.ts          # createSession factory + shared runtime (dispatch/cancel/retry)
│   ├── create-private-session.ts  # createPrivateSession: optional ids
│   ├── request-retry.ts           # Bounded retry of 409 conflicts and of transient initialize rejections
│   ├── types.ts                   # Turn / TurnInput / TurnResponse domain model (ADR-010 model annex)
│   ├── store.ts                   # Plain observable store + subscribe/notify
│   ├── fold.ts                    # Pure fold + surface derivation (ADR-015 interim)
│   ├── renderer-stream.ts         # Session-wide A2-UI v1.0 renderer stream and its lifecycle rules (ADR-023)
│   ├── turn-opening.ts            # Reads the turn-opening actions the producer announces (ADR-019)
│   ├── announced-actions.ts       # Reads the concurrent and cached actions the producer announces (ADR-020)
│   ├── concurrent-actions.ts      # The concurrent lane: latest dispatch per node, aborts, joined misses, unrecorded answers
│   ├── action-cache.ts            # Bounded, in-memory cache of answers to cached actions
│   ├── session-state.ts           # The session's validated state, and the unrecorded layer over it
│   ├── contracts.ts               # Structural type of the injected contracts schema (ADR-014)
│   ├── in-transit-validation.ts   # Validates inbound updateDataModel ops against *State schemas
│   ├── resolve-operation.ts       # Maps an op path to a component's whole state or a field beneath it
│   ├── action-payload-validation.ts # Validates outbound action payloads before the POST
│   ├── state-path.ts              # /state/<id> JSON Pointer helpers
│   └── serialize.ts               # Versioned serialize / restore (ADR-011)
└── internal/
    ├── api/                       # Unified endpoint client, request builder, SSE parser
    ├── context/                   # Navigator / commerce context types
    └── utils/                     # id generation, dev-only warnings
```

## The session factory and runtime

`createSession(config)` (`src/session/create-session.ts`) builds a fresh observable store and returns a `Session`. There are no singletons and no module-level mutable state: two sessions created from identical configuration share nothing mutable ([ADR-009](./adr/ADR-009-architecture-decision-charter-v2.md), charter conformance).

Both entry points share one runtime, `createSessionRuntime(config, requestScope, {keepServerTurnIds})`. Only `createPrivateSession` sets `keepServerTurnIds`, which keeps the gateway's `turnId` on each turn as `serverTurnId`. `requestScope` holds the fields that scope every request, sent ahead of the keys the session builds itself (`language`, `country`, `currency`, `clientId`, `message`, `action`, `conversationSessionId`, `conversationToken`, `context`, `pinnedProducts`) with `initialize`, prompts, and actions, concurrent and cached ones included. `createSession` checks `agentConfigurationId` and `trackingId` and passes them. `createPrivateSession` passes whichever of its optional `agentConfigurationId` and `trackingId` are set, without validating them: the endpoint does. The optional `sessionId` (a UUID) and `sessionToken` seed the store's keys, which every request sends as `conversationSessionId` and `conversationToken`, from the first one, until the endpoint sends others; `session.sessionId` and `session.sessionToken` read them. With a token, the session continues the one it names: its `initialize` still goes out, and the endpoint resumes it or answers with new keys. An id without a token, configured, restored or sent by the endpoint, is unconfirmed: the session drops it when the first request ends before a token arrives and the endpoint may have reserved it, so the endpoint assigns one. Neither key can be combined with `sessionToRestore`. Both entry points require a `navigatorContextProvider`, and the runtime fails a request whose navigator context has a blank `language`, `country` or `currency`.

The runtime owns the initialize / dispatch / cancel / retry orchestration and the SSE-consumption loop that folds each event into the run a request streams into, its run target: a turn, or the initialization:

- **`initialize`** — unless the session was created with `initialize: false`, or restored without a token, `createSession` queues a microtask that sends the `initialize` action (`{name: 'initialize', context: {}}`, with no `surfaceId` or `sourceComponentId`) through `sendRequest`, unless a prompt dispatched in the same task is already in flight. `request` is `{kind: 'initialize'}` meanwhile. Its run is folded into `session.initialization` (`foldInitialization` in `fold.ts`, which keeps only activities and status), never into a turn; it adopts the session keys like a prompt, and a transient rejection is retried (below) before a failure is recorded there ([ADR-018, as amended](./adr/ADR-018-session-scoped-surfaces-and-initialize.md)). `retryInitialization()` sends it again once it has failed, a restored session's included.

- **`dispatchAction(message)`** — the single consumer-facing entry point, wired as the renderer's action handler (for example `new MessageProcessor(catalogs, session.dispatchAction, {version: '1.0'})` with `@a2ui/web_core`). It never rejects: every refusal is a dev-only warning. A dispatch made while a request is in flight is withheld, unless the producer announced it as concurrent (see [The concurrent lane](#the-concurrent-lane)).
  - A `submitPrompt` action (`{name: 'submitPrompt', payload: {prompt}}`) needs no active turn. It opens a new `streaming` turn, builds a request (invoking both context providers fresh), POSTs to the endpoint, and folds the streamed response into that turn.
  - A component action is the `action` an A2-UI v1.0 renderer reports (`A2uiRendererAction`, the specification's renderer-to-agent `action` object). The runtime recovers the dispatching component's `component` discriminant from the session's node-identity registry (derived from the session's activity log), validates the payload against that component's action schema, and sends the action to its own originating surface. It is withheld when the node resolves to no component, when the payload fails validation, or when it opens no turn and there is neither an active turn nor an initialization to stream into. The action's response streams into the active turn, or into the initialization before the first turn, unless the producer announced the action as opening a turn, in the AG-UI `metadata` of the surface's snapshot (`turnOpeningActions`, read by `src/session/turn-opening.ts`; the fold keeps each activity's `metadata`, and merges a replacing snapshot's onto it by entry): then it opens a new `streaming` turn whose `input.action` records it, even before the first turn, and that turn becomes the active turn ([ADR-019](./adr/ADR-019-turn-opening-actions.md)). An action that does not open a turn only folds its surface snapshots, whichever run created its surface: its run, its text and its failure leave the status and response of the active turn, or of the initialization, as they are, and a failure sets `actionError` (ADR-018, as amended).
- **`cancel()`** — stops consuming the in-flight stream. A streaming initialization, or a streaming turn, opened by a prompt or by an action, keeps the partial `response` already folded and is marked `error` with `reason: 'cancelled'` (message `'Cancelled'`); an action that streams into a complete turn leaves it as it was. `request` stays set until the stopped request has unwound, so a dispatch made right after `cancel()` is withheld. A no-op when nothing is in flight.
- **`retry(turnId)`** — re-submits the original input of the last turn, only when it is `error`: its prompt, or the action that opened it, re-sent from the surface it was dispatched from without resolving it against the active turn. Withheld like any dispatch while a request is in flight; any other `turnId` (unknown, non-error, or an earlier turn, whose answer would land before later turns' surfaces) is a no-op.

Prompts and actions reach the endpoint one at a time, through `sendRequest` in `create-session.ts`, except the concurrent actions below: the Gateway processes a single request per session, and each response is a whole-node snapshot, so overlapping streams would let the last to arrive win over a newer action. A dispatch made while a request is in flight is withheld rather than queued or preempted: the integrator holds it back until the session is free, reading `request`.

The session publishes its request state in its store: `request` is the request being sent (`{kind: 'initialize'}`, `{kind: 'prompt', turnId}` or `{kind: 'action', component, name, surfaceId, sourceComponentId, turnId?}`, with no `turnId` when it streams into the initialization), or `undefined` when idle. `sendRequest` publishes it before its first `await`, so it is set as soon as the dispatch returns. Each `dispatchAction` promise resolves once its own request ends, whatever its outcome, and at once when the dispatch is withheld, which is what an optimistic update needs to end.

Every request, prompt or action, is sent through a bounded retry loop (`callWithRetry` in `src/session/request-retry.ts`, called from `executeStream`): while the Gateway answers `409` with the `errorCode` `AGENT:ACTION_IN_FLIGHT` (parsed in `src/internal/api/protocol/error-handling.ts`), the request is rebuilt and resent after a doubling backoff, for up to 30 s in total (the time spent on each rejected request included), each wait capped at 4 s and the last one cut to what is left. The budget covers an aborted agent run winding down on the Gateway, which can't cancel it upstream yet (KIT-6261). A request sent the moment `RUN_FINISHED` arrives can get a 409 too, because the Gateway commits the turn a few milliseconds later; the first retry absorbs it. The retrying request stays the one in flight, so nothing touches the turn. When the budget runs out, a prompt fails its turn; an action sets the session-level `actionError` and its dispatch ends. The wait is abortable, so `cancel()` ends it like a stream; an abort during a resent request is handled the same way, since the client reports it as a failed call rather than throwing it. `executeStream` returns a request rejected before streaming to its caller, so the prompt path fails its turn while the action path sets `actionError` (cleared when the next action or prompt is sent).

The same loop retries the automatic `initialize` when the client flags a rejection as `transient` (a network error, `429`, `502`, `503` or `504`; see `isTransientStatus`): up to 3 attempts within 5 s, attempts included, with a jittered doubling backoff from 500 ms, or from 1 s for a `429` to clear the Gateway's one-second rate-limit window (browsers can't read its `Retry-After`), and no retry whose wait doesn't fit the budget. Before a retry, a client-chosen session id the failed attempt may have reserved is dropped. The retrying `initialize` stays the request in flight, so dispatches are withheld meanwhile. `retryInitialization()` re-sends a failed `initialize` without these retries ([ADR-018, as amended](./adr/ADR-018-session-scoped-surfaces-and-initialize.md)).

### The concurrent lane

An action the producer announces as concurrent, in the AG-UI `metadata` of the surface's snapshot (`concurrentActions`, with an optional `cache` policy for the lifetime of its answers, read by `src/session/announced-actions.ts` as `turnOpeningActions` is), skips `sendRequest` ([ADR-020](./adr/ADR-020-cached-and-concurrent-actions.md)). `issueAction` routes it to `issueConcurrentAction` before anything else (an action also announced as turn-opening included, with a dev-only warning), so it never sets `request`, and `cancel()`, `submitPrompt` and `sendRequest` ignore it. Dispatched before the session has its token, it is withheld: dropped with a dev-only warning, never sent later. Its payload is validated as any action's, before `src/session/concurrent-actions.ts` sends it.

- **Latest wins per source node.** `src/session/concurrent-actions.ts` keeps one lane per `(surfaceId, sourceComponentId, name)` and the cache key of its latest dispatch. A newer dispatch aborts the lane's uncached request in flight. A cached miss is never aborted: it runs to the end and its answer is cached, and a dispatch with the same key joins it. Each surface snapshot of an answer is applied only while its dispatch is the lane's latest, checked before each write; when a snapshot was passed over or another dispatch joined the request, the node may show something else since (A, B, then A while A is in flight, or a recorded write in between), so the whole answer is applied again once its stream ends, if its dispatch is still the latest. An aborted request applies nothing it still delivers.
- **The cache.** `src/session/action-cache.ts` keys an answer by surface id, source node, action name, the request's `language`, `country` and `currency`, and payload, serialized with sorted keys. It holds 100 entries per session, drops the least recently used first, reuses an entry while it is younger than the currently announced `ttlMs`, and is never serialized. A hit sends nothing, becomes the lane's latest dispatch and is applied as an answer is. An answer is cached only when its stream ends with a terminal event and no `RUN_ERROR`, and only its messages that `acceptUnrecordedWrites` keeps.
- **Applied, not recorded.** An answer is folded into no run, and its session keys and `metadata` are not read. `acceptUnrecordedWrites` (`src/session/session-state.ts`) keeps only its `updateDataModel` messages that validate against a node the recorded runs hold, and the same accepted messages reach the renderer stream and the store's `unrecordedState` layer; anything else is dropped with a dev-only warning. `session.state` shows the recorded `state` with the layer on top. Folding a recorded snapshot drops the layer's values at or under each path it writes and the surfaces it creates or deletes, and writes it into a layer value above its path, so `session.state` matches the renderer, which applies the writes in order. `serializeSession` saves the recorded `state` alone, so a restored session has no layer.
- **In flight.** The store's runtime-only `concurrentRequests` lists each lane whose latest dispatch awaits its answer. A dispatch is listed when it is sent, a joined miss included, and dropped once it settles, before its promise resolves, unless a later dispatch claimed the lane meanwhile; a claim answered from the cache or failing before it is sent drops the lane at once. A claim of a listed lane keeps its entry, so a re-dispatch notifies no empty list. A dispatch publishes its lane in one store update, after its claim, its abort controller and its request are in place, and does nothing after it: a subscriber that dispatches on the same lane during that notification supersedes it as any later dispatch does.
- **Failures are reported apart.** The request is sent once, without the conflict retry. A refusal, a `RUN_ERROR` (with its `code` as `errorCode`), a stream that ends without a terminal event or a request that cannot be built replaces its lane's entry in the store's runtime-only `concurrentFailures`, with a dev-only warning, when the dispatch is still its lane's latest; an aborted or superseded dispatch reports nothing, and a joined miss reports its failure once. The lane's next claim drops the entry. It never touches `actionError`, the single request's, and changes no run. Once the producer revokes an action's concurrency, `streamAction` hands its lane to the single request when it sends it (`supersede`): in one store update the lane is claimed with no key, so an earlier concurrent dispatch is no longer the latest and its uncached request is aborted, and the lane leaves both lists.

The runtime holds the in-flight stream's `AbortController` per session instance — never module-level — so two sessions never contend, and a stream superseded by a newer one never touches the turn.

Cancellation is modeled as a terminal `error` turn, not a distinct status. A cancelled turn and a failed turn share every lifecycle property — both are terminal, non-streaming, retryable, and preserve their partial `response` — so no runtime branch distinguishes them, and adding a separate `cancelled` status would only widen `TurnStatus` without changing behavior. What tells them apart is a structured `reason` on the errored turn or initialization, present only when `status === 'error'`, so consumers never string-match `error`:

- `'cancelled'` — `cancel()` stopped it while it streamed (`cancelRun`). `error` stays `'Cancelled'`.
- `'failed'` — anything else: a `RUN_ERROR` (folded in `src/session/fold.ts`), a request the endpoint rejected, a network error, a request that could not be built, a stream that ended without a terminal event (all through `failRun`), or a run restored while it was streaming (`'Stream was interrupted'`).

A `RUN_ERROR` also keeps the Gateway's `code` as `errorCode` (an `AGENT:<ID>` string such as `AGENT:UPSTREAM_TIMEOUT`), on the turn or the initialization it fails, or on `actionError` when it fails an action that does not own its turn. The Gateway's messages end with a documentation URL, so consumers choose their text from `reason` and `errorCode` rather than showing `error` as is. A stop never reaches the wire, so `reason` is session state only. `retry` rebuilds the turn, which drops `error`, `reason` and `errorCode`.

## The observable store

`src/session/store.ts` holds `{ turns, initialization?, activeTurnId?, sessionId?, sessionToken?, state? }`, plus the runtime-only `actionError`, `request`, `concurrentRequests`, `concurrentFailures`, `unrecordedState` and renderer stream, which are never serialized. It exposes `getState`, an internal setter that notifies on change, and `subscribe(listener) → unsubscribe`. Every registered subscriber is notified exactly once per change. `session.getSnapshot()` gathers the session's `turns`, `initialization`, `surfaces`, `a2uiMessages`, `state`, `request`, `actionError`, `concurrentRequests` and `concurrentFailures` into one frozen `SessionSnapshot`, and returns the same object until one of them changes, so a change to anything else, such as the session keys, keeps it. This plain store replaces the former RTK slice plus state port ([ADR-010](./adr/ADR-010-unified-endpoint-session-client.md) structure annex); there is no Redux state library anywhere in the package.

## The pure fold

`src/session/fold.ts` exposes `foldActivity(previousTurn, activity) → nextTurn` — the single place a `TurnResponse` is constructed from the stream. It is a pure reduction: folding the same activity sequence twice yields deeply-equal turns.

The fold maps each SSE activity into the active turn's `response`:

- Text-message events accumulate into `response.agent.messages` (the `agent` facet is created lazily, signaling the router invoked an agent).
- Tool-call events accumulate into `response.agent.toolCalls`. Reasoning events are ignored.
- `ACTIVITY_SNAPSHOT` events append to `response.activities` (a `replace` snapshot merges onto the activity with the same `messageId`) and re-derive the turn's surfaces from its activity list.
- Terminal events (`RUN_FINISHED` / `turn_complete`, `RUN_ERROR`) set `status` to `complete` or `error`.

## Session-scoped surfaces

Surfaces live in the session, not in the turn that created them ([ADR-018](./adr/ADR-018-session-scoped-surfaces-and-initialize.md)). The session derives them from one ordered activity log (`sessionActivities`), the initialization's activities, then every turn's, in order; since it sends one request at a time, that is the order in which the operations arrived. A surface lives from its `createSurface` until its `deleteSurface`, whichever runs carry them, and a `createSurface` for a live id replaces that surface.

- **Surfaces.** `src/session/session-surfaces.ts` (`deriveSessionSurfaces`) derives `session.surfaces` from the activity log, and narrows each turn's `response.surfaces` to the live surfaces it created. A surface a later run creates again under its live id stays with the turn that first created it, and one the initialization created belongs to no turn. A loading placeholder stays listed only while the run that last created it is `streaming` or the request in flight streams into it, and an action that streams into an earlier run keeps out the placeholders that run had already left behind when it started (`abandonedPlaceholderIds`), so the view is recomputed when the turns, the initialization or the request change.
- **State.** In the same store change that folds a surface snapshot, `src/session/session-state.ts` (`applyInboundOps`) validates the snapshot's `updateDataModel` ops against the session's node-identity registry and applies the conforming ones to the session's `state`. `session.state` exposes the entries of the live surfaces.
- **Renderer stream.** In that same change, the snapshot's A2-UI v1.0 messages are appended, unchanged, to the session's renderer stream (`appendToRendererStream`), which only grows: a `deleteSurface` precedes a `createSurface` that replaces a live surface, and an `updateComponents` or `updateDataModel` for a surface that is not live is left out, since the renderer refuses both (see [The renderer stream](#the-renderer-stream)).
- **Dispatch.** An action resolves its source component in the session's registry, so any live surface accepts actions. Its run only folds its surface snapshots into the active turn, or into the initialization before the first turn, never its lifecycle events or text, and its failure sets `actionError` (`ActionError`, which identifies the action) without changing any run (ADR-018, as amended).

## The Turn / TurnResponse domain model

`src/session/types.ts` defines the canonical runtime model ([ADR-010](./adr/ADR-010-annex-model.md) model annex):

```typescript
interface Turn {
  id: string;
  input: {prompt?: string}; // omitted for a prompt-less action turn
  response: TurnResponse;
  status: 'streaming' | 'complete' | 'error';
  error?: string; // present iff status === 'error'
}

interface TurnResponse {
  activities: Activity[]; // raw snapshot log, latest snapshot per messageId, defaults to []
  surfaces: DiscoveredSurface[]; // the live surfaces this turn created
  agent?: {messages: AgentMessage[]; toolCalls: ToolCall[]};
}
```

`activities` is routing-neutral and always present. Only `messages` and `toolCalls` are agent-specific; they live under the optional `agent` facet, whose presence signals "the router invoked an agent". Consumers read `turn.input.prompt`, `turn.response.surfaces` (where to draw the turn's blocks) and `turn.response.agent?.*`; the renderer stream and the component state live on the session.

## Validation

The injected contracts schema is validated against at two boundaries, both inside the core, so a consumer never runs Zod ([ADR-016](./adr/ADR-016-inline-state-consumption-remove-remote-controller.md)):

- **Inbound state** (`src/session/in-transit-validation.ts`) — each `updateDataModel` op is resolved to its component through the node-identity registry and validated in transit: a whole-component op (`/state/<id>`) against the component's `*State` schema, a partial op against the sub-schema at its path. A conforming op is applied to the session's `state`. An op without a `path`, or at `/`, replaces the surface's whole data model: only its `state` is kept, each node's state validated against its component's `*State` schema, and any failure drops the whole op. Any other path outside `/state/<id>` of a present component (for example `/isLoading`) is dropped as `unresolved-path`, and a non-conforming op is dropped too, so the previous value stays. A `createSurface`'s inline `dataModel` starts the surface's `state` the same way, except that a node state that fails is left out on its own.
- **Outbound actions** (`src/session/action-payload-validation.ts`) — an action's payload is validated against the component's action schema before the POST; a non-conforming one is withheld.

`session.a2uiMessages` is derived from the raw activities, not from `session.state`, so a renderer fed from it receives every inbound op, including those in-transit validation drops, and the whole `createSurface.dataModel`, including node states that validation left out of `session.state` (see [Recorded interim debt](#recorded-interim-debt-and-out-of-scope-items)).

## Injected schema, endpoint, and context

- **Contracts schema** ([ADR-014](./adr/ADR-014-consumer-supplied-endpoint-and-schema.md)) — `config.contracts` is the sole source for component-state and action-payload validation. The package declares no dependency on any specific schema package; it accepts any Zod discriminated union on `component` through a structural type (`src/session/contracts.ts`) that reads only public Zod API. `zod` is a peer dependency spanning both majors (`3.25.76 || ^4`), so validation runs through the single `zod` instance resolved by the injected schema. A consumer whose renderer is built on Zod 3 injects a Zod 3 schema.
- **Endpoint** — when `endpoint` is provided the client POSTs to it verbatim (nothing appended); when absent it resolves `https://{orgId}.org.coveo.com` and appends the fixed converse path `/api/preview/organizations/{orgId}/agents/commerce/agui/converse`. A missing/empty org fails before any network call.
- **Context providers** ([ADR-012](./adr/ADR-012-client-owned-context.md)) — `navigatorContextProvider` (required, and the source of the request's `language`, `country` and `currency`) and `commerceContextProvider` are synchronous and read fresh per request in the request builder. An absent commerce provider sends the structural-empty "absent" encoding (`cart: []`, no `pinnedProducts`/`source`/`custom`); a present-but-empty provider sends `cart: []` distinguishably. Context is never serialized, so a restored session reads today's context from the providers.

## Serialization and restoration

`src/session/serialize.ts` ([ADR-011](./adr/ADR-011-session-serialization.md)) defines a versioned `SerializedSession` (integer `version >= 1`), intentionally distinct from the runtime `Turn` type:

| Field                                                           | Persisted | Scope            |
| --------------------------------------------------------------- | --------- | ---------------- |
| `id`, `input`, `status`, `error`, `reason`, `errorCode`         | yes       | all turns        |
| `serverTurnId`                                                  | yes       | private sessions |
| `initialization` (activities, status, error, reason, errorCode) | yes       | session-level    |
| `sessionId`, `sessionToken`, `activeTurnId`                     | yes       | session-level    |
| `response.activities`                                           | yes       | all turns        |
| `response.agent.{messages,toolCalls}`                           | yes       | turns with agent |
| `state` (validated data model)                                  | yes       | session-level    |
| `response.surfaces`                                             | no        | derived          |
| renderer stream (`a2uiMessages`)                                | no        | derived          |

On restore, the surfaces and the renderer stream are re-derived from the persisted `activities` of the initialization, then of each turn, in order; a turn or initialization persisted mid-stream (`streaming`) is downgraded to `error` (`'Stream was interrupted'`, `reason: 'failed'`) preserving its partial response; an unsupported `version` is rejected without partially populating a session. `sessionId` / `sessionToken` are used only as continuity keys to continue the same backend conversation. With a token, the restored session resumes through `initialize`: the restored shell's activities stay in the initialization until the run's first activity replaces them (`withoutRestoredShell`), which drops the old shell's state and appends its `deleteSurface` to the renderer stream. `deriveSessionSurfaces` marks `readOnly` every surface whose latest `createSurface` is one of the activities of a restored turn before the last one that created a surface (tracked by identity), and `dispatchAction` and `retry` refuse their actions, except `productClick`. If the resuming `initialize` answers with another session id, the key handler of `consumeStream` drops the turns, and the state and renderer surfaces the new initialization did not create ([ADR-018](./adr/ADR-018-session-scoped-surfaces-and-initialize.md), as amended).

## Surface derivation (ADR-015 — recorded interim debt)

The surfaces are a typed projection of `activities`, so no consumer walks raw activities to discover surfaces. Derivation is confined to a single location in `fold.ts` (`deriveSurfaces`). The core interprets no root component type: a consumer reads `rootComponentType` (for example, to pick a loading placeholder). The raw-activity traversal is recorded interim debt per [ADR-015](./adr/ADR-015-surface-and-route-derivation.md); it persists until server-surfaced typed routing lands (ADR-015 Option C, a separate future ADR). Because `surfaces` is derived (never persisted), dropping it and recomputing from `activities` reproduces a deeply-equal list.

Derivation follows the A2-UI surface lifecycle in stream order: `deleteSurface` removes a surface from the list, and a re-created surface moves to the end. Each `DiscoveredSurface` also carries `isLoading`, read from the surface's effective data model (`createSurface.dataModel`, then any `updateDataModel` at `/`, with no path, or at `/isLoading`), so a consumer can draw a loading placeholder for its `rootComponentType` until the agent deletes the surface or clears the flag.

A `createSurface` without a `catalogId` is a surface like any other: from A2-UI v1.0 the default catalog is optional, and each component of such a surface names its own.

### The renderer stream

Agent Gateway emits A2-UI v1.0, and the renderer consumes it as is, whichever A2-UI 1.0 renderer the consumer uses. `src/session/renderer-stream.ts` (`appendToRendererStream`) appends each surface snapshot's messages, unchanged, to the session's renderer stream ([ADR-023](./adr/ADR-023-a2ui-1-0-renderer-stream.md)):

- a `createSurface` keeps its inline `components` and `dataModel`, and an `updateDataModel` with `value: null` keeps it, since the specification defines it as deleting that key;
- only messages whose envelope `version` is `"1.0"` enter the stream; a message with no operation or more than one, a surface operation without a `surfaceId`, an `updateDataModel` without the `value` the specification requires, and one whose `path` has an empty token do not;
- the stream follows the surface lifecycle across every run of the session, because one long-lived renderer reads it and the specification makes two cases errors: a `deleteSurface` is inserted before a `createSurface` that re-creates a live surface, and an `updateComponents` or `updateDataModel` for a surface that is not live is dropped. A `deleteSurface` for a surface the stream has never created is dropped too, since the specification requires its `createSurface` to have been sent; one for a surface already deleted is forwarded.

## Recorded interim debt and out-of-scope items

These are intentionally **not yet implemented**:

- **Interim surface derivation** from raw activities (ADR-015 interim) — see above.
- **Renderer stream bypasses validation** — `session.a2uiMessages` is built from raw activities, so inbound ops that in-transit validation drops from `session.state` still reach the renderer, and so do the node states of a `createSurface.dataModel` that validation leaves out of `session.state`. A fix must cover both: filtering only the streamed `updateDataModel` ops still lets those seeded states through.
- **Enforced action-payload typing at the renderer boundary** — per-component action typing is applied by convention rather than at the `dispatchAction` boundary ([ADR-016](./adr/ADR-016-inline-state-consumption-remove-remote-controller.md)).
- **Temporary `analyticsRef` tolerance** (`src/session/analytics-ref-compat.ts`) — an `analyticsRef` the injected contract doesn't declare is left out of an inbound op's value, or of a node state in a `createSurface`'s inline `dataModel`, instead of failing it, so an app on a schema older than 1.0.0-beta.63 still gets its state updates. Removed once every known app is on a schema that declares `analyticsRef` (KIT-6910).
- **The package rename** — deferred as low-stakes; the package remains `@coveo/thermidor`.

## How a turn flows end-to-end

```mermaid
sequenceDiagram
    participant UI as UI Component
    participant S as Session
    participant Store as Observable store
    participant Fold as Pure fold
    participant API as Unified endpoint client
    participant Coveo as Converse endpoint

    UI->>S: dispatchAction({ name: 'submitPrompt', payload: { prompt: 'running shoes' } })
    S->>Store: openTurn(streaming)
    S->>API: POST request (context read fresh)
    API->>Coveo: POST .../agui/converse
    Coveo-->>API: SSE stream
    loop per activity
        API-->>S: activity
        S->>Fold: foldActivity(turn, activity)
        Fold-->>S: nextTurn (activities / surfaces / agent?)
        S->>Store: replace active turn, apply validated ops to state, append to renderer stream
        Store-->>UI: subscriber notified → re-render
    end
    Coveo-->>API: RUN_FINISHED
    S->>Store: turn.status = 'complete'
    Store-->>UI: subscriber notified → re-render
```

## Comparison with the previous revision

For engineers who worked with the earlier engine-based package:

| Previous revision                                | Shipped session client                                              |
| ------------------------------------------------ | ------------------------------------------------------------------- |
| `Engine` class (`read` / `subscribe` / `mutate`) | Plain observable store + `createSession` runtime                    |
| `interface/` layer hiding Redux                  | Removed; no state library at all                                    |
| Redux Toolkit slices + reducers                  | Pure `foldActivity` reduction                                       |
| Per-endpoint facades / thunks                    | One unified endpoint client                                         |
| Controllers built from an interface handle       | Resolved props from the A2-UI data model + `session.dispatchAction` |
| `turn.prompt` / `turn.agentResponse.*`           | `turn.input.prompt` / `turn.response.*` (agent under `agent?`)      |
| Bundled schema, layered exports                  | Consumer-injected `contracts`, endpoint, and context                |
