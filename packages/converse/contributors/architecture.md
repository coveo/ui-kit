# Architecture Guide

This document explains how the `@coveo/converse` library is structured, why each part exists, and how they connect. It is written for the package's maintainers; Coveo context (org IDs, access tokens, the unified converse endpoint) is assumed.

The decisions of record are the ADRs in [`adr/`](./adr): the charter, [ADR-009](./adr/0009-architecture-decision-charter-v2.md), and the ADRs that follow it, plus [ADR-005](./adr/0005-build-process.md) on the build. This guide describes the code as it is.

## The core idea

`@coveo/converse` is a lean client for a single, stateful, intent-routing **unified converse endpoint**. The server streams its response over AG-UI SSE — conversational messages and tool calls, alongside schema-defined A2-UI 1.0 components — and the consumer's renderer draws what the server sends. The Converse SDK transmits consumer input, folds the streamed result into an observable list of `Turn`s, and validates component state and actions against a consumer-injected contract — nothing more. Component state travels inline through the A2-UI data model (`/state/<id>` `updateDataModel` operations); renderers read it through `{ "@path" }` bindings, and every action goes through the single `session.dispatchAction` entry point ([ADR-016](./adr/0016-inline-state-consumption-remove-remote-controller.md)).

Everything the previous revision described (an `Engine` class, a library-agnostic `interface/` layer, Redux Toolkit slices, per-endpoint facades) has been **removed wholesale** ([ADR-010](./adr/0010-unified-endpoint-session-client.md)). The current package has no engine, no interface layer, no Redux/RTK, and no facades.

## Public surface

The package entry (`src/index.ts`) exports one value, `createSession`, and types, each in one TypeDoc reference group:

| Group                       | Exports                                                                                                                                                   |
| --------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Session                     | `createSession`, `Session`, `SessionConfig`, `SessionSnapshot`                                                                                            |
| Turns                       | `Turn`, `TurnInput`, `TurnAction`, `TurnResponse`, `TurnStatus`, `TurnErrorReason`, `TurnAgent`, `AgentMessage`, `ToolCall`, `ToolCallStatus`, `Activity` |
| Actions                     | `A2uiRendererAction`, `SubmitPromptAction`, `ComponentActionNames`, `ActionError`, `ConcurrentFailure`                                                    |
| Surfaces                    | `DiscoveredSurface`, `A2uiMessage`, `A2uiState`                                                                                                           |
| Requests and initialization | `SessionRequest`, `InitializeRequest`, `PromptRequest`, `ActionRequest`, `ConcurrentRequest`, `SessionInitialization`                                     |
| Context                     | `NavigatorContext`, `NavigatorContextProvider`, `CommerceContext`, `CommerceCartItem`, `CommerceContextProvider`                                          |
| Contracts                   | `ContractsSchema`, `ComponentContractSchema`, `ParsableSchema`, `SafeParseResult`, `ParseIssue`                                                           |
| Serialization               | `SerializedSession`, `SerializedTurn`, `SerializedTurnResponse`, `SerializedTurnAgent`, `SerializedInitialization`                                        |

It exports no state-library concept (store, slice, selector, thunk or reducer) and no transport DTO (AG-UI events, the converse request body). [Public API governance](./public-api-governance.md) describes the checks that keep it that way.

A second entry point, `@coveo/converse/private` (`src/private.ts`), is **for internal Coveo use only**: not supported for customers, and it may change without notice. It exports `createPrivateSession`, `PrivateSessionConfig`, `PrivateSession`, `PrivateSessionSnapshot`, `PrivateTurn`, `PrivateSerializedSession` and `PrivateSerializedTurn`, and re-exports the root entry. A `PrivateSession`'s turns are `PrivateTurn`s, which add `serverTurnId`: the `turnId` the gateway sends on the `RUN_STARTED` of the request that opened or last retried the turn, which is also the id of its `api.conversational.message` analytics event when the turn records one. The runtime holds turns as the internal `StoredTurn`, the same shape, and keeps the id only when `createPrivateSession` asks it to (`keepServerTurnIds`), so a public session neither folds nor restores it. The run of an action that opens no turn folds only its `ACTIVITY_SNAPSHOT`s into the active turn and skips its `RUN_STARTED`, so it can't replace the id. `PrivateSession.serialize()` returns a `PrivateSerializedSession`, whose turns carry `serverTurnId` (internally `StoredSerializedTurn`); the public `SerializedTurn` has no such field. The blob is the same `SerializedSession` version, so `createSession` restores one and drops the ids. The root entry never exports them, and `SessionConfig` keeps its required ids; `src/index.test-d.ts` checks both.

```mermaid
graph TB
    subgraph "Public surface (src/index.ts)"
        CS["createSession(config)"]
        SESSION["Session&lt;TContracts&gt;<br/>contracts · turns · sessionId · sessionToken · initialization<br/>surfaces · a2uiMessages · state · actionError · request<br/>concurrentRequests · concurrentFailures<br/>subscribe · getSnapshot · dispatchAction · isConcurrent<br/>cancel · retry · retryInitialization · serialize"]
    end

    subgraph "Internal (not exported)"
        STORE["Observable store<br/>{ turns, initialization, activeTurnId,<br/>sessionId, sessionToken, state }<br/>+ runtime-only request, actionError,<br/>concurrentRequests, concurrentFailures,<br/>unrecordedState, renderer stream"]
        FOLD["Pure fold<br/>foldActivity(turn, activity) → turn"]
        VALID["In-transit validation<br/>action-payload validation"]
        GATE["Single request<br/>(sendRequest, one at a time)"]
        LANE["Concurrent lane<br/>(announced concurrent actions)"]
        CACHE["Action cache<br/>(answers to cached actions)"]
        API["Unified endpoint client<br/>endpoint resolution · POST"]
    end

    CS --> SESSION
    SESSION -->|drives| STORE
    SESSION -->|folds stream via| FOLD
    SESSION -->|validates inbound ops| VALID
    SESSION -->|validates payloads| VALID
    SESSION -->|sends prompts and actions| GATE
    GATE -->|POST + stream| API
    SESSION -->|sends announced actions| LANE
    LANE -->|reads and fills| CACHE
    LANE -->|POST + stream| API

    style CS fill:#28a745,color:#fff
    style SESSION fill:#28a745,color:#fff
    style STORE fill:#4a9eff,color:#fff
    style FOLD fill:#4a9eff,color:#fff
    style VALID fill:#4a9eff,color:#fff
    style GATE fill:#4a9eff,color:#fff
    style LANE fill:#4a9eff,color:#fff
    style CACHE fill:#4a9eff,color:#fff
    style API fill:#6c757d,color:#fff
```

## Package structure

```
src/
├── index.ts                       # Public surface (ADR-010 / ADR-014 / ADR-016)
├── private.ts                     # @coveo/converse/private, for internal Coveo use only
├── session/
│   ├── create-session.ts          # createSession factory + shared runtime (request builder, dispatch/cancel/retry, stream loop)
│   ├── create-private-session.ts  # createPrivateSession: optional ids
│   ├── request-retry.ts           # Bounded retry of 409 conflicts and of transient initialize rejections
│   ├── access-token.ts            # The session's access token, renewed with renewAccessToken, shared by every request
│   ├── types.ts                   # Turn / TurnInput / TurnResponse domain model (ADR-010 model annex)
│   ├── store.ts                   # Plain observable store + subscribe/notify
│   ├── fold.ts                    # Pure fold + per-run surface derivation (ADR-015 interim)
│   ├── session-surfaces.ts        # Session-scoped surfaces over the ordered activity log (ADR-018)
│   ├── renderer-stream.ts         # Accepted A2-UI 1.0 messages and the session-wide renderer stream (ADR-023)
│   ├── turn-opening.ts            # Reads the turn-opening actions the producer announces (ADR-019)
│   ├── announced-actions.ts       # Reads the concurrent and cached actions the producer announces (ADR-020)
│   ├── concurrent-actions.ts      # The concurrent lane: latest dispatch per node, aborts, joined misses, unrecorded answers
│   ├── action-cache.ts            # Bounded, in-memory cache of answers to cached actions
│   ├── session-state.ts           # The session's validated state, and the unrecorded layer over it
│   ├── contracts.ts               # Structural type of the injected contracts schema (ADR-014)
│   ├── in-transit-validation.ts   # Node-identity registry; validates inbound updateDataModel ops against *State schemas
│   ├── resolve-operation.ts       # Maps an op path to a component's whole state or a field beneath it
│   ├── action-payload-validation.ts # Validates outbound action payloads before the POST
│   ├── state-path.ts              # /state/<id> JSON Pointer helpers
│   └── serialize.ts               # Versioned serialize / restore (ADR-011)
└── internal/
    ├── api/
    │   ├── organization-endpoint.ts # https://{orgId}.org.coveo.com
    │   ├── unified/               # Unified endpoint client (POST) and the request body types
    │   └── protocol/              # SSE buffering and parsing, stream reading, error and 409 handling
    ├── context/                   # Navigator / commerce context types
    └── utils/                     # id generation, dev-only warnings
```

## The session factory and runtime

`createSession(config)` (`src/session/create-session.ts`) builds a fresh observable store and returns a `Session`. There are no singletons and no module-level mutable state: two sessions created from identical configuration share nothing mutable ([ADR-009](./adr/0009-architecture-decision-charter-v2.md), charter conformance).

Both entry points share one runtime, `createSessionRuntime(config, requestScope, {keepServerTurnIds})`. Only `createPrivateSession` sets `keepServerTurnIds`, which keeps the gateway's `turnId` on each turn as `serverTurnId`. `requestScope` holds the fields that scope every request, sent ahead of the keys the session builds itself (`language`, `country`, `currency`, `clientId`, `message`, `action`, `conversationSessionId`, `conversationToken`, `context`, `pinnedProducts`) with `initialize`, prompts, and actions, concurrent and cached ones included. `createSession` checks `agentConfigurationId` and `trackingId` and passes them. `createPrivateSession` passes whichever of its optional `agentConfigurationId` and `trackingId` are set, without validating them: the endpoint does. The optional `sessionId` (a UUID) and `sessionToken` seed the store's keys, which every request sends as `conversationSessionId` and `conversationToken`, from the first one, until the endpoint sends others; `session.sessionId` and `session.sessionToken` read them. With a token, the session continues the one it names: its `initialize` still goes out, and the endpoint resumes it or answers with new keys. An id without a token, configured, restored or sent by the endpoint, is unconfirmed: when a request ends while the id is still unconfirmed and the request may have reserved it (it succeeded, got no response, or got a `403`, `502` or `504`), the session drops the id, so the endpoint assigns one. Neither key can be combined with `sessionToRestore`. Both entry points require a `navigatorContextProvider`, and the runtime fails a request whose navigator context has a blank `language`, `country` or `currency`.

The runtime owns the initialize / dispatch / cancel / retry orchestration and the SSE-consumption loop that folds each event into the run a request streams into, its run target: a turn, or the initialization:

- **`initialize`** — unless the session was created with `initialize: false`, or restored without a token, `createSession` queues a microtask that sends the `initialize` action (`{name: 'initialize', timestamp, context: {}}`, with no `surfaceId` or `sourceComponentId`) through `sendRequest`, unless a request dispatched in the same task is already in flight. Unless `initialize: false`, both factories throw when the contracts don't declare `SessionShell`: contracts that declare it open the session with `initialize`, whether or not `SessionShell` declares an `initialize` action, and `initialize`'s payload is not validated against the contracts. `request` is `{kind: 'initialize'}` meanwhile. Its run is folded into `session.initialization` (`foldInitialization` in `fold.ts`, which keeps its activities, its status and, when it fails, `error`, `reason`, `errorCode` and `httpStatus`), never into a turn; it adopts the session keys like a prompt, and a transient rejection is retried (below) before a failure is recorded there ([ADR-018, as amended](./adr/0018-session-scoped-surfaces-and-initialize.md)). `retryInitialization()` sends it again once it has failed, a restored session's included; it does nothing while a request is in flight, and throws on the same contracts check.

- **`dispatchAction(message)`** — the single consumer-facing entry point, wired as the renderer's action handler (for example `new MessageProcessor(catalogs, session.dispatchAction, {version: '1.0'})` with `@a2ui/web_core`). It never rejects: every refusal is a dev-only warning. A dispatch made while a request is in flight is withheld, unless the producer announced it as concurrent (see [The concurrent lane](#the-concurrent-lane)).
  - A `submitPrompt` action (`{name: 'submitPrompt', payload: {prompt}}`) needs no active turn. It opens a new `streaming` turn, builds a request (invoking both context providers fresh), POSTs to the endpoint, and folds the streamed response into that turn.
  - A component action is the `action` an A2-UI v1.0 renderer reports (`A2uiRendererAction`, the specification's renderer-to-agent `action` object). The runtime recovers the dispatching component's `component` discriminant from the session's node-identity registry (derived from the session's activity log), validates the payload against that component's action schema, and sends the action to its own originating surface. It is withheld when it has no `sourceComponentId` (for example a wrapped `userAction`), when the node resolves to no component, when its surface is a restored read-only surface (see [Serialization and restoration](#serialization-and-restoration)) or a shell a resume replaced, when the payload fails validation, or when it opens no turn and there is neither an active turn nor an initialization to stream into. The action's response streams into the active turn, or into the initialization before the first turn, unless the producer announced the action as opening a turn, in the AG-UI `metadata` of the surface's snapshot (`turnOpeningActions`, read by `src/session/turn-opening.ts`; the fold keeps each activity's `metadata`, and merges a replacing snapshot's onto it by entry): then it opens a new `streaming` turn whose `input.action` records it, even before the first turn, and that turn becomes the active turn ([ADR-019](./adr/0019-turn-opening-actions.md)). An action that does not open a turn only folds its surface snapshots, whichever run created its surface: its run, its text and its failure leave the status and response of the active turn, or of the initialization, as they are, and a failure sets `actionError` (ADR-018, as amended).
- **`cancel()`** — stops consuming the in-flight stream. A streaming initialization, or a streaming turn, opened by a prompt or by an action, keeps the partial `response` already folded and is marked `error` with `reason: 'cancelled'` (message `'Cancelled'`); an action that streams into a complete turn leaves it as it was. `request` stays set until the stopped request has unwound, so a dispatch made right after `cancel()` is withheld. A no-op when nothing is in flight.
- **`retry(turnId)`** — re-submits the original input of the last turn, only when it is `error`: its prompt, or the action that opened it, re-sent from the surface it was dispatched from without resolving it against the active turn. An action is refused on a read-only surface, unless the turn is the last restored one, and on a shell a resume replaced. Withheld like any dispatch while a request is in flight; any other `turnId` (unknown, non-error, or an earlier turn, whose answer would land before later turns' surfaces) is a no-op.

Prompts and actions reach the endpoint one at a time, through `sendRequest` in `create-session.ts`, except the concurrent actions below: the Gateway processes a single request per session, and each response is a whole-node snapshot, so overlapping streams would let the last to arrive win over a newer action. A dispatch made while a request is in flight is withheld rather than queued or preempted: the integrator holds it back until the session is free, reading `request`.

The session publishes its request state in its store: `request` is the request being sent (`{kind: 'initialize'}`, `{kind: 'prompt', turnId}` or `{kind: 'action', component, name, surfaceId, sourceComponentId, turnId?}`, with no `turnId` when it streams into the initialization), or `undefined` when idle. `sendRequest` publishes it before its first `await`, so it is set as soon as the dispatch returns. Each `dispatchAction` promise resolves once its own request ends, whatever its outcome, and at once when the dispatch is withheld, which is what an optimistic update needs to end.

Every request, prompt or action, is sent through a bounded retry loop (`callWithRetry` in `src/session/request-retry.ts`, called from `executeStream`): while the Gateway answers `409` with the `errorCode` `AGENT:ACTION_IN_FLIGHT` (parsed in `src/internal/api/protocol/error-handling.ts`), the request is rebuilt and resent after a backoff that starts at 250 ms (±20% jitter) and doubles, for up to 30 s in total (the time spent on each rejected request included), each wait capped at 4 s and the last one cut to what is left. The budget covers an aborted agent run winding down on the Gateway, which can't cancel it upstream yet. A request sent the moment `RUN_FINISHED` arrives can get a 409 too, because the Gateway commits the turn a few milliseconds later; the first retry absorbs it. The retrying request stays the one in flight, so nothing touches the turn. The wait is abortable, so `cancel()` ends it like a stream; an abort during a resent request is handled the same way, since the client reports it as a failed call rather than throwing it.

`executeStream` returns a request rejected before streaming, the conflict budget run out included, to its caller:

- a prompt fails its turn, and `initialize` fails the initialization;
- an action that owns its turn (it opened it, or `retry` re-sends it) fails that turn, and also sets `actionError` when the rejection is a conflict;
- any other action sets the session-level `actionError` (cleared when the next action or prompt is sent) and its dispatch ends.

The same loop retries the automatic `initialize` when the client flags a rejection as `transient` (a network error, `429`, `502`, `503` or `504`; see `isTransientStatus`): up to 3 attempts within 5 s, attempts included, with a jittered doubling backoff from 500 ms, or from 1 s for a `429` to clear the Gateway's one-second rate-limit window (browsers can't read its `Retry-After`), and no retry whose wait doesn't fit the budget. Before a retry, a client-chosen session id the failed attempt may have reserved is dropped. The retrying `initialize` stays the request in flight, so dispatches are withheld meanwhile. `retryInitialization()` re-sends a failed `initialize` without these retries ([ADR-018, as amended](./adr/0018-session-scoped-surfaces-and-initialize.md)).

The session holds its access token (`holdAccessToken` in `src/session/access-token.ts`): it reads `config.accessToken` once, and a renewal replaces it. Every request goes through that one holder: `executeStream` around `callWithRetry`, and the concurrent lane, log-only and page actions around their single call. With `renewAccessToken`, a request first waits for a renewal when one is in progress, or when the token is a JWT less than 60 s from its `exp`, except log-only and page actions (`atOnce`): they still reach `fetch` before their dispatch returns, with the current token, which is valid until its `exp`. A token already that close to its `exp` when the session gets it, from the configuration or a renewal, is never renewed ahead, so a clock that runs ahead or a very short-lived token doesn't renew before every request. When the endpoint rejects the token with a `401` or `419`, the request waits for the renewal in progress, or starts one unless another request renewed the token since it was sent, then is sent once more: for the main lane, a whole new `callWithRetry`, with full budgets, whose first attempt is the refused request, as it went on the wire (its retries rebuild theirs, as every retry does); for a single call, the request of its dispatch, copied as it goes on the wire, with the same abort signal and `keepalive`. A single call that waited for a renewal before it was sent also sends its dispatch's request, so its payload, page, locale and conversation keys stay its dispatch's, and its answer matches the payload and locale its cache key holds. Such a request reads only the shopper's consent again (`withConsentOf`): once it is withdrawn, the request drops the shopper's identifiers, as one built without consent; consent never widens, so a resend narrows the request last sent and never carries identifiers the refused request dropped. A request that waited for a renewal before it was sent takes part in no other, so requests that need one at the same time share one `renewAccessToken` call, and a failing one is called once per request. When the endpoint rejects such a request, it is sent once more only with a token another request renewed since it was sent, while no renewal is in progress. A renewal that hasn't settled within 10 s (`RENEWAL_TIMEOUT_MS`) fails like a rejected one, so the next request can try again. An abort ends a request's wait for a renewal, as it ends a retry's wait, while the renewal goes on for the next request. A failed renewal keeps the token and leaves the rejection to the caller; a `403` is never renewed: the endpoint answers it to another caller's token.

### The concurrent lane

An action the producer announces as concurrent, in the AG-UI `metadata` of the surface's snapshot (`concurrentActions`, with an optional `cache` policy for the lifetime of its answers, read by `src/session/announced-actions.ts` as `turnOpeningActions` is), skips `sendRequest` ([ADR-020](./adr/0020-cached-and-concurrent-actions.md)). `issueAction` routes it to `issueConcurrentAction` before anything else (an action also announced as turn-opening included, with a dev-only warning), so it never sets `request`, and `cancel()`, `submitPrompt` and `sendRequest` ignore it. Dispatched before the session has its token, it is withheld: dropped with a dev-only warning, never sent later. Its payload is validated as any action's, before `src/session/concurrent-actions.ts` sends it. A malformed announcement entry (for example a `cache.ttlMs` that is not a finite number above 0) is ignored, and the latest well-formed announcement the activity log still holds stands. A replacing snapshot (`replace: true`, same `messageId`) merges its `metadata` onto the activity it replaces entry by entry, so its malformed entry overwrites a well-formed one on that activity: only one on another activity can then stand, if any. `session.isConcurrent({surfaceId, name})` tells an integrator whether a dispatch would take this lane: the action is announced as concurrent and the session has its token. An action announced with `"logOnly": true` ([ADR-021](./adr/0021-delivered-log-actions.md)) is sent outside the lanes by `ConcurrentActions.log`: every dispatch, with `keepalive` and no abort signal, reaching `fetch` before `dispatchAction` returns, from any surface the session holds (read-only and replaced ones included: the session's `issue` checks for it before refusing them). Its answer is read only for a failure, a dev-only warning; it is never applied, listed or retried. A page action ([ADR-022](./adr/0022-session-shell-page-actions.md)), an `{event: {name, context}}` the app dispatches from its own pages, takes the same path with no surface: `dispatchAction` recognizes it before any other message, `issuePageAction` refuses `initialize` and validates the payload against `SessionShell`'s contract with `validateActionPayload`, and `ConcurrentActions.logPageAction` sends it with no `surfaceId` or `sourceComponentId`, as `initialize` is sent, whether the session has a shell, a token or a request in flight. Its type, `PageAction<TContracts>`, derives the names and payloads from the `SessionShell` member of the contracts, reading each payload's parsed type from its `safeParse`.

- **Latest wins per source node.** `src/session/concurrent-actions.ts` keeps one lane per `(surfaceId, sourceComponentId, name)` and the cache key of its latest dispatch. A newer dispatch aborts the lane's uncached request in flight. A cached miss is never aborted: it runs to the end and its answer is cached, and a dispatch with the same key joins it. Each surface snapshot of an answer is applied only while its dispatch is the lane's latest, checked before each write; when a snapshot was passed over or another dispatch joined the request, the node may show something else since (A, B, then A while A is in flight, or a recorded write in between), so the whole answer is applied again once its stream ends, if its dispatch is still the latest. An aborted request applies nothing it still delivers.
- **The cache.** `src/session/action-cache.ts` keys an answer by surface id, source node, action name, the request's `language`, `country` and `currency`, and payload, serialized with sorted keys. It holds 100 entries per session, drops the least recently used first, reuses an entry while it is younger than the currently announced `ttlMs`, and is never serialized. A hit sends nothing, becomes the lane's latest dispatch and is applied as an answer is. An answer is cached only when its stream ends with a terminal event and no `RUN_ERROR`, and only its messages that `acceptUnrecordedWrites` keeps.
- **Applied, not recorded.** An answer is folded into no run, and its session keys and `metadata` are not read. `acceptUnrecordedWrites` (`src/session/session-state.ts`) keeps only its `updateDataModel` messages that validate against a node the recorded runs hold, never a write of a surface's whole data model, and the same accepted messages reach the renderer stream and the store's `unrecordedState` layer; anything else is dropped with a dev-only warning. `session.state` shows the recorded `state` with the layer on top. Folding a recorded snapshot drops the layer's values at or under each path it writes and the surfaces it creates or deletes, and writes it into a layer value above its path, so `session.state` matches the renderer, which applies the writes in order. `serializeSession` saves the recorded `state` alone, so a restored session has no layer.
- **In flight.** The store's runtime-only `concurrentRequests` lists each lane whose latest dispatch awaits its answer. A dispatch is listed when it is sent, a joined miss included, and dropped once it settles, before its promise resolves, unless a later dispatch claimed the lane meanwhile; a claim answered from the cache or failing before it is sent drops the lane at once. A claim of a listed lane keeps its entry, so a re-dispatch notifies no empty list. A dispatch publishes its lane in one store update, after its claim, its abort controller and its request are in place, and does nothing after it: a subscriber that dispatches on the same lane during that notification supersedes it as any later dispatch does.
- **Failures are reported apart.** The request is sent once, without the conflict retry. A refusal (with its status as `httpStatus` and its body's `errorCode`), a `RUN_ERROR` (with its `code` as `errorCode`), a stream that ends without a terminal event or a request that cannot be built replaces its lane's entry in the store's runtime-only `concurrentFailures`, with a dev-only warning, when the dispatch is still its lane's latest; an aborted or superseded dispatch reports nothing, and a joined miss reports its failure once. The lane's next claim drops the entry. It never touches `actionError`, the single request's, and changes no run. Once the producer revokes an action's concurrency, `streamAction` hands its lane to the single request when it sends it (`supersede`): in one store update the lane is claimed with no key, so an earlier concurrent dispatch is no longer the latest and its uncached request is aborted, and the lane leaves both lists.

The runtime holds the in-flight stream's `AbortController` per session instance — never module-level — so two sessions never contend, and a stream superseded by a newer one never touches the turn.

Cancellation is modeled as a terminal `error` turn, not a distinct status. A cancelled turn and a failed turn share every lifecycle property — both are terminal, non-streaming, retryable, and preserve their partial `response` — so no runtime branch distinguishes them, and adding a separate `cancelled` status would only widen `TurnStatus` without changing behavior. What tells them apart is a structured `reason` on the errored turn or initialization, present only when `status === 'error'`, so consumers never string-match `error`:

- `'cancelled'` — `cancel()` stopped it while it streamed (`cancelRun`). `error` stays `'Cancelled'`.
- `'failed'` — anything else: a `RUN_ERROR` or a Coveo `error` event (folded in `src/session/fold.ts`), a request the endpoint rejected, a network error, a request that could not be built, a stream that ended without a terminal event (all through `failRun`), or a run restored while it was streaming (`'Stream was interrupted'`).

A `RUN_ERROR` also keeps the Gateway's `code` as `errorCode` (an `AGENT:<ID>` string such as `AGENT:UPSTREAM_TIMEOUT`), on the turn or the initialization it fails, or on `actionError` when it fails an action that does not own its turn. A request the Gateway rejects before streaming keeps the HTTP status as `httpStatus`, and its JSON body's `errorCode`, on the same objects: the client reads the body once (`readRejectionBody` in `src/internal/api/protocol/error-handling.ts`), cancelling one still unread after 2 s, and shares it with the `409` and `400` readers, and `executeStream` reports the last attempt of `callWithRetry`, the resend's after a renewed access token, as a concurrent action does. A network error, a `RUN_ERROR`, a broken stream and a request never sent have no `httpStatus`. The Gateway's messages end with a documentation URL, so consumers choose their text from `reason`, `errorCode` and `httpStatus` rather than showing `error` as is. A stop never reaches the wire, so `reason` is session state only. `retry` rebuilds the turn, which drops `error`, `reason`, `errorCode` and `httpStatus`.

## The observable store

`src/session/store.ts` holds `{ turns, initialization?, activeTurnId?, sessionId?, sessionToken?, state? }` (the persisted fields), plus the runtime-only `actionError`, `request`, `concurrentRequests`, `concurrentFailures`, `unrecordedState` and renderer stream, which are never serialized. It exposes `getState`, an internal setter that notifies on change, and `subscribe(listener) → unsubscribe`. Every registered subscriber is notified exactly once per change. `session.getSnapshot()` gathers the session's `turns`, `initialization`, `surfaces`, `a2uiMessages`, `state`, `request`, `actionError`, `concurrentRequests` and `concurrentFailures` into one frozen `SessionSnapshot`, and returns the same object until one of them changes, so a change to anything else, such as the session keys, keeps it. There is no state library in the package ([ADR-010](./adr/0010-unified-endpoint-session-client.md)).

## The pure fold

`src/session/fold.ts` exposes `foldActivity(previousTurn, activity, {keepServerTurnId}) → nextTurn` — the single place a `TurnResponse` is constructed from the stream; `foldInitialization` wraps it for the initialization. It is a pure reduction: folding the same activity sequence twice yields deeply-equal turns. The session, not the fold, validates and applies the state a snapshot carries (see [Session-scoped surfaces](#session-scoped-surfaces)).

The fold maps each SSE activity into the active turn's `response`:

- Text-message events accumulate into `response.agent.messages` (the `agent` facet is created lazily, signaling the router invoked an agent).
- Tool-call events accumulate into `response.agent.toolCalls`. Reasoning events are ignored.
- `ACTIVITY_SNAPSHOT` events append to `response.activities` (a `replace` snapshot merges onto the activity with the same `messageId`) and re-derive the turn's surfaces from its activity list.
- Terminal events (`RUN_FINISHED` / `turn_complete`, `RUN_ERROR`, a Coveo `error` event) set `status` to `complete` or `error`; a failure also sets `error`, `reason: 'failed'` and, from a `RUN_ERROR`'s `code`, `errorCode`.
- With `keepServerTurnId` (private sessions), `RUN_STARTED` sets the turn's `serverTurnId`.

## Session-scoped surfaces

Surfaces live in the session, not in the turn that created them ([ADR-018](./adr/0018-session-scoped-surfaces-and-initialize.md)). The session derives them from one ordered activity log (`sessionActivities`), the initialization's activities, then every turn's, in order; since it sends one request at a time, that is the order in which the operations arrived. A surface lives from its `createSurface` until its `deleteSurface`, whichever runs carry them, and a `createSurface` for a live id replaces that surface.

- **Surfaces.** `src/session/session-surfaces.ts` (`deriveSessionSurfaces`) derives `session.surfaces` from the activity log, and narrows each turn's `response.surfaces` to the live surfaces it created. A surface a later run creates again under its live id stays with the turn that first created it, and one the initialization created belongs to no turn. A loading placeholder stays listed only while the run that last created it is `streaming` or the request in flight streams into it, and an action that streams into an earlier run keeps out the placeholders that run had already left behind when it started (`abandonedPlaceholderIds`), so the view is recomputed when the turns, the initialization or the request change.
- **State.** In the same store change that folds a surface snapshot, `src/session/session-state.ts` (`applyInboundOps`) validates the snapshot's `updateDataModel` ops against the session's node-identity registry and applies the conforming ones to the session's `state`. `session.state` is that recorded `state` with the concurrent lane's unrecorded layer on top, limited to the entries of the live surfaces.
- **Renderer stream.** In that same change, the snapshot's A2-UI v1.0 messages are appended, unchanged, to the session's renderer stream (`appendToRendererStream`), which only grows: a `deleteSurface` precedes a `createSurface` that replaces a live surface, and an `updateComponents` or `updateDataModel` for a surface that is not live is left out, since the renderer refuses both (see [The renderer stream](#the-renderer-stream)).
- **Dispatch.** An action resolves its source component in the session's registry, so any live surface accepts actions. Unless it opens a turn or takes the concurrent lane, its run only folds its surface snapshots into the active turn, or into the initialization before the first turn, never its lifecycle events or text, and its failure sets `actionError` (`ActionError`, which identifies the action) without changing any run (ADR-018, as amended).

## The Turn / TurnResponse domain model

`src/session/types.ts` defines the canonical runtime model ([ADR-010](./adr/0010-annex-model.md) model annex):

```typescript
interface Turn {
  id: string;
  input: TurnInput;
  response: TurnResponse;
  status: 'streaming' | 'complete' | 'error';
  error?: string; // present iff status === 'error'
  reason?: 'cancelled' | 'failed'; // present iff status === 'error'
  errorCode?: string; // the RUN_ERROR's or rejection's code, such as 'AGENT:UPSTREAM_TIMEOUT'
  httpStatus?: number; // the HTTP status of a rejection before streaming
}

interface TurnInput {
  prompt?: string; // a turn opened by submitPrompt
  action?: TurnAction; // a turn opened by an action: {component, name, surfaceId, sourceComponentId, context?}
}

interface TurnResponse {
  activities: Activity[]; // raw snapshot log, latest snapshot per messageId, defaults to []
  surfaces: DiscoveredSurface[]; // the live surfaces this turn created
  agent?: {messages: AgentMessage[]; toolCalls: ToolCall[]};
}
```

`activities` is routing-neutral and always present. Only `messages` and `toolCalls` are agent-specific; they live under the optional `agent` facet, whose presence signals "the router invoked an agent". Consumers read `turn.input.prompt` or `turn.input.action`, `turn.response.surfaces` (where to draw the turn's blocks) and `turn.response.agent?.*`; the renderer stream and the component state live on the session.

## Validation

The injected contracts schema is validated against at two boundaries, both inside the core, so a consumer never runs Zod ([ADR-016](./adr/0016-inline-state-consumption-remove-remote-controller.md)):

- **Inbound state** (`src/session/in-transit-validation.ts`) — each `updateDataModel` op is resolved to its component through the node-identity registry and validated in transit: a whole-component op (`/state/<id>`) against the component's `*State` schema, a partial op against the sub-schema at its path. A conforming op is applied to the session's `state`. An op without a `path`, or at `/`, replaces the surface's whole data model: only its `state` is kept, each node's state validated against its component's `*State` schema, and any failure drops the whole op. Any other path outside `/state/<id>` of a present component (for example `/isLoading`) is dropped as `unresolved-path`, and a non-conforming op is dropped too, so the previous value stays. A `createSurface`'s inline `dataModel` starts the surface's `state` the same way, except that a node state that fails is left out on its own.
- **Outbound actions** (`src/session/action-payload-validation.ts`) — an action's payload is validated against the component's action schema before the POST; a non-conforming one is withheld.

`session.a2uiMessages` is derived from the raw activities, not from `session.state`, so a renderer fed from it receives every inbound op, including those in-transit validation drops, and the whole `createSurface.dataModel`, including node states that validation left out of `session.state` (see [Recorded interim debt](#recorded-interim-debt-and-out-of-scope-items)).

## Injected schema, endpoint, and context

- **Contracts schema** ([ADR-014](./adr/0014-consumer-supplied-endpoint-and-schema.md)) — `config.contracts` is the sole source for component-state and action-payload validation. The package declares no dependency on any specific schema package; it accepts any Zod discriminated union on `component` through a structural type (`src/session/contracts.ts`) that reads only public Zod API. `zod` is a peer dependency spanning both majors (`3.25.76 || ^4`), so validation runs through the single `zod` instance resolved by the injected schema. A consumer whose renderer is built on Zod 3 injects a Zod 3 schema.
- **Endpoint** — when `endpoint` is provided the client POSTs to it verbatim (nothing appended); when absent it resolves `https://{orgId}.org.coveo.com` and appends the fixed converse path `/api/preview/organizations/{orgId}/converse`. A missing/empty org fails before any network call.
- **Context providers** ([ADR-012](./adr/0012-client-owned-context.md)) — `navigatorContextProvider` (required, and the source of the request's `language`, `country` and `currency`, and of `context.capture`: `false` when `clientId` is blank, since the endpoint rejects a capture without one, else the app's `capture`, `true` when absent; with `false`, `buildBaseRequest` sends no `clientId` and a `null` `referrer` and `userAgent`) and `commerceContextProvider` are synchronous and read fresh per request in the request builder. An absent commerce provider sends the structural-empty "absent" encoding (`cart: []`, no `pinnedProducts`/`source`/`custom`); a present-but-empty provider sends `cart: []` distinguishably. Context is never serialized, so a restored session reads today's context from the providers.

## Serialization and restoration

`src/session/serialize.ts` ([ADR-011](./adr/0011-session-serialization.md)) defines a versioned `SerializedSession`, intentionally distinct from the runtime `Turn` type. Its `version` is `SERIALIZED_SESSION_VERSION`, currently 8, and a restore accepts only that version: any other throws an error named `UnsupportedSerializedSessionVersionError` (the class isn't exported), with no migration. A change to the persisted shape bumps it when a snapshot of the previous version would restore wrongly or not at all (a field removed, renamed, retyped, newly required, or whose meaning changes), and is then a breaking change. A new optional field keeps the version. It records the session's `catalogId`, which the endpoint wrote on every surface the session holds, and a restore accepts only the restoring session's: any other throws an error named `SerializedSessionCatalogIdMismatchError` (not exported either).

| Field                                                                                   | Persisted               | Scope            |
| --------------------------------------------------------------------------------------- | ----------------------- | ---------------- |
| `id`, `input` (`prompt`, `action`), `status`, `error`, `reason`, `errorCode`            | yes                     | all turns        |
| `httpStatus`                                                                            | yes                     | all turns        |
| `serverTurnId`                                                                          | yes                     | private sessions |
| `initialization` (activities, status, error, reason, errorCode, httpStatus)             | yes                     | session-level    |
| `sessionId`, `sessionToken`, `activeTurnId`                                             | yes                     | session-level    |
| `catalogId`                                                                             | yes                     | session-level    |
| `response.activities`                                                                   | yes                     | all turns        |
| `response.agent.{messages,toolCalls}`                                                   | yes                     | turns with agent |
| `state` (validated, recorded data model)                                                | yes, omitted when empty | session-level    |
| `response.surfaces`                                                                     | no                      | derived          |
| renderer stream (`a2uiMessages`)                                                        | no                      | derived          |
| `unrecordedState`, `request`, `actionError`, `concurrentRequests`, `concurrentFailures` | no                      | runtime-only     |

On restore, the surfaces and the renderer stream are re-derived from the persisted `activities` of the initialization, then of each turn, in order; a turn or initialization persisted mid-stream (`streaming`) is downgraded to `error` (`'Stream was interrupted'`, `reason: 'failed'`) preserving its partial response; an unsupported `version` or another `catalogId` is rejected without partially populating a session. `sessionId` / `sessionToken` are used only as continuity keys to continue the same backend conversation. With a token, the restored session resumes through `initialize`: the restored shell's activities stay in the initialization until the run's first activity replaces them (`withoutRestoredShell`), which drops the old shell's state and appends its `deleteSurface` to the renderer stream. `deriveSessionSurfaces` marks `readOnly` every surface whose latest `createSurface` is one of the activities of a restored turn before the last one that created a surface (tracked by identity), and `dispatchAction` and `retry` refuse their actions, except the ones the producer announces as log-only, which `dispatchAction` sends ([ADR-021](./adr/0021-delivered-log-actions.md)). If the resuming `initialize` answers with another session id, the key handler of `consumeStream` drops the turns, and the state and renderer surfaces the new initialization did not create ([ADR-018](./adr/0018-session-scoped-surfaces-and-initialize.md), as amended).

## Surface derivation (ADR-015 — recorded interim debt)

The surfaces are a typed projection of `activities`, so no consumer walks raw activities to discover surfaces. `deriveSurfaces` in `fold.ts` derives a run's list, and `deriveSessionSurfaces` in `session-surfaces.ts` builds the session's view on it. Other modules read the activities' A2-UI messages for their own purposes: the node-identity registry (`in-transit-validation.ts`), the renderer stream rebuilt on restore (`serialize.ts`), and the surface ids a run created (`create-session.ts`). The core interprets no root component type: a consumer reads `rootComponentType` (for example, to pick a loading placeholder). The raw-activity traversal is recorded interim debt per [ADR-015](./adr/0015-surface-and-route-derivation.md); it persists until server-surfaced typed routing lands (ADR-015 Option C, a separate future ADR). Because `surfaces` is derived (never persisted), dropping it and recomputing from `activities` reproduces a deeply-equal list.

Derivation follows the A2-UI surface lifecycle in stream order: `deleteSurface` removes a surface from the list, and a re-created surface moves to the end. Each `DiscoveredSurface` also carries `isLoading`, read from the surface's effective data model (`createSurface.dataModel`, then any `updateDataModel` at `/`, with no path, or at `/isLoading`), so a consumer can draw a loading placeholder for its `rootComponentType` until the agent deletes the surface or clears the flag.

A `createSurface` without a `catalogId` is a surface like any other: from A2-UI v1.0 the default catalog is optional, and each component of such a surface names its own.

### The renderer stream

Agent Gateway emits A2-UI v1.0, and the renderer consumes it as is, whichever A2-UI 1.0 renderer the consumer uses. `src/session/renderer-stream.ts` (`appendToRendererStream`) appends each surface snapshot's messages, unchanged, to the session's renderer stream ([ADR-023](./adr/0023-a2ui-1-0-renderer-stream.md)):

- a `createSurface` keeps its inline `components` and `dataModel`, and an `updateDataModel` with `value: null` keeps it, since the specification defines it as deleting that key;
- before a surface snapshot is folded, `inRendererProtocol` keeps only the messages the session accepts, so a message it refuses reaches no activity, surface, state or renderer stream: it accepts a message whose envelope `version` is `"1.0"` and that holds exactly one operation, and refuses a surface operation without a non-empty `surfaceId` or with an `actionId` beside it, an `updateDataModel` without the `value` the specification requires, and one whose `path` has an empty token;
- the stream follows the surface lifecycle across every run of the session, because one long-lived renderer reads it and the specification makes two cases errors: a `deleteSurface` is inserted before a `createSurface` that re-creates a live surface, and an `updateComponents` or `updateDataModel` for a surface that is not live is dropped. A `deleteSurface` for a surface the stream has never created is dropped too, since the specification requires its `createSurface` to have been sent; one for a surface already deleted is forwarded.

## Recorded interim debt and out-of-scope items

These are intentionally **not yet implemented**:

- **Interim surface derivation** from raw activities (ADR-015 interim) — see above. It is retired once the server sends typed routing.
- **Renderer stream bypasses validation** — `session.a2uiMessages` is built from raw activities, so inbound ops that in-transit validation drops from `session.state` still reach the renderer, and so do the node states of a `createSurface.dataModel` that validation leaves out of `session.state`. A fix must cover both: filtering only the streamed `updateDataModel` ops still lets those seeded states through.
- **Enforced action-payload typing at the renderer boundary** — the renderer hands `dispatchAction` a loosely typed action, so per-component action typing is applied by convention (the consumer opts into the contract package's action types) rather than enforced at the boundary ([ADR-016](./adr/0016-inline-state-consumption-remove-remote-controller.md)). Recoverable later if the package owns binding resolution.
- **Page actions** — [ADR-022](./adr/0022-session-shell-page-actions.md) (`SessionShell` page actions with no surface) is accepted but not implemented.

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
    S->>Store: request = {kind: 'prompt'}, open a streaming turn
    S->>API: POST request (context read fresh)
    API->>Coveo: POST .../converse
    Coveo-->>API: SSE response
    API-->>S: response stream
    loop per parsed SSE event, up to RUN_FINISHED
        S->>Fold: foldActivity(turn, event)
        Fold-->>S: nextTurn (activities / surfaces / agent? / status)
        S->>Store: replace active turn, apply validated ops to state, append to renderer stream
        Store-->>UI: subscriber notified → re-render
    end
    S->>Store: request = undefined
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
