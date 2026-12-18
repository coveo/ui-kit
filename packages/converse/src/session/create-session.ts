/**
 * Session factory + runtime.
 *
 * `createSession(config)` returns a {@link Session}: the lean client handle for
 * one continuous, token-carrying interaction with the unified converse
 * endpoint.
 *
 * The session owns a plain {@link SessionStore} and drives it with the pure
 * {@link foldActivity} reduction, plus the initialize / dispatchAction / cancel /
 * retry / stream-consume orchestration.
 *
 * The runtime ({@link createSessionRuntime}) receives the fields that scope every
 * request as an input: `createSession` passes its required `agentConfigurationId` and
 * `trackingId`, and the private entry point's `createPrivateSession` passes whichever of
 * its optional ids are set. Both require a navigator context provider, whose locale every
 * request carries.
 *
 * There are no singletons and no module-level mutable state: every call to
 * `createSession` builds a fresh store, so two sessions created from identical
 * configuration share no mutable state.
 */

import {rejectionOf} from '@/src/internal/api/protocol/error-handling.js';
import {readEventStream} from '@/src/internal/api/protocol/stream.js';
import {parseSSEEvent} from '@/src/internal/api/protocol/sse-parser.js';
import type {NormalizedStreamEvent, RawSSEEvent} from '@/src/internal/api/protocol/stream-types.js';
import {createUnifiedEndpointClient} from '@/src/internal/api/unified/unified-endpoint-client.js';
import type {
  A2uiAction,
  ClientOwnedRequestFields,
  ConverseRequestModel,
  InitializeAction,
  PageActionEnvelope,
  RequestLocale,
  RequestScopeFields,
} from '@/src/internal/api/unified/unified-endpoint-types.js';
import type {
  CommerceContextProvider,
  NavigatorContext,
  NavigatorContextProvider,
} from '@/src/internal/context/index.js';
import {devWarn} from '@/src/internal/utils/dev-warn.js';
import {generateId} from '@/src/internal/utils/id-generator.js';
import {holdAccessToken} from './access-token.js';
import type {ActionOrigin} from './action-cache.js';
import {validateActionPayload} from './action-payload-validation.js';
import {concurrentAction, type ConcurrentAction} from './announced-actions.js';
import type {ContractsSchema, PageAction} from './contracts.js';
import {
  NO_CONCURRENT_FAILURES,
  NO_CONCURRENT_REQUESTS,
  createConcurrentActions,
} from './concurrent-actions.js';
import {
  EMPTY_RENDERER_STREAM,
  RENDERER_PROTOCOL_VERSION,
  appendToRendererStream,
  inRendererProtocol,
  type RendererStream,
} from './renderer-stream.js';
import {callWithRetry, type RetryOptions} from './request-retry.js';
import {createTurn, foldActivity, foldInitialization, SURFACE_ACTIVITY_KIND} from './fold.js';
import {deriveNodeIdentityRegistry} from './in-transit-validation.js';
import {restoreSession, serializeSession, type SerializedSession} from './serialize.js';
import {createSessionStore, type SessionStore, type SessionStoreState} from './store.js';
import {
  EMPTY_UNRECORDED_STATE,
  applyInboundOps,
  overlayUnrecordedState,
  releaseUnrecordedState,
  type UnrecordedState,
} from './session-state.js';
import {isTurnOpeningAction} from './turn-opening.js';
import {
  INITIALIZATION,
  abandonedPlaceholderIds,
  deriveSessionSurfaces,
  sessionActivities,
  targetStatus,
  type RunTarget,
  type SessionSurfaceView,
} from './session-surfaces.js';
import type {
  A2uiState,
  A2uiMessage,
  ActionError,
  Activity,
  ConcurrentFailure,
  ConcurrentRequest,
  DiscoveredSurface,
  SessionInitialization,
  SessionRequest,
  Turn,
  TurnAction,
  TurnInput,
} from './types.js';

// Kept structural so the renderer callback stays assignable without coupling this package to React
// or the renderer package.
/**
 * A user action as an A2-UI v1.0 renderer reports it.
 *
 * @remarks
 * This is the `action` object of the A2-UI 1.0 renderer-to-agent message
 * (`renderer_to_agent.json`), so any A2-UI 1.0 renderer can pass what it reports to
 * {@link Session.dispatchAction}: the object as is, or the message's `action` if the renderer
 * reports the whole message. `@a2ui/web_core`'s `MessageProcessor`, for example, passes this
 * object to the action handler given to its constructor, so `dispatchAction` can be that handler
 * with no adapter. It is declared structurally, so `@coveo/converse` depends on no renderer
 * package.
 *
 * @group Actions
 */
export interface A2uiRendererAction {
  /** The action name declared by the dispatching component's contract. */
  name: string;
  /** The A2-UI surface the interaction originated on. */
  surfaceId: string;
  /** The id of the node that dispatched the action. */
  sourceComponentId: string;
  /** The action payload, validated against the action's contract before it is sent. */
  context?: Record<string, unknown>;
  /** A timestamp set by the renderer. The session ignores it. */
  timestamp?: string;
}

/**
 * Submits a prompt from outside A2-UI composition, such as the integrator's search box, and opens
 * a new streaming turn for it.
 *
 * @remarks
 * Dispatched through {@link Session.dispatchAction} like any other interaction, but it needs no
 * rendered component, surface or active turn, so it can open the first turn of a session.
 *
 * @example
 * ```ts
 * await session.dispatchAction({name: 'submitPrompt', payload: {prompt: 'show me running shoes'}});
 * ```
 *
 * @group Actions
 */
export interface SubmitPromptAction {
  /** Identifies a prompt submission. */
  name: 'submitPrompt';
  /** The prompt to submit. */
  payload: {
    /** The prompt recorded as the new turn's `input.prompt`. */
    prompt: string;
  };
}

/**
 * The configuration accepted by {@link createSession}.
 *
 * @remarks
 * The context providers are synchronous functions the session calls before every request, so each
 * request carries the app's current context. A request resent after renewing the access token, and
 * a concurrent action that waited for a renewal, keep the context they were built with, except that
 * consent withdrawn meanwhile removes the shopper's identifiers.
 *
 * @group Session
 */
export interface SessionConfig<TContracts extends ContractsSchema = ContractsSchema> {
  // Injecting the contract keeps the runtime independent of any concrete contract package.
  /**
   * The component contracts the session validates against: a discriminated union on `component`,
   * each member carrying that component's `state` and `actions` schemas.
   *
   * @remarks
   * - It is the session's only validation source.
   * - Each `updateDataModel` operation the endpoint sends, and each node state in a
   *   `createSurface`'s inline `dataModel`, is validated against the component's `state` schema, or
   *   the part of it the operation's path addresses, before it applies to {@link Session.state}.
   * - Each action payload is validated against the component's `actions` schema for the dispatched
   *   action name before the action is sent.
   * - Any A2-UI contract package of this shape works, such as `@coveo/converse-schema`.
   */
  contracts: TContracts;
  /**
   * The unique identifier of the Coveo organization. The session derives the converse URL from
   * it and `environment`, unless `endpoint` is set.
   */
  organizationId: string;
  /**
   * The Coveo environment of the organization, which picks the host of the derived converse URL.
   * The session ignores it when `endpoint` is set. The converse API has no consumers on `hipaa`
   * yet.
   *
   * @defaultValue 'prod'
   */
  environment?: 'prod' | 'dev' | 'stg' | 'hipaa';
  /**
   * The token that authenticates every request, sent as a bearer token. A request without one
   * fails without being sent.
   *
   * @remarks
   * The session reads it once, when it is created. To replace it once it expires, pass
   * {@link SessionConfig.renewAccessToken}.
   */
  accessToken: string;
  /**
   * Returns a new access token, to replace the session's once it expires. Every later request
   * carries the new token.
   *
   * @remarks
   * - The session calls it before a request when its token is a JWT that expires within 60
   *   seconds, and when the endpoint rejects a request with a `401` or `419` before streaming. It
   *   then sends the request once more, with the new token, as it was first sent but without the
   *   shopper's identifiers if consent was withdrawn meanwhile. A request is renewed once at most.
   * - A token that isn't a JWT, or that is already within 60 seconds of its expiry when the session
   *   gets it, as with a clock that runs ahead, is renewed only once it is rejected.
   * - A log-only action or a {@link PageAction} is sent at once with the current token, without
   *   waiting for a renewal, so it survives a navigation. It is renewed only once it is rejected.
   * - Requests that need a new token at the same time share one call.
   * - The new token must belong to the caller the session's token belongs to: the endpoint binds a
   *   conversation to its caller and refuses another caller's token with a `403`, which the session
   *   never renews. To change caller, create a new session.
   * - A call that hasn't settled within 10 seconds counts as failed. When it fails, rejects or
   *   resolves with a blank token, or the endpoint also rejects the new token, the request fails as
   *   it would without it. If the request waited for the call before it was sent, it is still sent
   *   once more with a token another call renewed since, when no call is running.
   */
  renewAccessToken?: () => Promise<string>;
  /**
   * The full converse URL, to override the derived one. When set, the session sends every request
   * to it as is, appending nothing, and ignores `environment`.
   *
   * @defaultValue The Coveo converse URL of `organizationId` in `environment`.
   */
  endpoint?: string;
  /**
   * Ambient navigator context, read fresh per request. Its `language`, `country` and
   * `currency` are sent with every request and must not be blank.
   */
  navigatorContextProvider: NavigatorContextProvider;
  /**
   * The app's commerce context (cart, pinned products, sources and custom values), read before
   * every request.
   *
   * @remarks
   * Without a provider, requests carry an empty commerce context that the endpoint can tell apart
   * from a provided one, even one whose cart is empty.
   */
  commerceContextProvider?: CommerceContextProvider;
  /**
   * The catalog ID that the app's A2-UI contract package exports, such as `CONVERSE_CATALOG_ID`.
   * Sent with every request, as `a2uiRendererCapabilities`.
   *
   * @remarks
   * - The catalog ID carries the schema version the app is built on. The endpoint writes it on
   *   every surface it sends, so register the renderer's catalog under the same ID.
   * - The endpoint refuses a catalog ID it doesn't serve, such as one of a later schema version
   *   than its own, with a `400` before the turn starts. The request fails, and its error starts
   *   with `Catalog not supported` and names the schema version the endpoint serves.
   */
  catalogId: string;
  /** The identifier of the configured agent that answers the session. Sent with every request. */
  agentConfigurationId: string;
  /** The tracking identifier of the experience. Sent with every request. */
  trackingId: string;
  /**
   * A session returned by {@link Session.serialize}, to restore when the session is created.
   *
   * @remarks
   * - The session starts from the serialized transcript and keys (`sessionId`, `sessionToken` and
   *   the active turn), so it continues the same conversation on the endpoint.
   * - The surfaces its earlier turns created are {@link DiscoveredSurface.readOnly | read-only};
   *   those of the last turn that created one stay live, and so does the last turn's retry.
   * - When it has a token, its `initialize` resumes the session: the restored shell stays until
   *   the first activity snapshot of the endpoint's answer replaces it. A failed turn opened from
   *   the restored shell can't be retried once that shell is replaced.
   * - Without a token, the session doesn't send `initialize` by itself.
   * - If the endpoint answers with another session instead, the restored turns are dropped, and
   *   `a2uiMessages` deletes their surfaces.
   * - It must have been serialized with the session's {@link SessionConfig.catalogId}.
   * - It can't be combined with `sessionId`.
   */
  sessionToRestore?: SerializedSession;
  /**
   * The conversation session id the session opens with. It must be a UUID, and it is sent as
   * `conversationSessionId` from the first request.
   *
   * @remarks
   * - Alone, it opens a new session under that id.
   * - If the first request ends before the endpoint sends a token, the session drops the id and
   *   the endpoint assigns one. It keeps the id after an error status other than 403, 502 or 504,
   *   or when the request was never sent.
   * - It can't be combined with `sessionToRestore`.
   */
  sessionId?: string;
  /**
   * The token of the session {@link SessionConfig.sessionId} names, to continue it. Requires
   * `sessionId`. When the session expired, its `initialize` starts a new one, and
   * {@link Session.sessionId} and {@link Session.sessionToken} return the new keys; with
   * `initialize: false`, the first prompt or action fails instead.
   */
  sessionToken?: string;
  /**
   * Whether the session opens itself with an `initialize` action, sent a microtask after
   * {@link createSession} returns so that a listener subscribed in the same task sees it start.
   *
   * @remarks
   * A restored session sends it only when it has a token. A prompt or non-concurrent action that
   * starts a request in the same task opens the session instead; a concurrent action, a page
   * action or a withheld dispatch does not suppress `initialize`. Pass `false` for tests, or for a
   * server that creates a session while rendering; the session keys then go out with the first
   * prompt or action. Unless `false`, {@link createSession} throws when the contracts don't
   * declare `SessionShell`.
   *
   * @defaultValue `true`
   */
  initialize?: boolean;
}

/**
 * The session's observable state as one immutable value, read through
 * {@link Session.getSnapshot}. Each field is the value of the {@link Session} member of the same
 * name at the time of the snapshot.
 *
 * @group Session
 */
export interface SessionSnapshot {
  /** The turns, as {@link Session.turns}. */
  readonly turns: readonly Turn[];
  /** The `initialize` run, as {@link Session.initialization}. */
  readonly initialization: SessionInitialization | undefined;
  /** Every live surface, as {@link Session.surfaces}. */
  readonly surfaces: readonly DiscoveredSurface[];
  /** The whole session's renderer stream, as {@link Session.a2uiMessages}. */
  readonly a2uiMessages: readonly A2uiMessage[];
  /** The validated data model of every live surface, as {@link Session.state}. */
  readonly state: A2uiState;
  /** The request in flight, as {@link Session.request}. */
  readonly request: SessionRequest | undefined;
  /** The last component action that failed, as {@link Session.actionError}. */
  readonly actionError: ActionError | undefined;
  /** The concurrent actions awaiting their answer, as {@link Session.concurrentRequests}. */
  readonly concurrentRequests: readonly ConcurrentRequest[];
  /** The failed concurrent actions, as {@link Session.concurrentFailures}. */
  readonly concurrentFailures: readonly ConcurrentFailure[];
}

// The handle exposes only the session client API, not an engine, interface, or state-library
// object.
/**
 * The client-side handle for one continuous interaction with the Coveo converse endpoint,
 * returned by {@link createSession}.
 *
 * @group Session
 */
export interface Session<TContracts extends ContractsSchema = ContractsSchema> {
  // Retained so the generic parameter is observable on the handle.
  /**
   * The contracts this session validates against, as passed in {@link SessionConfig.contracts}.
   */
  readonly contracts: TContracts;
  /**
   * The session's turns, oldest first, built from what the endpoint streams. Each turn's
   * `surfaces` are the live surfaces it created, so a transcript knows where to draw them.
   */
  readonly turns: readonly Turn[];
  /**
   * The conversation session id the session's requests carry: the configured or restored one,
   * then the one the endpoint sends. `undefined` until there is one, or after the session drops
   * an id the endpoint never confirmed. Store it with {@link Session.sessionToken} to continue
   * the session later.
   */
  readonly sessionId: string | undefined;
  /** The token the session's requests carry with {@link Session.sessionId}, once there is one. */
  readonly sessionToken: string | undefined;
  /**
   * The run of the `initialize` action that opened the session, or `undefined` when the session
   * sent none. Not a turn.
   *
   * @remarks
   * - Only `initialize` changes its `status`. The surface snapshots of a component action
   *   dispatched before the first turn are recorded here too, unless the action opens a turn.
   * - The session briefly retries a transient rejection of the `initialize` it sent itself, while
   *   {@link Session.request} stays `{kind: 'initialize'}`.
   * - Once its `status` is `'error'`, no surface it would have created is coming: the first
   *   prompt still opens the session, and {@link Session.retryInitialization} sends `initialize`
   *   again.
   */
  readonly initialization: SessionInitialization | undefined;
  /**
   * Every live surface of the session, in creation order, whichever run created it. A
   * surface lives from its `createSurface` until its `deleteSurface`, and a `createSurface` for a
   * live id replaces that surface. {@link DiscoveredSurface} describes when a loading placeholder
   * is listed and which surfaces are read-only.
   */
  readonly surfaces: readonly DiscoveredSurface[];
  /**
   * The session's whole renderer stream: the A2-UI 1.0 messages of every run and of the answers
   * to concurrent actions, unchanged, in arrival order. It only grows: feed each new message to a
   * single renderer once.
   *
   * @remarks
   * - It follows the surface lifecycle across runs, so one renderer can process it: the session
   *   adds a `deleteSurface` before a `createSurface` that replaces a live surface, and leaves out
   *   an `updateComponents` or `updateDataModel` for a surface that isn't live, and a
   *   `deleteSurface` for a surface the stream never created. A resume that replaces the restored
   *   shell adds a `deleteSurface` for each of its surfaces.
   * - A message a 1.0 renderer would reject is left out: one whose `version` isn't `"1.0"`, one
   *   that carries more or fewer than one operation, or a surface operation without a `surfaceId`
   *   or with an `actionId`. So is an `updateDataModel` without a `value`, or whose `path` has an
   *   empty segment.
   * - The answer to a concurrent action adds only its `updateDataModel` messages that
   *   {@link Session.state} accepts.
   */
  readonly a2uiMessages: readonly A2uiMessage[];
  /**
   * The validated data model of every live surface, keyed by surface id, whichever run wrote it.
   *
   * @remarks
   * - Each write the endpoint sends is validated against the injected contracts, as
   *   {@link SessionConfig.contracts} describes, before it applies here. A write that fails is
   *   left out of the state, but a run's message that carries it stays in
   *   {@link Session.a2uiMessages}.
   * - The answers to concurrent actions are applied on top without being recorded: a later
   *   recorded write to the same path replaces them, and {@link Session.serialize} leaves them out.
   */
  readonly state: A2uiState;
  /**
   * Why the last component action failed, and which action it was, or `undefined`.
   *
   * @remarks
   * - An action that opens no turn never changes a turn's status, so only this reports its
   *   failure, and a consumer can show it next to the block that dispatched it.
   * - A turn-opening action's failure fails the turn it opened instead, and sets this only when the
   *   endpoint kept rejecting it because another request of the session was still running there.
   *   A concurrent action's failure never sets it.
   * - It is set when the endpoint rejects the action, the action streams `RUN_ERROR`, its stream
   *   fails before a terminal event, or its request can't be built. The session retries a request
   *   the endpoint rejects because another request of the session is still running there, for a
   *   bounded time, before it reports the rejection.
   * - Surface updates streamed before the failure stay in state; the session does not roll them
   *   back.
   * - It is cleared when the next prompt or non-concurrent action is sent. A concurrent action
   *   does not clear it: {@link Session.concurrentFailures} lists its failure.
   * - Its changes notify {@link Session.subscribe} listeners.
   */
  readonly actionError: ActionError | undefined;
  /**
   * The request the session is sending, or `undefined` when it is idle.
   *
   * @remarks
   * - The session sends one request at a time: `initialize`, a prompt or a component action. A
   *   dispatch made while one is in flight is withheld, not queued.
   * - An action the endpoint announces as concurrent is sent beside it and never sets it:
   *   {@link Session.concurrentRequests} lists it. A {@link PageAction} never sets it either.
   * - Read it synchronously, or through {@link Session.subscribe}.
   */
  readonly request: SessionRequest | undefined;
  /**
   * The actions the endpoint announces as concurrent whose latest dispatch from their node awaits
   * its answer.
   *
   * @remarks
   * - One entry per surface, node and action name, in the order they were sent. Empty when none
   *   is in flight.
   * - An entry leaves the list once that dispatch's answer is applied or it fails, before its
   *   Promise resolves, or once a later dispatch from the same node is answered from the cache,
   *   fails before it is sent, or, no longer announced as concurrent, is sent as the session's
   *   request.
   * - Read it synchronously, or through {@link Session.subscribe}.
   */
  readonly concurrentRequests: readonly ConcurrentRequest[];
  /**
   * The actions the endpoint announces as concurrent whose latest dispatch from their node failed.
   *
   * @remarks
   * - One entry per surface, node and action name, in the order they failed. Empty when none
   *   failed.
   * - A failure is a refused request, a `RUN_ERROR`, a stream that ends without a terminal event,
   *   or a request that can't be built. A dispatch a later one from its node superseded reports
   *   nothing.
   * - An entry stays until the node's next dispatch of the action is sent or answered from the
   *   cache, whatever else the session sends meanwhile. It leaves {@link Session.actionError} as
   *   it is.
   * - Once the endpoint no longer announces the action as concurrent, its next dispatch sent as
   *   the session's request clears the entry too, and supersedes a concurrent dispatch of the node
   *   action still in flight.
   * - Read it synchronously, or through {@link Session.subscribe}.
   */
  readonly concurrentFailures: readonly ConcurrentFailure[];
  /**
   * Registers a listener called whenever the session changes, including `state` and
   * `a2uiMessages` changes from concurrent actions, and `concurrentRequests` and
   * `concurrentFailures`. Does not rely on `this`, so it can be passed by reference.
   *
   * @param listener - The function to call after each change. Read the new state with
   * {@link Session.getSnapshot}.
   * @returns A function that removes the listener.
   *
   * @example
   * ```ts
   * const unsubscribe = session.subscribe(() => render(session.getSnapshot()));
   * ```
   */
  subscribe(listener: () => void): () => void;
  /**
   * Returns the session's turns, initialization, surfaces, renderer stream, state, request in
   * flight, action error, concurrent requests and concurrent failures as one immutable
   * {@link SessionSnapshot}.
   *
   * @remarks
   * The same object is returned until one of its fields changes, so a framework's state hook that
   * subscribes through {@link Session.subscribe} and compares snapshots by reference can read it.
   * Does not rely on `this`, so it can be passed by reference.
   *
   * @returns The current snapshot.
   *
   * @example
   * In React:
   *
   * ```ts
   * const snapshot = useSyncExternalStore(session.subscribe, session.getSnapshot);
   * ```
   */
  getSnapshot(): SessionSnapshot;
  /**
   * Sends a prompt, a component action or a page action, and is the renderer's action handler.
   *
   * @remarks
   * - The returned Promise always resolves once the dispatch's own request ends, and never
   *   rejects, so the consumer needs no `.catch`.
   * - The session sends one request at a time: a dispatch made while another request is in flight
   *   is withheld, a prompt included, and nothing is sent.
   * - A {@link SubmitPromptAction} opens a new streaming turn for its prompt, and resolves once
   *   that turn's stream ends.
   * - For an {@link A2uiRendererAction}, the session finds the dispatching component among its
   *   live surfaces, whichever run created them, validates the payload against that component's
   *   contract and, when it is valid, sends the action.
   * - An action the endpoint announces as opening a turn, such as a follow-up chip, opens a new
   *   streaming turn whose `input.action` records it, as a prompt does, and resolves once that
   *   turn's stream ends. It needs no active turn, so it can open the first turn of a session.
   * - Any other action only updates the surfaces. Its surface snapshots are recorded with the
   *   active turn, or with {@link Session.initialization} before the first turn, and its failure
   *   sets {@link Session.actionError}.
   * - An action the endpoint announces as concurrent is sent at once, whatever request is in
   *   flight, and never sets {@link Session.request}; see {@link Session.isConcurrent}. Only the
   *   latest dispatch of an action from a node is applied. When the endpoint allows the action's
   *   answer to be reused and the session holds a matching answer younger than the allowed
   *   lifetime, the dispatch is answered from that cache, without a request. Its answer isn't
   *   recorded, and its failure sets no {@link Session.actionError}.
   * - Once a concurrent dispatch's Promise resolves, read what became of its node's action from
   *   the session, for the node's latest dispatch rather than this one:
   *   {@link Session.concurrentFailures} lists it when that dispatch failed,
   *   {@link Session.concurrentRequests} when it still awaits its answer, and neither when its
   *   answer was applied. So a dispatch a later one superseded reads that one's outcome, a failure
   *   included.
   * - An action the endpoint announces as log-only, such as a product click, is a concurrent action
   *   with rules of its own: every dispatch is sent, with `keepalive` so that it outlives the page,
   *   and none is aborted. Its Promise resolves once its answer ends, but nothing from that answer
   *   is applied, neither {@link Session.concurrentRequests} nor {@link Session.concurrentFailures}
   *   lists it, and its failure is only a warning in development.
   * - A {@link PageAction}, dispatched from the app's own pages, such as a product view or a
   *   purchase, is validated against the `SessionShell` contract and sent as a log-only action,
   *   with no surface. It needs no announcement, no surface and no token: it is sent before
   *   `initialize` answers, after it failed, or with `initialize: false`, carrying the session's
   *   keys once the session has them. It never opens or joins a turn.
   * - A message that can't be sent is dropped with a warning in development, and nothing is sent:
   *   for example a component action with no `sourceComponentId`, from a node that matches no
   *   component, from a {@link DiscoveredSurface.readOnly | read-only} surface (except an action
   *   announced as log-only) or with an invalid payload, a concurrent action before the session
   *   has a token, or a page action named `initialize`, which only the session sends.
   *
   * @param message - A {@link SubmitPromptAction}, the {@link A2uiRendererAction} the renderer
   * passes to its action handler, or a {@link PageAction}.
   * @returns A Promise that resolves once the dispatch's request ends, or at once when nothing is
   * sent.
   *
   * @example
   * Any A2-UI 1.0 renderer's action handler can call it. With `@a2ui/web_core`'s
   * `MessageProcessor`, for example, which `@a2ui/react` renders from, it is the handler as is:
   *
   * ```ts
   * const processor = new MessageProcessor(catalogs, session.dispatchAction, {version: '1.0'});
   * ```
   */
  dispatchAction: (
    message: A2uiRendererAction | SubmitPromptAction | PageAction<TContracts>
  ) => Promise<void>;
  /**
   * Whether a dispatch of an action would now be sent at once, whatever request is in flight,
   * without setting {@link Session.request}.
   *
   * @remarks
   * - It returns `true` when the endpoint's latest well-formed announcement for the surface lists
   *   the action as concurrent, and the session has a token.
   * - When it returns `false`, a dispatch of the action is withheld while a request is in flight,
   *   so wait for {@link Session.request} to become `undefined` before sending it. An action
   *   announced as concurrent is dropped, with a warning in development, while the session has no
   *   token.
   * - Read it again through {@link Session.subscribe}, as a later announcement may change it.
   * - Does not rely on `this`, so it can be passed by reference.
   *
   * @param action - The action to check: the `surfaceId` it would be dispatched from, and its
   * `name`.
   * @returns Whether the action would be sent at once.
   */
  isConcurrent(action: {surfaceId: string; name: string}): boolean;
  /**
   * Stops the request in flight, `initialize` included, but no concurrent action.
   *
   * @remarks
   * - A streaming turn or initialization it stops ends in `'error'` with `reason: 'cancelled'`.
   *   A stopped action that opens no turn leaves its run as it is and sets no
   *   {@link Session.actionError}; surface updates it streamed before stay.
   * - {@link Session.request} stays set until the stopped request has unwound, a few microtasks
   *   later, so a dispatch made right after `cancel()` is withheld: wait for `request` to become
   *   `undefined`, through {@link Session.subscribe}, before sending the next one.
   */
  cancel(): void;
  /**
   * Re-submits the input of the last turn when it errored: its prompt, or the action that opened
   * it, sent again from the surface it was dispatched from.
   *
   * @remarks
   * Withheld like any dispatch while a request is in flight. An earlier turn isn't retried: its
   * answer would land before later turns.
   *
   * @param turnId - The {@link Turn.id} of the turn to retry. Nothing is sent unless it is the
   * last turn and its `status` is `'error'`.
   */
  retry(turnId: string): void;
  /**
   * Sends `initialize` again when {@link Session.initialization} is `'error'`, and sets its
   * `status` back to `'streaming'` while it runs.
   *
   * @remarks
   * - It carries the session's keys when it has them, so the endpoint resumes that session.
   * - Does nothing when the initialization is `undefined`, streaming or complete, or while a
   *   request is in flight.
   *
   * @throws An `Error`, and sends nothing, when the contracts don't declare `SessionShell`.
   */
  retryInitialization(): void;
  /**
   * Serializes the session for persistence: its turns, initialization, keys and recorded state.
   *
   * @remarks
   * - The answers to concurrent actions, the request in flight, {@link Session.actionError} and
   *   the concurrent lists are left out.
   * - A turn or initialization still streaming is restored as failed.
   *
   * @returns A versioned snapshot to save and pass back later as
   * {@link SessionConfig.sessionToRestore}.
   */
  serialize(): SerializedSession;
}

/** A page action as the runtime reads it, whatever the contracts' types say. */
interface PageActionMessage {
  event: {name?: unknown; context?: unknown} | null;
}

/** What {@link Session.dispatchAction} receives at runtime. */
type DispatchedMessage = A2uiRendererAction | SubmitPromptAction | PageActionMessage;

function isPageAction(message: DispatchedMessage): message is PageActionMessage {
  return 'event' in message && !('surfaceId' in message);
}

function isSubmitPromptAction(
  message: A2uiRendererAction | SubmitPromptAction
): message is SubmitPromptAction {
  return !('surfaceId' in message) && message.name === 'submitPrompt';
}

/** The action a request sends, which its failures are reported against. */
type ActionSource = Omit<ActionError, 'message'>;

/** A dispatched action, with the discriminant of the node it came from. */
interface RecoveredAction extends ActionOrigin {
  discriminant: string;
  context: unknown;
}

/** The fields that settle a run. */
type RunSettlement = Pick<Turn, 'status' | 'error' | 'reason' | 'errorCode' | 'httpStatus'>;

/** What the endpoint answered when it rejected a request before streaming. */
type Rejection = Pick<Turn, 'httpStatus' | 'errorCode'>;

interface RequestFailure {
  error: string;
  rejection: Rejection;
  /** The endpoint kept rejecting it as concurrent, past the retry budget. */
  conflict: boolean;
}

function isAbortError(error: unknown): boolean {
  return error instanceof Error && error.name === 'AbortError';
}

/**
 * True when a stream has been superseded by a newer one: a different stream is
 * now active. A plain cancel resets the active controller to `null` (no
 * successor), which is NOT superseded — that stream still reports its outcome.
 */
function isSuperseded(active: AbortController | null, streamController: AbortController): boolean {
  return active !== null && active !== streamController;
}

function requestTarget(request: SessionRequest): RunTarget {
  return request.kind === 'initialize' || request.turnId === undefined
    ? INITIALIZATION
    : {kind: 'turn', turnId: request.turnId};
}

function turnTarget(turnId: string): RunTarget {
  return {kind: 'turn', turnId};
}

function getErrorMessage(error: unknown): string {
  if (error instanceof Error && error.message.trim()) {
    return error.message;
  }
  if (typeof error === 'string' && error.trim()) {
    return error;
  }
  return 'An unexpected error occurred while reading the conversation stream.';
}

/**
 * Extracts the session continuity keys carried by turn-lifecycle events. These
 * are session-level (not turn-level) and so are captured by the runtime rather
 * than the fold.
 */
function readSessionKeys(
  event: NormalizedStreamEvent
): {sessionId?: string; sessionToken?: string} | undefined {
  if (
    event.type !== 'RUN_STARTED' &&
    event.type !== 'RUN_FINISHED' &&
    event.type !== 'turn_started' &&
    event.type !== 'turn_complete'
  ) {
    const raw = event as unknown as Record<string, unknown>;
    if (raw.type !== 'error') {
      return undefined;
    }
  }
  const raw = event as unknown as {
    conversationSessionId?: string;
    conversationToken?: string;
  };
  if (raw.conversationSessionId || raw.conversationToken) {
    return {sessionId: raw.conversationSessionId, sessionToken: raw.conversationToken};
  }
  return undefined;
}

/** The session configuration minus the fields that scope every request. */
export type SessionRuntimeConfig<TContracts extends ContractsSchema = ContractsSchema> = Omit<
  SessionConfig<TContracts>,
  'agentConfigurationId' | 'trackingId'
>;

const LOCALE_KEYS = ['language', 'country', 'currency'] as const;

/**
 * Creates a session for one conversation with the Coveo converse endpoint.
 *
 * @remarks
 * - The session sends an `initialize` action a microtask after this returns, so a listener
 *   subscribed in the same task sees it start. It sends none when `config.initialize` is `false`,
 *   when `config.sessionToRestore` has no token, or when a prompt or non-concurrent action starts
 *   a request in the same task. A concurrent action, a page action or a withheld dispatch does
 *   not suppress it.
 * - Two sessions created from the same configuration share no state.
 *
 * @param config - The organization, credentials, contracts and context providers of the session,
 * and optionally a session to continue or restore.
 * @returns The new session.
 * @throws An `Error` when the configuration is invalid:
 *
 * - `agentConfigurationId`, `trackingId` or `catalogId` is missing or blank.
 * - `navigatorContextProvider` isn't a function.
 * - `environment` isn't `prod`, `dev`, `stg` or `hipaa`.
 * - `sessionId` isn't a UUID, `sessionToken` is blank or set without `sessionId`, or `sessionId`
 *   and `sessionToRestore` are both set.
 * - `sessionToRestore` has a `version` this client doesn't support, or a `catalogId` other than
 *   the session's.
 * - `initialize` isn't `false`, and the contracts don't declare `SessionShell`.
 *
 * @example
 * ```ts
 * const session = createSession({
 *   contracts: ComponentContractsSchema,
 *   catalogId: CONVERSE_CATALOG_ID,
 *   organizationId: 'my-org',
 *   accessToken: 'xx-token',
 *   agentConfigurationId: '00000000-0000-0000-0000-000000000000',
 *   trackingId: 'my-tracking-id',
 *   navigatorContextProvider: getNavigatorContext,
 * });
 * ```
 *
 * @example
 * Continue a session stored earlier from {@link Session.sessionId} and {@link Session.sessionToken}:
 *
 * ```ts
 * const session = createSession({
 *   ...config,
 *   sessionId: stored.sessionId,
 *   sessionToken: stored.sessionToken,
 * });
 * ```
 *
 * @group Session
 */
export function createSession<TContracts extends ContractsSchema>(
  config: SessionConfig<TContracts>
): Session<TContracts> {
  requireNonBlank(config, ['agentConfigurationId', 'trackingId'], 'createSession');
  const {agentConfigurationId, trackingId} = config;
  return createSessionRuntime(config, {agentConfigurationId, trackingId});
}

function requireNonBlank<T extends object>(
  record: T,
  keys: readonly (keyof T & string)[],
  owner: string
): void {
  for (const key of keys) {
    const value: unknown = record[key];
    if (typeof value !== 'string' || !value.trim()) {
      throw new Error(`${owner} requires a non-blank ${key}.`);
    }
  }
}

function readLocale(navigatorContext: NavigatorContext): RequestLocale {
  requireNonBlank(navigatorContext, LOCALE_KEYS, 'The navigator context');
  return {
    language: navigatorContext.language.trim(),
    country: navigatorContext.country.trim(),
    currency: navigatorContext.currency.trim(),
  };
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * The consent the request carries: `false` without a client id, since the endpoint rejects a
 * request that captures without one, and otherwise the app's, `true` when it provides none.
 */
function readCapture(navigatorContext: NavigatorContext): boolean {
  const hasClientId =
    typeof navigatorContext.clientId === 'string' && navigatorContext.clientId.trim() !== '';
  return hasClientId && navigatorContext.capture !== false;
}

/**
 * `request` without the shopper's identifiers once `navigatorContext` no longer captures. Consent
 * only narrows: a request built without it stays as it is.
 */
function withConsentOf(
  request: ConverseRequestModel,
  navigatorContext: NavigatorContext
): ConverseRequestModel {
  if (!request.context.capture || readCapture(navigatorContext)) {
    return request;
  }
  const withdrawn: ConverseRequestModel = {
    ...request,
    context: {
      ...request.context,
      capture: false,
      view: {...request.context.view, referrer: null},
      user: {...request.context.user, userAgent: null},
    },
  };
  delete withdrawn.clientId;
  return withdrawn;
}

function validateSessionConfig({
  sessionId,
  sessionToken,
  sessionToRestore,
  environment,
}: SessionRuntimeConfig) {
  if (environment !== undefined && !['prod', 'dev', 'stg', 'hipaa'].includes(environment)) {
    throw new Error('A session requires a prod, dev, stg or hipaa environment.');
  }
  if (sessionId !== undefined && !UUID.test(sessionId)) {
    throw new Error('A session requires its sessionId to be a UUID.');
  }
  if (sessionToken !== undefined && !sessionToken.trim()) {
    throw new Error('A session requires a non-blank sessionToken.');
  }
  if (sessionToken !== undefined && sessionId === undefined) {
    throw new Error('A session requires a sessionId with its sessionToken.');
  }
  if (sessionId !== undefined && sessionToRestore !== undefined) {
    throw new Error('A session accepts a sessionId or a sessionToRestore, not both.');
  }
}

const SESSION_SHELL = 'SessionShell';
const INITIALIZE = 'initialize';

/**
 * Contracts that declare `SessionShell` open their session with `initialize`. The check reads the
 * component only, never `initialize`'s payload: converse-schema declares `initialize` on
 * `SessionShell` before its ADR-033 and on no component from it, and both behave the same.
 */
function requireSessionShellContract(contracts: ContractsSchema, hint = ''): void {
  if (!contracts.options.some((member) => member.shape.component.value === SESSION_SHELL)) {
    throw new Error(
      `Sending ${INITIALIZE} requires contracts that declare ${SESSION_SHELL}.${hint}`
    );
  }
}

/** What the private entry point turns on in the runtime it shares with `createSession`. */
export interface SessionRuntimeOptions {
  /** Keeps the gateway's `turnId` on each turn, as `serverTurnId`. */
  keepServerTurnIds?: boolean;
}

/**
 * The session runtime both entry points share. `requestScope` holds the fields sent with
 * every request besides the ones the session builds itself.
 */
export function createSessionRuntime<TContracts extends ContractsSchema>(
  config: SessionRuntimeConfig<TContracts>,
  requestScope: Readonly<RequestScopeFields>,
  {keepServerTurnIds = false}: SessionRuntimeOptions = {}
): Session<TContracts> {
  if (typeof config.navigatorContextProvider !== 'function') {
    throw new Error('A session requires a navigatorContextProvider.');
  }
  validateSessionConfig(config);
  requireNonBlank(config, ['catalogId'], 'A session');
  const catalogId = config.catalogId.trim();
  if (config.initialize !== false) {
    requireSessionShellContract(
      config.contracts,
      ' Pass initialize: false for a session that never sends it by itself.'
    );
  }
  // An id without a token may not be the endpoint's: the session drops it if a request that may
  // have reserved it ends before the endpoint sends a token.
  const seed = config.sessionToRestore ?? config;
  let unconfirmedSessionId = seed.sessionToken === undefined ? seed.sessionId : undefined;
  const initialState: SessionStoreState<Turn> = config.sessionToRestore
    ? restoreSession(config.sessionToRestore, {catalogId, keepServerTurnIds})
    : {
        turns: [],
        activeTurnId: undefined,
        sessionId: config.sessionId,
        sessionToken: config.sessionToken,
        state: {},
        rendererStream: EMPTY_RENDERER_STREAM,
      };

  const store: SessionStore<Turn> = createSessionStore<Turn>(initialState);
  // The restored shell and the last restored turn that created a surface stay live: the gateway
  // keeps their state.
  const restoredActivities: ReadonlySet<Activity> = config.sessionToRestore
    ? readOnlyRestoredActivities(initialState.turns)
    : new Set();
  const lastRestoredTurnId = config.sessionToRestore ? initialState.turns.at(-1)?.id : undefined;

  // While a resume streams, the restored shell stays until the resume's first activity replaces it.
  let holdsRestoredShell = false;
  // Once replaced, a restored shell takes no action, even from a turn that still names it.
  const replacedShellIds = new Set<string>(
    config.sessionToRestore ? shellsReplacedBefore(initialState) : []
  );

  let surfaceView: SessionSurfaceView | undefined;
  let surfaceViewSource:
    | {turns: readonly Turn[]; initialization?: SessionInitialization; request?: SessionRequest}
    | undefined;
  // The placeholders the request's run had abandoned when the request started.
  let requestAbandoned: {request: SessionRequest; ids: ReadonlySet<string>} | undefined;
  function readSurfaceView(): SessionSurfaceView {
    const {turns, initialization, request} = store.getState();
    if (
      surfaceView === undefined ||
      surfaceViewSource?.turns !== turns ||
      surfaceViewSource.initialization !== initialization ||
      surfaceViewSource.request !== request
    ) {
      const abandoned =
        request && requestAbandoned?.request === request ? requestAbandoned.ids : undefined;
      surfaceView = deriveSessionSurfaces(
        {turns, initialization},
        request && requestTarget(request),
        abandoned,
        restoredActivities
      );
      surfaceViewSource = {turns, initialization, request};
    }
    return surfaceView;
  }

  // The state of the live surfaces only, with the unrecorded writes on top, recomputed when the
  // state, those writes or the surfaces change.
  let liveState: A2uiState = {};
  let liveStateSource: {
    state?: A2uiState;
    unrecordedState?: UnrecordedState;
    view?: SessionSurfaceView;
  } = {};
  function readLiveState(): A2uiState {
    const {state = {}, unrecordedState = EMPTY_UNRECORDED_STATE} = store.getState();
    const view = readSurfaceView();
    if (
      liveStateSource.state !== state ||
      liveStateSource.unrecordedState !== unrecordedState ||
      liveStateSource.view !== view
    ) {
      const live = new Set(view.surfaces.map((surface) => surface.surfaceId));
      liveState = Object.fromEntries(
        Object.entries(overlayUnrecordedState(state, unrecordedState)).filter(([surfaceId]) =>
          live.has(surfaceId)
        )
      );
      liveStateSource = {state, unrecordedState, view};
    }
    return liveState;
  }

  const client = createUnifiedEndpointClient();
  const withAccessToken = holdAccessToken(config);

  // The currently in-flight stream's abort controller, or null when idle. Held
  // per session instance — never module-level — so two sessions never contend.
  let activeAbortController: AbortController | null = null;
  // Whether the request in flight reached the endpoint in a way that may have reserved its id.
  let requestMayHaveReservedSessionId = false;

  // One request at a time: the endpoint handles a single request per session, and each response
  // is a whole-node snapshot, so overlapping streams would let the last to ARRIVE win over a newer
  // action sent later. A dispatch made while a request is in flight is withheld.
  async function sendRequest(
    request: SessionRequest,
    send: (abortController: AbortController) => Promise<void>,
    abandoned?: ReadonlySet<string>
  ): Promise<void> {
    if (store.getState().request) {
      devWarn('dispatchAction: withheld: another request is in flight.');
      return withhold();
    }
    // Armed before it is published, so a listener's `cancel()` stops the request it was told about.
    const abortController = new AbortController();
    activeAbortController = abortController;
    requestAbandoned = abandoned && {request, ids: abandoned};
    requestMayHaveReservedSessionId = false;
    store.setState((current) => ({...current, request}));
    if (!abortController.signal.aborted) {
      try {
        await send(abortController);
      } catch (error) {
        devWarn(`dispatchAction: request failed: ${getErrorMessage(error)}`);
      }
    }
    if (activeAbortController === abortController) {
      activeAbortController = null;
    }
    store.setState((current) => ({
      ...current,
      request: undefined,
      ...(holdsUnconfirmedSessionId(current) && {sessionId: undefined}),
    }));
  }

  // The endpoint refuses an id it holds a token for when the request has none, so drop ours and let it assign one.
  function holdsUnconfirmedSessionId(state: SessionStoreState<Turn>): boolean {
    return (
      requestMayHaveReservedSessionId &&
      unconfirmedSessionId !== undefined &&
      state.sessionToken === undefined &&
      state.sessionId === unconfirmedSessionId
    );
  }

  // The endpoint stores a token for a new id only once it admits the request, and revokes it when
  // it answers with an error, so only a 403 (id taken) or an unknown outcome may leave one behind:
  // no response, or a 502 or 504 from a proxy that may have cut off the endpoint's answer.
  function mayHaveReservedSessionId(attempt: {
    success: boolean;
    status?: number;
    unsent?: true;
  }): boolean {
    if (attempt.success) {
      return true;
    }
    if (attempt.status === undefined) {
      return !attempt.unsent;
    }
    return attempt.status === 403 || attempt.status === 502 || attempt.status === 504;
  }

  /** A dispatch refused before it was sent settles at once. */
  function withhold(): Promise<void> {
    return Promise.resolve();
  }

  function setActionError(actionError: ActionError | undefined): void {
    if (store.getState().actionError !== actionError) {
      store.setState((current) => ({...current, actionError}));
    }
  }

  /** Drops the `dropped` surfaces' state, and deletes them from the renderer stream. */
  function withoutSurfaces(
    current: SessionStoreState<Turn>,
    dropped: (surfaceId: string) => boolean
  ): SessionStoreState<Turn> {
    const stream: RendererStream = current.rendererStream ?? EMPTY_RENDERER_STREAM;
    const deletions = [...stream.liveSurfaceIds]
      .filter(dropped)
      .map((surfaceId) => ({version: RENDERER_PROTOCOL_VERSION, deleteSurface: {surfaceId}}));
    return {
      ...current,
      state: Object.fromEntries(
        Object.entries(current.state ?? {}).filter(([surfaceId]) => !dropped(surfaceId))
      ),
      rendererStream: appendToRendererStream(stream, deletions),
    };
  }

  /** Replaces the restored shell, held while the resume streams, with what the resume sends. */
  function withoutRestoredShell(current: SessionStoreState<Turn>): SessionStoreState<Turn> {
    if (!holdsRestoredShell || !current.initialization) {
      return current;
    }
    holdsRestoredShell = false;
    const restoredShell = deriveNodeIdentityRegistry(current.initialization.activities);
    for (const surfaceId of restoredShell.keys()) {
      replacedShellIds.add(surfaceId);
    }
    return {
      ...withoutSurfaces(current, (surfaceId) => restoredShell.has(surfaceId)),
      initialization: {...current.initialization, activities: []},
    };
  }

  /**
   * The state once the `initialize` that resumes a session is answered by another session: the
   * turns, the restored shell, and their surfaces' state and renderer surfaces belong to the old one.
   */
  function withoutTranscript(stored: SessionStoreState<Turn>): SessionStoreState<Turn> {
    const current = withoutRestoredShell(stored);
    const kept = deriveNodeIdentityRegistry(current.initialization?.activities ?? []);
    replacedShellIds.clear();
    return {
      ...withoutSurfaces(current, (surfaceId) => !kept.has(surfaceId)),
      turns: [],
      activeTurnId: undefined,
      unrecordedState: undefined,
      actionError: undefined,
    };
  }

  function replaceTurn(turnId: string, update: (turn: Turn) => Turn): void {
    store.setState((current) => {
      const index = current.turns.findIndex((turn) => turn.id === turnId);
      if (index === -1) {
        return current;
      }
      const nextTurns = current.turns.slice();
      nextTurns[index] = update(nextTurns[index]);
      return {...current, turns: nextTurns};
    });
  }

  /**
   * A surface snapshot with only the messages of the renderer's protocol version (ADR-023), so a
   * message of another version is not folded into the run either: the run's activities, the
   * surfaces and nodes derived from them, the state and the renderer stream then agree. Any other
   * event, or a snapshot whose messages all match, is returned as is.
   */
  function withRendererProtocolMessages(
    event: NormalizedStreamEvent
  ): NormalizedStreamEvent | undefined {
    const snapshot = event as unknown as {activityType?: string; content?: unknown};
    if (event.type !== 'ACTIVITY_SNAPSHOT' || snapshot.activityType !== SURFACE_ACTIVITY_KIND) {
      return event;
    }
    const content = snapshot.content as Record<string, unknown> | undefined;
    const messages = content?.['messages'];
    if (!Array.isArray(messages)) {
      return event;
    }
    const kept = inRendererProtocol(messages);
    if (kept === messages) {
      return event;
    }
    // With every message rejected and no metadata, such as announced actions, to record, the
    // snapshot changes nothing; folding it would only erase an earlier snapshot with its id.
    const metadata = (event as {metadata?: unknown}).metadata;
    if (kept.length === 0 && (!metadata || Object.keys(metadata).length === 0)) {
      return undefined;
    }
    return {...event, content: {...content, messages: kept}} as NormalizedStreamEvent;
  }

  /** Folds `event` into the run `target` records, or returns `current` when that run is gone. */
  function foldIntoRun(
    current: SessionStoreState<Turn>,
    target: RunTarget,
    event: NormalizedStreamEvent
  ): SessionStoreState<Turn> {
    if (target.kind === 'initialization') {
      return current.initialization
        ? {...current, initialization: foldInitialization(current.initialization, event)}
        : current;
    }
    const index = current.turns.findIndex((turn) => turn.id === target.turnId);
    if (index === -1) {
      return current;
    }
    const turns = current.turns.slice();
    turns[index] = foldActivity(turns[index], event, {keepServerTurnId: keepServerTurnIds});
    return {...current, turns};
  }

  /**
   * Folds `event` into its run and, for a surface snapshot, applies its validated ops to the
   * session's state and appends its messages to the renderer stream, in one change.
   */
  function foldEvent(target: RunTarget, received: NormalizedStreamEvent): void {
    const event = withRendererProtocolMessages(received);
    if (!event) {
      return;
    }
    store.setState((stored) => {
      const current =
        target.kind === 'initialization' && event.type === 'ACTIVITY_SNAPSHOT'
          ? withoutRestoredShell(stored)
          : stored;
      const next = foldIntoRun(current, target, event);
      if (next === current) {
        return stored;
      }
      const snapshot = event as unknown as {activityType?: string; content?: unknown};
      const content = snapshot.content as Record<string, unknown> | undefined;
      const messages = content?.['messages'];
      if (
        event.type === 'ACTIVITY_SNAPSHOT' &&
        snapshot.activityType === SURFACE_ACTIVITY_KIND &&
        Array.isArray(messages)
      ) {
        // The state validates each message against the components before it, as the renderer
        // applies them, so it starts from the activities before this snapshot. The unrecorded
        // layer is released by the same writes, so it starts from the same activities.
        const activities = sessionActivities(current);
        next.state = applyInboundOps(
          current.state ?? {},
          activities,
          content as Record<string, unknown>,
          config.contracts
        );
        if (current.unrecordedState) {
          next.unrecordedState = releaseUnrecordedState(
            current.unrecordedState,
            activities,
            content as Record<string, unknown>,
            config.contracts
          );
        }
        next.rendererStream = appendToRendererStream(
          current.rendererStream ?? EMPTY_RENDERER_STREAM,
          messages
        );
      }
      return next;
    });
  }

  function settleRun(target: RunTarget, settle: (run: RunSettlement) => RunSettlement): void {
    if (target.kind === 'turn') {
      replaceTurn(target.turnId, (turn) => ({...turn, ...settle(turn)}));
      return;
    }
    store.setState((current) =>
      current.initialization
        ? {
            ...current,
            initialization: {...current.initialization, ...settle(current.initialization)},
          }
        : current
    );
  }

  function failRun(target: RunTarget, error: string, rejection?: Rejection): void {
    settleRun(target, () => ({status: 'error', error, reason: 'failed', ...rejection}));
  }

  // An action streams into a run that is already complete; cancelling it must leave that run be.
  function cancelRun(target: RunTarget): void {
    settleRun(target, (run) =>
      run.status === 'streaming' ? {status: 'error', error: 'Cancelled', reason: 'cancelled'} : run
    );
  }

  /**
   * Builds the request fields shared by prompt turns and the private dispatch path,
   * invoking BOTH context providers fresh at request-build time. Because the providers
   * are functions, context is never stored on the session and is never
   * serialized; a restored session therefore reads today's context from the
   * providers rather than any persisted value.
   *
   * Commerce-context encoding — the two encodings are
   * distinguishable on the wire:
   *   - ABSENT (no `commerceContextProvider`): `cart: []` with NO
   *     `pinnedProducts`, NO `source`, NO `custom`.
   *   - PRESENT (`commerceContextProvider` supplied): the provider's `cart`
   *     (meaningful even when empty) plus `pinnedProducts`, `source`, and
   *     `custom` carried from what the provider returns.
   */
  function buildBaseRequest(
    navigatorContext = config.navigatorContextProvider()
  ): Omit<ClientOwnedRequestFields, 'message' | 'action'> {
    const locale = readLocale(navigatorContext);
    const commerceContext = config.commerceContextProvider?.();
    const {sessionId, sessionToken} = store.getState();

    const capture = readCapture(navigatorContext);
    // Without consent, the app's navigator context may still hold the shopper's identifiers.
    const view = {
      url: navigatorContext.location ?? null,
      referrer: capture ? (navigatorContext.referrer ?? null) : null,
    };
    const user: Record<string, unknown> = {
      userAgent: capture ? (navigatorContext.userAgent ?? null) : null,
    };

    const base: Omit<ClientOwnedRequestFields, 'message' | 'action'> = {
      ...locale,
      ...(capture && {clientId: navigatorContext.clientId}),
      conversationSessionId: sessionId,
      conversationToken: sessionToken,
      a2uiRendererCapabilities: {'1.0': {supportedCatalogIds: [catalogId]}},
      context:
        commerceContext === undefined
          ? // "absent" encoding: cart only, no source/custom.
            {view, user, capture, cart: []}
          : // "present" encoding: carry the provider's fields verbatim.
            {
              view,
              user,
              capture,
              cart: commerceContext.cart,
              source: commerceContext.source ?? [],
              custom: commerceContext.custom ?? {},
            },
    };

    if (commerceContext !== undefined) {
      base.pinnedProducts = commerceContext.pinnedProducts ?? [];
    }

    return base;
  }

  // The scope fields come first, in the order the public request has always sent them.
  function buildConversationRequest(prompt: string): ConverseRequestModel {
    return {...requestScope, ...buildBaseRequest(), message: prompt, action: null};
  }

  function buildActionRequest(
    action: A2uiAction | InitializeAction | PageActionEnvelope,
    navigatorContext?: NavigatorContext
  ): ConverseRequestModel {
    return {...requestScope, ...buildBaseRequest(navigatorContext), message: null, action};
  }

  /** A request built earlier, with the shopper's consent as it is now. */
  function withCurrentConsent(request: ConverseRequestModel): ConverseRequestModel {
    return withConsentOf(request, config.navigatorContextProvider());
  }

  const concurrentActions = createConcurrentActions({
    store,
    client,
    withAccessToken,
    config,
    readNavigatorContext: () => {
      const navigatorContext = config.navigatorContextProvider();
      return {navigatorContext, locale: readLocale(navigatorContext)};
    },
    buildActionRequest,
    withCurrentConsent,
  });

  /**
   * An `action`'s stream folds only its surface snapshots into `target`, and its failure sets
   * `actionError` (ADR-018, as amended).
   */
  async function consumeStream(
    target: RunTarget,
    stream: ReadableStream<Uint8Array>,
    abortController: AbortController,
    action: ActionSource | undefined
  ): Promise<void> {
    let terminalEventReceived = false;
    const fail = (message: string, errorCode?: string) =>
      action
        ? setActionError({message, ...(errorCode ? {errorCode} : {}), ...action})
        : failRun(target, message);

    await readEventStream({
      stream,
      signal: abortController.signal,
      onEvent: (rawEvent: RawSSEEvent) => {
        // A read that resolved before the abort can still deliver the rest of its chunk.
        if (abortController.signal.aborted) {
          return;
        }
        const event = parseSSEEvent(rawEvent);

        const keys = readSessionKeys(event);
        if (keys) {
          // A new id is a new session: the old token is not its token, and the id is unconfirmed
          // until its own token arrives.
          const sessionId = keys.sessionId ?? store.getState().sessionId;
          if (sessionId !== store.getState().sessionId && keys.sessionToken === undefined) {
            unconfirmedSessionId = sessionId;
          }
          store.setState((current) => {
            if (sessionId === current.sessionId) {
              return {...current, sessionToken: keys.sessionToken ?? current.sessionToken};
            }
            const resumedAnotherSession =
              target.kind === 'initialization' && !action && current.sessionToken !== undefined;
            return {
              ...(resumedAnotherSession ? withoutTranscript(current) : current),
              sessionId,
              sessionToken: keys.sessionToken,
            };
          });
        }

        // The run an action streams into keeps its own status and response (ADR-018).
        if (action) {
          if (event.type === 'RUN_ERROR') {
            terminalEventReceived = true;
            const {message, code} = event as {message?: string; code?: unknown};
            fail(
              message || 'An error occurred during the action.',
              typeof code === 'string' ? code : undefined
            );
          } else if (event.type === 'RUN_FINISHED' || event.type === 'turn_complete') {
            terminalEventReceived = true;
          } else if (event.type === 'ACTIVITY_SNAPSHOT') {
            foldEvent(target, event);
          }
          return;
        }

        foldEvent(target, event);

        const foldedStatus = targetStatus(store.getState(), target);
        if (foldedStatus === 'complete' || foldedStatus === 'error') {
          terminalEventReceived = true;
        }
      },
      onDone: () => {
        // A cancelled stream keeps its outcome, and a superseded one leaves it to the newer stream.
        if (
          !terminalEventReceived &&
          !abortController.signal.aborted &&
          !isSuperseded(activeAbortController, abortController)
        ) {
          fail('Stream ended without a terminal event.');
        }
      },
      onError: (error) => {
        if (terminalEventReceived || isSuperseded(activeAbortController, abortController)) {
          return;
        }
        if (isAbortError(error)) {
          cancelRun(target);
        } else {
          fail(getErrorMessage(error));
        }
      },
    }).catch(() => {
      // `onError` settled it, so a connection dropped after the terminal event keeps its outcome.
    });
  }

  /**
   * Takes a builder so a throwing context provider fails the run inside the `try`. A request the
   * endpoint rejected before streaming is returned for the caller to report; anything later is
   * folded into `target` here. An `action` reports
   * every later failure in `actionError` instead and leaves the run as it is (ADR-018, as amended).
   */
  async function executeStream(
    target: RunTarget,
    buildRequest: () => ConverseRequestModel,
    abortController: AbortController,
    action?: ActionSource,
    retryOptions?: RetryOptions
  ): Promise<RequestFailure | undefined> {
    try {
      // Rebuilt on every attempt, so context providers and session keys are read fresh, except the
      // resend after a renewal: it is the refused request, with the shopper's current consent. Only
      // a request the endpoint rejected is retried: once a stream starts, nothing is sent again. A
      // renewed token starts the retries over, so they keep their budgets.
      let lastSent: ConverseRequestModel | undefined;
      const result = await withAccessToken(
        (accessToken) => {
          let resent = lastSent && withCurrentConsent(lastSent);
          return callWithRetry(
            async () => {
              const built = resent ?? buildRequest();
              resent = undefined;
              // A copy, read once and sent, so a resend is the refused request. It keeps the
              // built keys, undefined where JSON omits them.
              const wire = JSON.parse(JSON.stringify(built)) as Record<string, unknown>;
              const request = Object.fromEntries(
                Object.keys(built).map((key) => [key, wire[key]])
              ) as ConverseRequestModel;
              lastSent = request;
              const attempt = await client.call(
                request,
                {
                  organizationId: config.organizationId,
                  environment: config.environment,
                  accessToken,
                  endpoint: config.endpoint,
                },
                {signal: abortController.signal}
              );
              if (mayHaveReservedSessionId(attempt)) {
                requestMayHaveReservedSessionId = true;
              }
              return attempt;
            },
            abortController.signal,
            retryOptions
          );
        },
        {signal: abortController.signal}
      );

      if (!result.success) {
        // The client reports an abort as a failed call rather than throwing it.
        if (abortController.signal.aborted) {
          if (!isSuperseded(activeAbortController, abortController)) {
            cancelRun(target);
          }
          return undefined;
        }
        return {
          error: result.error,
          rejection: rejectionOf(result),
          conflict: result.conflict !== undefined,
        };
      }

      await consumeStream(target, result.data.stream, abortController, action);
    } catch (error) {
      // A stream aborted because a NEWER stream superseded it must not touch the
      // turn: the newer stream owns the outcome. A plain cancel (controller reset
      // to null) still reports the failure.
      if (isSuperseded(activeAbortController, abortController)) {
        return;
      }
      if (isAbortError(error)) {
        cancelRun(target);
        return;
      }
      if (action) {
        setActionError({message: getErrorMessage(error), ...action});
      } else {
        failRun(target, getErrorMessage(error));
      }
    } finally {
      if (activeAbortController === abortController) {
        activeAbortController = null;
      }
    }
    return undefined;
  }

  async function streamPrompt(
    turnId: string,
    prompt: string,
    abortController: AbortController
  ): Promise<void> {
    setActionError(undefined);
    const target = turnTarget(turnId);
    const failure = await executeStream(
      target,
      () => buildConversationRequest(prompt),
      abortController
    );
    if (failure) {
      failRun(target, failure.error, failure.rejection);
    }
  }

  function openTurn(turnId: string, input: TurnInput): void {
    store.setState((current) => ({
      ...current,
      turns: [...current.turns, createTurn(turnId, input)],
      activeTurnId: turnId,
    }));
  }

  /**
   * Stops consuming the in-flight stream. A streaming prompt turn, or a streaming initialization, is
   * marked `error` with `reason: 'cancelled'`, retaining whatever it has already folded; an action in flight leaves the run it
   * is recorded with unchanged. `request` is cleared once the stopped request has unwound, not here.
   * When nothing is in flight, it is a no-op that leaves every run unchanged.
   */
  function cancel(): void {
    if (!activeAbortController) {
      return;
    }

    activeAbortController.abort();
    activeAbortController = null;

    // The abort races the stream reader, so the run is settled here rather than on its error path.
    const {request} = store.getState();
    if (request) {
      cancelRun(requestTarget(request));
    }
  }

  /**
   * Its run is recorded as the initialization, never as a turn. The `automatic` one, which nobody
   * sees fail, also retries a transient rejection (ADR-018, as amended).
   */
  function initialize(automatic: boolean): Promise<void> {
    const retryOptions: RetryOptions | undefined = automatic
      ? {
          transient: {
            onRetry: () => {
              // An id the failed attempt may have reserved would get the retry a 403.
              store.setState((current) =>
                holdsUnconfirmedSessionId(current) ? {...current, sessionId: undefined} : current
              );
            },
          },
        }
      : undefined;
    // Resuming must not bring back a placeholder the restored initialization left behind.
    const abandoned = abandonedPlaceholderIds(store.getState(), INITIALIZATION);
    return sendRequest(
      {kind: 'initialize'},
      async (abortController) => {
        // A resume that fails or is cancelled before it sends anything leaves the restored shell.
        const restoredShell = config.sessionToRestore
          ? (store.getState().initialization?.activities ?? [])
          : [];
        holdsRestoredShell = restoredShell.length > 0;
        store.setState((current) => ({
          ...current,
          initialization: {activities: restoredShell, status: 'streaming'},
        }));
        try {
          const failure = await executeStream(
            INITIALIZATION,
            () =>
              buildActionRequest({
                name: INITIALIZE,
                timestamp: new Date().toISOString(),
                context: {},
              }),
            abortController,
            undefined,
            retryOptions
          );
          if (failure) {
            failRun(INITIALIZATION, failure.error, failure.rejection);
          }
        } finally {
          // Only the resume replaces the shell; a later action into the initialization keeps it.
          holdsRestoredShell = false;
        }
      },
      abandoned
    );
  }

  /**
   * Opens a new turn for `prompt` and streams its response. Needs no active turn, so it also
   * opens the first turn of a session.
   */
  function startPromptTurn(prompt: string | undefined): Promise<void> {
    const turnId = generateId();
    return sendRequest({kind: 'prompt', turnId}, async (abortController) => {
      openTurn(turnId, {prompt});
      await streamPrompt(turnId, prompt ?? '', abortController);
    });
  }

  /**
   * Validates the action payload against the component's generated Zod action schema before the
   * POST. A non-conforming payload is withheld (nothing sent).
   */
  function hasValidPayload(recovered: RecoveredAction): boolean {
    const validation = validateActionPayload(
      recovered.discriminant,
      recovered.name,
      recovered.context,
      config.contracts
    );
    if (!validation.valid) {
      devWarn(
        `dispatchAction: dispatch withheld: Invalid payload for action "${recovered.name}" on component "${recovered.discriminant}": ${validation.reason}`
      );
    }
    return validation.valid;
  }

  /**
   * Private validate-and-send path. Withholds an action whose payload fails
   * {@link hasValidPayload}; targets the action's own
   * originating surface, any live surface of the session (ADR-018). An action the producer
   * announced as opening a turn opens one, even before the first turn (ADR-019); any other is
   * recorded with the active turn, or with the initialization before the first turn.
   * Withholds when there is neither to stream the answer into.
   */
  function issueAction(recovered: RecoveredAction): Promise<void> {
    const current = store.getState();
    const activities = sessionActivities(current);
    const opensTurn = isTurnOpeningAction(activities, recovered.surfaceId, recovered.name);
    const concurrent = concurrentAction(activities, recovered.surfaceId, recovered.name);
    if (concurrent) {
      if (opensTurn) {
        devWarn(
          `dispatchAction: ${recovered.name} is announced as both concurrent and turn-opening; it is sent as concurrent.`
        );
      }
      return issueConcurrentAction(recovered, concurrent);
    }
    const {activeTurnId, initialization} = current;
    if (!opensTurn && !activeTurnId && !initialization) {
      return withhold();
    }

    // `recovered.surfaceId` is already validated upstream by `recoverDiscriminant`
    // (it resolves a discriminant only for a `(surfaceId, sourceComponentId)` in
    // the session's registry, built from every turn), so the origin surface is used
    // as-is — no re-check, and a conversation-only surface reaches itself, not a
    // commerce one.
    const surfaceId = recovered.surfaceId;

    if (!hasValidPayload(recovered)) {
      return withhold();
    }

    const a2uiAction: A2uiAction = {
      surfaceId,
      name: recovered.name,
      sourceComponentId: recovered.sourceComponentId,
      timestamp: new Date().toISOString(),
      context: recovered.context,
    };

    const target: RunTarget = opensTurn
      ? turnTarget(generateId())
      : activeTurnId
        ? turnTarget(activeTurnId)
        : INITIALIZATION;
    const request: SessionRequest = {
      kind: 'action',
      component: recovered.discriminant,
      name: recovered.name,
      surfaceId,
      sourceComponentId: recovered.sourceComponentId,
      ...(target.kind === 'turn' ? {turnId: target.turnId} : {}),
    };
    // An answer streamed into an earlier run must not bring back what that run left behind.
    const abandoned = opensTurn ? undefined : abandonedPlaceholderIds(current, target);
    return sendRequest(
      request,
      async (abortController) => {
        if (opensTurn && target.kind === 'turn') {
          openTurn(target.turnId, {
            action: {
              component: recovered.discriminant,
              name: recovered.name,
              surfaceId: recovered.surfaceId,
              sourceComponentId: recovered.sourceComponentId,
              ...(recovered.context === undefined ? {} : {context: recovered.context}),
            },
          });
        }
        await streamAction(
          target,
          a2uiAction,
          {
            component: recovered.discriminant,
            name: recovered.name,
            surfaceId,
            sourceComponentId: recovered.sourceComponentId,
          },
          opensTurn,
          abortController
        );
      },
      abandoned
    );
  }

  function isConcurrent({surfaceId, name}: {surfaceId: string; name: string}): boolean {
    const current = store.getState();
    return (
      Boolean(current.sessionToken) &&
      concurrentAction(sessionActivities(current), surfaceId, name) !== undefined
    );
  }

  function issueConcurrentAction(
    recovered: RecoveredAction,
    concurrent: ConcurrentAction
  ): Promise<void> {
    if (!store.getState().sessionToken) {
      devWarn(`dispatchAction: ${recovered.name} withheld: the session has no token yet.`);
      return withhold();
    }
    if (!hasValidPayload(recovered)) {
      return withhold();
    }
    const {surfaceId, sourceComponentId, name, discriminant: component, context} = recovered;
    // The dispatch is the entry `concurrentRequests` and `concurrentFailures` list, so it holds
    // their fields only.
    const dispatch = {component, name, surfaceId, sourceComponentId};
    if (concurrent.logOnly) {
      return concurrentActions.log(dispatch, context);
    }
    return concurrentActions.issue(dispatch, context, concurrent.cache);
  }

  /**
   * Streams the answer to a component action into the run `target` records. Only an action that
   * opened that turn changes it: its failure fails the turn, and a concurrency conflict also sets
   * `actionError`. Any other action, including one recorded with the initialization, only updates
   * the surfaces, and `actionError` reports its failure (ADR-018, as amended).
   */
  async function streamAction(
    target: RunTarget,
    action: A2uiAction,
    source: ActionSource,
    ownsTurn: boolean,
    abortController: AbortController
  ): Promise<void> {
    setActionError(undefined);
    // Once revoked as concurrent, the node action's earlier concurrent dispatch and failure no
    // longer stand.
    concurrentActions.supersede(source);
    const failure = await executeStream(
      target,
      () => buildActionRequest(action),
      abortController,
      ownsTurn ? undefined : source
    );
    if (!failure) {
      return;
    }
    if (!ownsTurn || failure.conflict) {
      setActionError({message: failure.error, ...failure.rejection, ...source});
    }
    if (ownsTurn) {
      failRun(target, failure.error, failure.rejection);
    }
  }

  /**
   * Recovers the PascalCase `component` discriminant of the dispatching node by
   * routing `(surfaceId, sourceComponentId)` through the session's node-identity
   * registry, derived from the session's activity log (ADR-018): any live surface
   * resolves, whichever run created it. Returns `undefined` when the node
   * resolves to no component.
   */
  function recoverDiscriminant(surfaceId: string, sourceComponentId: string): string | undefined {
    const registry = deriveNodeIdentityRegistry(sessionActivities(store.getState()));
    return registry.get(surfaceId)?.get(sourceComponentId);
  }

  function isLogOnly(surfaceId: string, name: string): boolean {
    return concurrentAction(sessionActivities(store.getState()), surfaceId, name)?.logOnly === true;
  }

  function isReadOnly(surfaceId: string, caller: 'dispatchAction' | 'retry'): boolean {
    if (!readSurfaceView().readOnlySurfaceIds.has(surfaceId)) {
      return false;
    }
    devWarn(`${caller}: surface "${surfaceId}" is a restored, read-only one; nothing sent.`);
    return true;
  }

  /** A restored turn can still name the shell a resume replaced; nothing goes to it. */
  function isReplacedShell(surfaceId: string, caller: 'dispatchAction' | 'retry'): boolean {
    if (!replacedShellIds.has(surfaceId)) {
      return false;
    }
    devWarn(`${caller}: surface "${surfaceId}" is a shell the resume replaced; nothing sent.`);
    return true;
  }

  /** Every refusal settles at once, so no caller is left waiting. */
  function issue(action: A2uiRendererAction): Promise<void> {
    const {name, surfaceId, sourceComponentId, context} = action;
    if (!sourceComponentId) {
      devWarn(
        'userAction' in action || 'action' in action
          ? 'dispatchAction: the action is wrapped (`userAction` or `action`); pass the renderer-to-agent `action` object itself. Nothing sent.'
          : 'dispatchAction: action has no sourceComponentId; nothing sent.'
      );
      return withhold();
    }

    const discriminant = recoverDiscriminant(surfaceId, sourceComponentId);
    if (discriminant === undefined) {
      devWarn(
        `dispatchAction: node "${sourceComponentId}" on surface "${surfaceId}" resolves to no component; nothing sent.`
      );
      return withhold();
    }
    // A log-only action is sent from any surface the session holds (ADR-021).
    if (
      !isLogOnly(surfaceId, name) &&
      (isReadOnly(surfaceId, 'dispatchAction') || isReplacedShell(surfaceId, 'dispatchAction'))
    ) {
      return withhold();
    }

    return issueAction({discriminant, name, sourceComponentId, surfaceId, context});
  }

  /**
   * Sends an action of `SessionShell` other than `initialize` from the app's own pages
   * (ADR-022): validated against `SessionShell`'s contract, then delivered as a log-only action
   * with no surface, whether the shell, a token or a request in flight exists or not.
   */
  function issuePageAction({event}: PageActionMessage): Promise<void> {
    if (typeof event !== 'object' || event === null || typeof event.name !== 'string') {
      devWarn('dispatchAction: a page action needs an `event` with a `name`; nothing sent.');
      return withhold();
    }
    const {name, context} = event;
    if (name === INITIALIZE) {
      devWarn(
        `dispatchAction: ${INITIALIZE} is sent by the session itself, never as a page action; nothing sent.`
      );
      return withhold();
    }
    const validation = validateActionPayload(SESSION_SHELL, name, context, config.contracts);
    if (!validation.valid) {
      devWarn(
        `dispatchAction: page action "${name}" withheld: ${SESSION_SHELL}'s contract refuses it: ${validation.reason}`
      );
      return withhold();
    }
    return concurrentActions.logPageAction(name, context);
  }

  /**
   * The single consumer-facing action-dispatch entry point. See
   * {@link Session.dispatchAction}. Pre-bound arrow field so it works when passed by reference as a
   * renderer's action handler.
   *
   * FIRE-AND-FORGET: every refusal is swallowed into a dev-only warning; the
   * returned Promise always resolves.
   */
  const dispatchAction = async (
    received: A2uiRendererAction | SubmitPromptAction | PageAction<TContracts>
  ): Promise<void> => {
    const message = received as DispatchedMessage;
    if (isPageAction(message)) {
      try {
        await issuePageAction(message);
      } catch (error) {
        devWarn(`dispatchAction: page action withheld: ${getErrorMessage(error)}`);
      }
      return;
    }
    if (isSubmitPromptAction(message)) {
      try {
        await startPromptTurn(message.payload.prompt);
      } catch (error) {
        devWarn(`dispatchAction: submitPrompt withheld: ${getErrorMessage(error)}`);
      }
      return;
    }

    try {
      await issue(message);
    } catch (error) {
      devWarn(`dispatchAction: action withheld: ${getErrorMessage(error)}`);
    }
  };

  function retry(turnId: string): void {
    // Re-submit only the last turn, when it errored; any other turnId (unknown, non-error, or an
    // earlier turn, whose answer would land before later turns' surfaces) is a no-op that leaves all
    // turns' statuses unchanged.
    const turn = store.getState().turns.at(-1);
    if (!turn || turn.id !== turnId || turn.status !== 'error') {
      return;
    }
    if (turn.input.action) {
      retryAction(turnId, turn.input.action);
      return;
    }

    // Reset the turn to a fresh streaming turn carrying its original input,
    // then re-drive the stream.
    void sendRequest({kind: 'prompt', turnId}, async (abortController) => {
      replaceTurn(turnId, (previous) => ({
        ...createTurn(previous.id, previous.input),
      }));
      store.setState((current) => ({...current, activeTurnId: turnId}));
      await streamPrompt(turnId, turn.input.prompt ?? '', abortController);
    });
  }

  /**
   * Re-sends the action that opened an errored turn, from the surface it was dispatched from in an
   * earlier turn, and streams its answer into that turn again. The producer accepts an action on
   * any surface of the session, so it is not resolved against the active turn.
   */
  function retryAction(turnId: string, action: TurnAction): void {
    if (
      (turnId !== lastRestoredTurnId && isReadOnly(action.surfaceId, 'retry')) ||
      isReplacedShell(action.surfaceId, 'retry')
    ) {
      return;
    }
    const a2uiAction: A2uiAction = {
      surfaceId: action.surfaceId,
      name: action.name,
      sourceComponentId: action.sourceComponentId,
      timestamp: new Date().toISOString(),
      context: action.context,
    };
    const request: SessionRequest = {
      kind: 'action',
      component: action.component,
      name: action.name,
      surfaceId: action.surfaceId,
      sourceComponentId: action.sourceComponentId,
      turnId,
    };
    void sendRequest(request, async (abortController) => {
      replaceTurn(turnId, (previous) => ({
        ...createTurn(previous.id, previous.input),
      }));
      store.setState((current) => ({...current, activeTurnId: turnId}));
      await streamAction(
        turnTarget(turnId),
        a2uiAction,
        {
          component: action.component,
          name: action.name,
          surfaceId: action.surfaceId,
          sourceComponentId: action.sourceComponentId,
        },
        true,
        abortController
      );
    });
  }

  function retryInitialization(): void {
    const {initialization, request} = store.getState();
    if (initialization?.status !== 'error' || request) {
      return;
    }
    requireSessionShellContract(config.contracts);
    void initialize(false);
  }

  function serialize(): SerializedSession {
    return serializeSession(store.getState(), catalogId);
  }

  let snapshot: SessionSnapshot | undefined;
  function getSnapshot(): SessionSnapshot {
    const {turns, surfaces} = readSurfaceView();
    const a2uiMessages = (store.getState().rendererStream ?? EMPTY_RENDERER_STREAM).messages;
    const state = readLiveState();
    const {initialization, request, actionError} = store.getState();
    const concurrentRequests = store.getState().concurrentRequests ?? NO_CONCURRENT_REQUESTS;
    const concurrentFailures = store.getState().concurrentFailures ?? NO_CONCURRENT_FAILURES;
    if (
      snapshot === undefined ||
      snapshot.turns !== turns ||
      snapshot.initialization !== initialization ||
      snapshot.surfaces !== surfaces ||
      snapshot.a2uiMessages !== a2uiMessages ||
      snapshot.state !== state ||
      snapshot.request !== request ||
      snapshot.actionError !== actionError ||
      snapshot.concurrentRequests !== concurrentRequests ||
      snapshot.concurrentFailures !== concurrentFailures
    ) {
      snapshot = Object.freeze({
        turns,
        initialization,
        surfaces,
        a2uiMessages,
        state,
        request,
        actionError,
        concurrentRequests,
        concurrentFailures,
      });
    }
    return snapshot;
  }

  // A restored session without a token has no session to resume.
  if (
    config.initialize !== false &&
    (!config.sessionToRestore || config.sessionToRestore.sessionToken !== undefined)
  ) {
    queueMicrotask(() => {
      // A prompt dispatched in the same task already opens the session.
      if (!store.getState().request) {
        void initialize(true);
      }
    });
  }

  const session: Session<TContracts> = {
    contracts: config.contracts,
    get turns() {
      return readSurfaceView().turns;
    },
    get sessionId() {
      return store.getState().sessionId;
    },
    get sessionToken() {
      return store.getState().sessionToken;
    },
    get initialization() {
      return store.getState().initialization;
    },
    get surfaces() {
      return readSurfaceView().surfaces;
    },
    get a2uiMessages() {
      return (store.getState().rendererStream ?? EMPTY_RENDERER_STREAM).messages;
    },
    get state() {
      return readLiveState();
    },
    get actionError() {
      return store.getState().actionError;
    },
    get request() {
      return store.getState().request;
    },
    get concurrentRequests() {
      return store.getState().concurrentRequests ?? NO_CONCURRENT_REQUESTS;
    },
    get concurrentFailures() {
      return store.getState().concurrentFailures ?? NO_CONCURRENT_FAILURES;
    },
    subscribe(listener) {
      return store.subscribe(listener);
    },
    getSnapshot,
    dispatchAction,
    isConcurrent,
    cancel,
    retry,
    retryInitialization,
    serialize,
  };
  return session;
}

/**
 * The shells an earlier resume replaced: surfaces the restored turns name, through an update or the
 * action that opened them, that neither the restored shell nor any restored turn creates.
 */
function shellsReplacedBefore(restored: SessionStoreState<Turn>): Set<string> {
  const activities = restored.turns.flatMap((turn) => turn.response.activities);
  const named = new Set(deriveNodeIdentityRegistry(activities).keys());
  for (const turn of restored.turns) {
    if (turn.input.action) {
      named.add(turn.input.action.surfaceId);
    }
  }
  const live = deriveNodeIdentityRegistry(restored.initialization?.activities ?? []);
  for (const surfaceId of createdSurfaceIds(activities)) {
    named.delete(surfaceId);
  }
  return new Set([...named].filter((surfaceId) => !live.has(surfaceId)));
}

function createdSurfaceIds(activities: readonly Activity[]): string[] {
  return activities.flatMap((activity) => {
    const messages = activity.kind === SURFACE_ACTIVITY_KIND ? activity.payload['messages'] : [];
    return (Array.isArray(messages) ? messages : []).flatMap((message) => {
      const surfaceId = (message as {createSurface?: {surfaceId?: unknown}} | null)?.createSurface
        ?.surfaceId;
      return typeof surfaceId === 'string' ? [surfaceId] : [];
    });
  });
}

/**
 * The activities of the restored turns before the last one that created a surface: the gateway
 * keeps that turn's surfaces, and a text-only answer after it replaces nothing.
 */
function readOnlyRestoredActivities(turns: readonly Turn[]): Set<Activity> {
  const live = turns.findLastIndex(
    (turn) => createdSurfaceIds(turn.response.activities).length > 0
  );
  return new Set(turns.slice(0, Math.max(live, 0)).flatMap((turn) => turn.response.activities));
}
