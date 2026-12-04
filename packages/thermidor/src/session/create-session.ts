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

import {readEventStream} from '@/src/internal/api/protocol/stream.js';
import {parseSSEEvent} from '@/src/internal/api/protocol/sse-parser.js';
import type {NormalizedStreamEvent, RawSSEEvent} from '@/src/internal/api/protocol/stream-types.js';
import {createUnifiedEndpointClient} from '@/src/internal/api/unified/unified-endpoint-client.js';
import type {
  A2uiAction,
  ClientOwnedRequestFields,
  ConverseRequestModel,
  InitializeAction,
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
import type {ActionOrigin} from './action-cache.js';
import {validateActionPayload} from './action-payload-validation.js';
import {concurrentAction, type CachePolicy} from './announced-actions.js';
import type {ContractsSchema} from './contracts.js';
import {
  NO_CONCURRENT_FAILURES,
  NO_CONCURRENT_REQUESTS,
  createConcurrentActions,
} from './concurrent-actions.js';
import {callWithRetry, type RetryOptions} from './request-retry.js';
import {
  A2UI_PROTOCOL_VERSION,
  EMPTY_RENDERER_STREAM,
  appendToRendererStream,
  deleteSurfaceMessage,
  toRendererMessages,
  type RendererStream,
} from './renderer-stream.js';
import {createTurn, foldActivity, foldInitialization, SURFACE_ACTIVITY_KIND} from './fold.js';
import {deriveNodeIdentityRegistry, deriveTemplateRowIds} from './in-transit-validation.js';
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
 * The standard A2-UI client-to-server message an A2-UI renderer passes to its `onAction` handler.
 *
 * @remarks
 * {@link Session.dispatchAction} accepts this shape, so it can be passed to the renderer's
 * `onAction` as is, with no adapter.
 *
 * @group Actions
 */
export interface A2uiClientMessage {
  /**
   * The user interaction, when the message carries one. A message with no `userAction` is dropped,
   * and nothing is sent.
   */
  userAction?: {
    /** The action name declared by the dispatching component's contract. */
    name: string;
    /** The A2-UI surface the interaction originated on. */
    surfaceId: string;
    /** The id of the node that dispatched the action. A message without one is dropped. */
    sourceComponentId?: string;
    /** The action payload, validated against the action's contract before it is sent. */
    context?: Record<string, unknown>;
    /** A timestamp set by the renderer. The session ignores it. */
    timestamp?: string;
    // The core dispatch path ignores this renderer extension field.
    /**
     * A data-context path set by the renderer. The session ignores it.
     */
    dataContextPath?: string;
  };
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
 * request carries the app's current context and the session keeps no copy of it.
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
   * - Each `updateDataModel` operation the endpoint sends is validated against the component's
   *   `state` schema, or the part of it the operation's path addresses, before it applies.
   * - Each action payload is validated against the component's `actions` schema for the dispatched
   *   action name before the action is sent.
   * - Any A2-UI contract package of this shape works, such as `@coveo/thermidor-schema`.
   */
  contracts: TContracts;
  /**
   * The unique identifier of the Coveo organization. The session derives the converse URL from
   * it, unless `endpoint` is set.
   */
  organizationId: string;
  /**
   * The token that authenticates every request, sent as a bearer token. A request without one
   * fails without being sent.
   */
  accessToken: string;
  /**
   * The full converse URL, to override the derived one. When set, the session sends every request
   * to it as is, appending nothing.
   *
   * @defaultValue The Coveo converse URL of `organizationId`.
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
   *   the endpoint answers with a new, live shell under a new id. A failed turn opened from the
   *   restored shell can't be retried once that shell is replaced.
   * - If the endpoint answers with another session instead, the restored turns are dropped, and
   *   `a2uiMessages` deletes their surfaces.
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
   * starts a request in the same task opens the session instead; a concurrent action or a
   * withheld dispatch does not suppress `initialize`. Pass `false` for tests, or for a server that
   * creates a session while rendering; the session keys then go out with the first prompt or
   * action. Unless `false`, {@link createSession} throws when the contracts don't accept
   * `SessionShell`'s `initialize` with an empty payload.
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
 * The client-side handle for one continuous interaction with the unified converse endpoint,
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
   * live id replaces that surface.
   */
  readonly surfaces: readonly DiscoveredSurface[];
  /**
   * The session's whole A2-UI 1.0 renderer stream, in arrival order. It only
   * grows: feed each new message to a single renderer once. Messages are as Agent Gateway sent
   * them, which follows the surface lifecycle across runs, plus a `deleteSurface` for each surface
   * the session drops itself on a restore.
   */
  readonly a2uiMessages: readonly A2uiMessage[];
  /**
   * The validated data model of every live surface, keyed by surface id, whichever turn wrote it.
   *
   * @remarks
   * - Each `updateDataModel` operation the endpoint sends is validated against the injected
   *   contracts before it applies here.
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
   * - A turn-opening action's failure fails the turn it opened instead, and sets this only for a
   *   concurrency conflict. A concurrent action's failure never sets it.
   * - It is set when the endpoint rejects the action (after the session's own bounded retries for
   *   concurrency conflicts), the action streams `RUN_ERROR`, its stream fails before a terminal
   *   event, or its request can't be built.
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
   * - The session sends one request at a time, `initialize`, prompts and actions alike, in the
   *   order they were dispatched. An action's run counts, a follow-up included.
   * - An action the producer announces as concurrent is sent beside it and never sets it:
   *   {@link Session.concurrentRequests} lists it.
   * - Read it synchronously, or through {@link Session.subscribe}.
   */
  readonly request: SessionRequest | undefined;
  /**
   * The actions the producer announces as concurrent whose latest dispatch from their node awaits
   * its answer (ADR-020).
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
   * The actions the producer announces as concurrent whose latest dispatch from their node failed
   * (ADR-020).
   *
   * @remarks
   * - One entry per surface, node and action name, in the order they failed. Empty when none
   *   failed.
   * - A failure is a refused request, a `RUN_ERROR`, a stream that ends without a terminal event,
   *   or a request that can't be built. A dispatch a later one from its node superseded reports
   *   nothing.
   * - An entry stays until the node dispatches the action again, whatever else the session sends
   *   meanwhile, and leaves {@link Session.actionError} as it is.
   * - Once the producer no longer announces the action as concurrent, its next dispatch sent as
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
   * Sends a prompt or a component action, and is the renderer's `onAction` handler.
   *
   * @remarks
   * - The returned Promise always resolves once the dispatch's own request ends, and never
   *   rejects, so the consumer needs no `.catch`.
   * - The session sends one request at a time: a dispatch made while another request is in flight
   *   is withheld, a prompt included, and nothing is sent.
   * - A {@link SubmitPromptAction} opens a new streaming turn for its prompt, and resolves once
   *   that turn's stream ends.
   * - An {@link A2uiClientMessage} is unwrapped to its `userAction`. The session finds the
   *   dispatching component among its live surfaces, whichever turn created them, validates the
   *   payload against that component's contract and, when it is valid, sends the action.
   * - An action the producer announces as opening a turn, such as a follow-up chip, opens a new
   *   streaming turn whose `input.action` records it, as a prompt does, and resolves once that
   *   turn's stream ends. It needs no active turn, so it can open the first turn of a session.
   * - Any other action only updates the surfaces. Its surface snapshots are recorded with the
   *   active turn, or with {@link Session.initialization} before the first turn, and its failure
   *   sets {@link Session.actionError}.
   * - An action the producer announces as concurrent is sent at once, whatever request is in
   *   flight, and never sets {@link Session.request}. Only the latest dispatch from a node is
   *   shown, and one the producer allows to be reused is answered without a request. Its answer
   *   isn't recorded, and its failure sets no {@link Session.actionError}.
   * - Once a concurrent dispatch's Promise resolves, read what became of its node's action from
   *   the session, for the node's latest dispatch rather than this one:
   *   {@link Session.concurrentFailures} lists it when that dispatch failed,
   *   {@link Session.concurrentRequests} when it still awaits its answer, and neither when its
   *   answer was applied. So a dispatch a later one superseded reads that one's outcome, a failure
   *   included.
   * - A message that can't be sent, such as one with no `userAction` or no `sourceComponentId`,
   *   one from a node that matches no component, or one whose payload is invalid, is dropped with
   *   a warning in development, and nothing is sent.
   *
   * @param message - A {@link SubmitPromptAction}, or the {@link A2uiClientMessage} the renderer
   * passes to `onAction`.
   * @returns A Promise that resolves once the dispatch's request ends, or at once when nothing is
   * sent.
   *
   * @example
   * Pass it as is to an A2-UI renderer, such as the `A2UIProvider` of `@copilotkit/a2ui-renderer`:
   *
   * ```tsx
   * <A2UIProvider catalog={catalog} onAction={session.dispatchAction}>
   *   {children}
   * </A2UIProvider>
   * ```
   */
  dispatchAction: (message: A2uiClientMessage | SubmitPromptAction) => Promise<void>;
  /**
   * Whether a dispatch of an action would now be sent at once, whatever request is in flight,
   * without setting {@link Session.request}.
   *
   * @remarks
   * - It returns `true` when the producer's latest valid announcement for the surface lists the
   *   action as concurrent, and the session has a token.
   * - When it returns `false`, such a dispatch is withheld while a request is in flight, so wait
   *   for {@link Session.request} to become `undefined` before sending it.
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
   * Sends `initialize` again when {@link Session.initialization} is `'error'`, and resets it to a
   * fresh `'streaming'` run while it runs, a restored session's included. It carries the session's
   * keys when it has them, so the endpoint resumes that session. Does nothing when the
   * initialization is `undefined`, streaming or complete, or while a request is in flight.
   * Throws instead of sending it when the contracts don't accept `SessionShell`'s `initialize`.
   */
  retryInitialization(): void;
  /**
   * Serializes the session transcript for persistence.
   *
   * @returns A versioned snapshot to save and pass back later as
   * {@link SessionConfig.sessionToRestore}.
   */
  serialize(): SerializedSession;
}

function isSubmitPromptAction(
  message: A2uiClientMessage | SubmitPromptAction
): message is SubmitPromptAction {
  return 'name' in message && message.name === 'submitPrompt';
}

/** The action a request sends, which its failures are reported against. */
type ActionSource = Omit<ActionError, 'message'>;

/** A dispatched action, with the discriminant of the node it came from. */
interface RecoveredAction extends ActionOrigin {
  discriminant: string;
  context: unknown;
}

/** The fields that settle a run. */
type RunSettlement = Pick<Turn, 'status' | 'error' | 'reason' | 'errorCode'>;

interface RequestFailure {
  error: string;
  /** The endpoint kept rejecting it as concurrent, past the retry budget. */
  conflict: boolean;
}

/**
 * An action context as the producer receives it: a field bound to a path the data model does not
 * hold resolves to `undefined`, which JSON leaves out, so it is dropped before validation too. A
 * template row's Action may bind more fields than one item holds (a breadbox chip's `deselect`
 * binds every facet type's filter fields; each chip's filter has only its own).
 */
function withoutUnresolvedFields(context: unknown): unknown {
  if (context === null || typeof context !== 'object' || Array.isArray(context)) {
    return context;
  }
  return Object.fromEntries(Object.entries(context).filter(([, value]) => value !== undefined));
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
 * Creates a session for one conversation with the unified converse endpoint.
 *
 * @remarks
 * - The session sends an `initialize` action a microtask after this returns, so a listener
 *   subscribed in the same task sees it start. It sends none when `config.initialize` is `false`,
 *   when `config.sessionToRestore` has no token, or when a prompt or non-concurrent action starts
 *   a request in the same task. A concurrent action or a withheld dispatch does not suppress it.
 * - Two sessions created from the same configuration share no state.
 *
 * @param config - The organization, credentials, contracts and context providers of the session,
 * and optionally a session to continue or restore.
 * @returns The new session.
 * @throws An `Error` when the configuration is invalid:
 *
 * - `agentConfigurationId` or `trackingId` is missing or blank.
 * - `navigatorContextProvider` isn't a function.
 * - `sessionId` isn't a UUID, `sessionToken` is blank or set without `sessionId`, or `sessionId`
 *   and `sessionToRestore` are both set.
 * - `sessionToRestore` has a `version` this client doesn't support.
 *
 * @example
 * ```ts
 * const session = createSession({
 *   contracts: ComponentContractsSchema,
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

function validateSessionKeys({sessionId, sessionToken, sessionToRestore}: SessionRuntimeConfig) {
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

function requireInitializeContract(contracts: ContractsSchema, hint = ''): void {
  const validation = validateActionPayload(SESSION_SHELL, INITIALIZE, {}, contracts);
  if (!validation.valid) {
    throw new Error(
      `Sending ${INITIALIZE} requires contracts that declare ${SESSION_SHELL}'s ${INITIALIZE} with an empty payload (${validation.reason}).${hint}`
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
  validateSessionKeys(config);
  if (config.initialize !== false) {
    requireInitializeContract(
      config.contracts,
      ' Pass initialize: false for a session that never sends it by itself.'
    );
  }
  // An id without a token may not be the endpoint's: the session drops it if a request that may
  // have reserved it ends before the endpoint sends a token.
  const seed = config.sessionToRestore ?? config;
  let unconfirmedSessionId = seed.sessionToken === undefined ? seed.sessionId : undefined;
  const initialState: SessionStoreState<Turn> = config.sessionToRestore
    ? restoreSession(config.sessionToRestore, {keepServerTurnIds})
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

  // The currently in-flight stream's abort controller, or null when idle. Held
  // per session instance — never module-level — so two sessions never contend.
  let activeAbortController: AbortController | null = null;
  // Whether the request in flight reached the endpoint in a way that may have reserved its id.
  let requestMayHaveReservedSessionId = false;

  // One request at a time: the endpoint handles a single request per session, and each response
  // is a whole-node snapshot, so overlapping streams would let the last to ARRIVE win over a newer
  // action sent later. A dispatch made while a request is in flight is withheld; a surface action
  // waits instead (`queuedActions`), and is sent once the request in flight has ended.
  // The latest surface action of each component that waited for the request in flight, keyed by
  // surface and source component, in the order they first waited, with the dispatches it answers:
  // each settles once the action is sent and answered, a superseded one with the action that
  // replaced it.
  const queuedActions = new Map<string, {action: RecoveredAction; settle: Array<() => void>}>();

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
    sendQueuedAction();
  }

  /**
   * The latest waiting action of each component is kept. A template row node draws every item of
   * its list, so its actions are told apart by their context too: removing two recent queries, or
   * toggling two facet values, while a request is in flight sends both.
   */
  function queueKey(action: RecoveredAction): string {
    const key = `${action.surfaceId}\u0000${action.sourceComponentId}`;
    const rows = deriveTemplateRowIds(sessionActivities(store.getState())).get(action.surfaceId);
    return rows?.has(action.sourceComponentId)
      ? `${key}\u0000${action.name}\u0000${JSON.stringify(action.context)}`
      : key;
  }

  /** Sends the oldest surface action that waited for the session to be free, if any. */
  function sendQueuedAction(): void {
    const next = queuedActions.entries().next();
    if (next.done) {
      return;
    }
    const [key, {action, settle}] = next.value;
    queuedActions.delete(key);
    void issueAction(action).finally(() => settle.forEach((done) => done()));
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
      store.setState((current) =>
        actionError
          ? withProducerSliceRestored({...current, actionError}, actionError)
          : {...current, actionError}
      );
    }
  }

  /**
   * SPIKE KIT-6812: a renderer may write the source component's own state through a bound prop's
   * setter before it dispatches (an optimistic page). A failed action brings no producer answer to
   * overwrite that write, so the stream re-applies the producer's last value of the slice,
   * which `session.state` keeps, since it holds only what the producer sent.
   */
  function withProducerSliceRestored(
    current: SessionStoreState<Turn>,
    {surfaceId, sourceComponentId}: {surfaceId: string; sourceComponentId: string}
  ): SessionStoreState<Turn> {
    const stream = current.rendererStream ?? EMPTY_RENDERER_STREAM;
    // A template row (a facet's value row) writes into the slice of the list it is drawn from.
    const owner = templateOwner(stream, surfaceId, sourceComponentId) ?? sourceComponentId;
    const dataModel = current.state?.[surfaceId] as {state?: Record<string, unknown>} | undefined;
    const slice = dataModel?.state?.[owner];
    if (slice === undefined) {
      return current;
    }
    return {
      ...current,
      rendererStream: appendToRendererStream(stream, [
        {
          version: A2UI_PROTOCOL_VERSION,
          updateDataModel: {surfaceId, path: `/state/${owner}`, value: slice},
        },
      ]),
    };
  }

  /**
   * SPIKE KIT-6812: the component whose state slice holds the list a template child `componentId`
   * is drawn from, read from the latest template child list naming it (`{componentId, path:
   * "/state/<owner>/..."}`), or undefined when no template names it.
   */
  function templateOwner(
    stream: RendererStream,
    surfaceId: string,
    componentId: string
  ): string | undefined {
    for (let index = stream.messages.length - 1; index >= 0; index--) {
      const message = stream.messages[index];
      const body = (message?.['updateComponents'] ?? message?.['createSurface']) as
        | {surfaceId?: unknown; components?: unknown}
        | undefined;
      if (body?.surfaceId !== surfaceId || !Array.isArray(body.components)) {
        continue;
      }
      for (const node of body.components as Record<string, unknown>[]) {
        for (const value of Object.values(node ?? {})) {
          const template = value as {componentId?: unknown; path?: unknown} | null;
          if (
            typeof template === 'object' &&
            template !== null &&
            template.componentId === componentId &&
            typeof template.path === 'string'
          ) {
            return /^\/state\/([^/]+)/.exec(template.path)?.[1];
          }
        }
      }
    }
    return undefined;
  }

  /** Drops the `dropped` surfaces' state, and deletes them from the renderer stream. */
  function withoutSurfaces(
    current: SessionStoreState<Turn>,
    dropped: (surfaceId: string) => boolean
  ): SessionStoreState<Turn> {
    const stream: RendererStream = current.rendererStream ?? EMPTY_RENDERER_STREAM;
    const deletions = [...stream.liveSurfaceIds].filter(dropped).map(deleteSurfaceMessage);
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
  function foldEvent(target: RunTarget, event: NormalizedStreamEvent): void {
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
        const activities = sessionActivities(next);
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
          toRendererMessages(messages)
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

  function failRun(target: RunTarget, error: string): void {
    settleRun(target, () => ({status: 'error', error, reason: 'failed'}));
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

    const view = {
      url: navigatorContext.location ?? null,
      referrer: navigatorContext.referrer ?? null,
    };
    const user: Record<string, unknown> = {userAgent: navigatorContext.userAgent ?? null};

    const base: Omit<ClientOwnedRequestFields, 'message' | 'action'> = {
      ...locale,
      clientId: navigatorContext.clientId,
      conversationSessionId: sessionId,
      conversationToken: sessionToken,
      context:
        commerceContext === undefined
          ? // "absent" encoding: cart only, no source/custom.
            {view, user, cart: []}
          : // "present" encoding: carry the provider's fields verbatim.
            {
              view,
              user,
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
    action: A2uiAction | InitializeAction,
    navigatorContext?: NavigatorContext
  ): ConverseRequestModel {
    return {...requestScope, ...buildBaseRequest(navigatorContext), message: null, action};
  }

  const concurrentActions = createConcurrentActions({
    store,
    client,
    config,
    readNavigatorContext: () => {
      const navigatorContext = config.navigatorContextProvider();
      return {navigatorContext, locale: readLocale(navigatorContext)};
    },
    buildActionRequest,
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
      // Rebuilt on every attempt, so context providers and session keys are read fresh. Only a
      // request the endpoint rejected is retried: once a stream starts, nothing is sent again.
      const result = await callWithRetry(
        async () => {
          const attempt = await client.call(
            buildRequest(),
            {
              organizationId: config.organizationId,
              accessToken: config.accessToken,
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

      if (!result.success) {
        // The client reports an abort as a failed call rather than throwing it.
        if (abortController.signal.aborted) {
          if (!isSuperseded(activeAbortController, abortController)) {
            cancelRun(target);
          }
          return undefined;
        }
        return {error: result.error, conflict: result.conflict !== undefined};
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
      failRun(target, failure.error);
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
            failRun(INITIALIZATION, failure.error);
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
    if (validation.valid) {
      return true;
    }
    // An action the component's contract does not declare came from the producer's own A2UI
    // `Action` prop: the producer chose its name and payload and validates it on receipt.
    if ('undeclared' in validation) {
      return true;
    }
    devWarn(
      `dispatchAction: dispatch withheld: Invalid payload for action "${recovered.name}" on component "${recovered.discriminant}": ${validation.reason}`
    );
    return false;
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
      return issueConcurrentAction(recovered, concurrent.cache);
    }
    const {activeTurnId, initialization} = current;
    if (!opensTurn && !activeTurnId && !initialization) {
      return withhold();
    }
    // One request at a time: a surface action while another request is in flight waits, and only
    // the latest one of each component is kept, so typing in a field or paging quickly collapses
    // into one follow-up request once the session is free. A renderer needs no lock of its own.
    if (!opensTurn && current.request) {
      const key = queueKey(recovered);
      const settle = queuedActions.get(key)?.settle ?? [];
      queuedActions.delete(key);
      queuedActions.set(key, {action: recovered, settle});
      return new Promise<void>((resolve) => settle.push(resolve));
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
    policy: CachePolicy | undefined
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
    return concurrentActions.issue(
      {component, name, surfaceId, sourceComponentId},
      context,
      policy
    );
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
      setActionError({message: failure.error, ...source});
    }
    if (ownsTurn) {
      failRun(target, failure.error);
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
  function issue(message: A2uiClientMessage): Promise<void> {
    const userAction = message.userAction;
    if (!userAction) {
      devWarn('dispatchAction: message carries no userAction; nothing sent.');
      return withhold();
    }

    const {name, surfaceId, sourceComponentId, context} = userAction;
    if (!sourceComponentId) {
      devWarn('dispatchAction: userAction has no sourceComponentId; nothing sent.');
      return withhold();
    }

    const discriminant = recoverDiscriminant(surfaceId, sourceComponentId);
    if (discriminant === undefined) {
      devWarn(
        `dispatchAction: node "${sourceComponentId}" on surface "${surfaceId}" resolves to no component; nothing sent.`
      );
      return withhold();
    }
    if (
      (name !== PRODUCT_CLICK && isReadOnly(surfaceId, 'dispatchAction')) ||
      isReplacedShell(surfaceId, 'dispatchAction')
    ) {
      return withhold();
    }

    return issueAction({
      discriminant,
      name,
      sourceComponentId,
      surfaceId,
      context: withoutUnresolvedFields(context),
    });
  }

  /**
   * The single consumer-facing action-dispatch entry point. See
   * {@link Session.dispatchAction}. Pre-bound arrow field so
   * `onAction={session.dispatchAction}` works when passed by reference.
   *
   * FIRE-AND-FORGET: every refusal is swallowed into a dev-only warning; the
   * returned Promise always resolves.
   */
  const dispatchAction = async (message: A2uiClientMessage | SubmitPromptAction): Promise<void> => {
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
    requireInitializeContract(config.contracts);
    void initialize(false);
  }

  function serialize(): SerializedSession {
    return serializeSession(store.getState());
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

/** The gateway still counts a click on a product of a read-only surface. */
const PRODUCT_CLICK = 'productClick';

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
