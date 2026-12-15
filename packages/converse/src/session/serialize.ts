/**
 * Session serialization / restoration.
 *
 * A distinct, versioned persistence model for a session. The serialized shape
 * is intentionally NOT `= Turn` so persistence never silently couples to the
 * runtime domain shape; a persisted blob carries an integer `version` that is
 * bumped when a blob of the previous version would restore wrongly or not at all.
 *
 * Persistence scope (ADR-018):
 *
 *   | Field                                       | Persist | Scope            |
 *   | ------------------------------------------- | ------- | ---------------- |
 *   | id, input, status, error, reason,           | yes     | all turns        |
 *   |   errorCode, httpStatus                     |         |                  |
 *   | serverTurnId                                | yes     | private sessions |
 *   | initialization (activities, status, error,  | yes     | session-level    |
 *   |   reason, errorCode, httpStatus)            |         |                  |
 *   | sessionId, sessionToken, activeTurnId       | yes     | session-level    |
 *   | catalogId                                   | yes     | session-level    |
 *   | response.activities                         | yes     | all turns        |
 *   | response.agent.{messages,toolCalls}         | yes     | all turns        |
 *   | state (validated data model)                | yes     | session-level    |
 *   | response.surfaces                           | no      | derived          |
 *   | renderer stream (`a2uiMessages`)            | no      | derived          |
 *
 * On restore:
 *   - `surfaces` and the renderer stream are re-derived from the persisted
 *     `activities` of the initialization, then of each turn, in order (never
 *     persisted, never an independent source of truth).
 *   - a turn or initialization persisted mid-stream (`status: 'streaming'`) is
 *     downgraded to `status: 'error'` (`'Stream was interrupted'`,
 *     `reason: 'failed'`), preserving
 *     whatever partial `response` had streamed in.
 *   - an unsupported `version`, or a `catalogId` other than the restoring
 *     session's, is rejected without partially populating a session.
 */

import {deriveSurfaces, runOutcome, SURFACE_ACTIVITY_KIND} from './fold.js';
import {
  EMPTY_RENDERER_STREAM,
  appendToRendererStream,
  type RendererStream,
} from './renderer-stream.js';
import {sessionActivities, type SessionRuns} from './session-surfaces.js';
import type {SessionStoreState} from './store.js';
import type {
  Activity,
  AgentMessage,
  StoredTurn,
  SessionInitialization,
  ToolCall,
  Turn,
  TurnErrorReason,
  TurnInput,
  TurnStatus,
} from './types.js';

/**
 * The current serialized-session shape version. Bumped when a snapshot of the previous version
 * would restore wrongly or not at all: a field removed, renamed, retyped, newly required, or whose
 * meaning changes. A new optional field keeps it. Restoration rejects any `version` that is not
 * this value.
 *
 * Version 8 records the `catalogId` the session declared, which the endpoint wrote on every
 * surface the session holds. Version 7 sessions don't record it, so they are rejected rather than
 * migrated.
 */
export const SERIALIZED_SESSION_VERSION = 8;

/**
 * The error message used when a mid-stream turn is restored.
 */
export const STREAM_INTERRUPTED_ERROR = 'Stream was interrupted';

const STREAM_INTERRUPTED = {
  status: 'error',
  error: STREAM_INTERRUPTED_ERROR,
  reason: 'failed',
} as const satisfies Pick<Turn, 'status' | 'error' | 'reason'>;

/**
 * The persisted {@link TurnAgent} of a {@link SerializedTurn}'s response. Present only for turns
 * whose `response.agent` was present.
 *
 * @group Serialization
 */
export interface SerializedTurnAgent {
  /** The agent's text messages, as in {@link TurnAgent.messages}. */
  messages: AgentMessage[];
  /** The agent's tool calls, as in {@link TurnAgent.toolCalls}. */
  toolCalls: ToolCall[];
}

/**
 * The persisted response of a {@link SerializedTurn}. It has no `surfaces`: they are derived again
 * from `activities` on restore.
 *
 * @group Serialization
 */
export interface SerializedTurnResponse {
  /** The turn's activities, from which the transcript and its surfaces are restored. */
  activities: Activity[];

  /** The turn's agent messages and tool calls, for a turn that had a `response.agent`. */
  agent?: SerializedTurnAgent;
}

// Kept distinct so persistence and runtime domain shapes can evolve independently.
/**
 * A single persisted {@link Turn}.
 *
 * @group Serialization
 */
export interface SerializedTurn {
  /** The turn's {@link Turn.id}. */
  id: string;
  /** The prompt or the component action the turn answers. */
  input: TurnInput;
  /**
   * The turn's status when it was serialized. A `'streaming'` turn is restored as `'error'`, with
   * the response it had streamed.
   */
  status: TurnStatus;
  /** Why the turn failed. Present when `status === 'error'`, absent otherwise. */
  error?: string;
  /** Why it ended in `'error'`. Present when `status === 'error'`, absent otherwise. */
  reason?: TurnErrorReason;
  /** The code the endpoint failed the turn with, as in {@link Turn.errorCode}. */
  errorCode?: string;
  /** The HTTP status of the endpoint's rejection, as in {@link Turn.httpStatus}. */
  httpStatus?: number;
  /** What the endpoint streamed for the turn, without the surfaces, which are derived again. */
  response: SerializedTurnResponse;
}

/**
 * The persisted {@link SessionInitialization}: the run of the session's `initialize` action.
 *
 * @group Serialization
 */
export interface SerializedInitialization {
  /** The run's activities, which hold the surfaces it created. */
  activities: Activity[];
  /**
   * The run's status when it was serialized. A `'streaming'` run is restored as `'error'`, with
   * the activities it had streamed.
   */
  status: TurnStatus;
  /** Why `initialize` failed. Present when `status === 'error'`, absent otherwise. */
  error?: string;
  /** Why it ended in `'error'`. Present when `status === 'error'`, absent otherwise. */
  reason?: TurnErrorReason;
  /** The code the endpoint failed `initialize` with, as in {@link SessionInitialization.errorCode}. */
  errorCode?: string;
  /** The HTTP status of the endpoint's rejection, as in {@link SessionInitialization.httpStatus}. */
  httpStatus?: number;
}

// Kept distinct from the runtime store shape to avoid implicit coupling across serialization
// version changes.
/**
 * A versioned, persistable snapshot of a session, returned by {@link Session.serialize} and
 * accepted as {@link SessionConfig.sessionToRestore}.
 *
 * @group Serialization
 */
export interface SerializedSession {
  /**
   * The version of the persisted shape, an integer. A release bumps it when a snapshot of the
   * previous version would restore wrongly or not at all, such as when a field is removed, renamed,
   * retyped, newly required or changes meaning; a new optional field keeps it. A session restores
   * only the version its own release writes: {@link createSession} throws on any other.
   */
  version: number;
  /**
   * The {@link SessionConfig.catalogId} of the session that was serialized, which the endpoint
   * wrote on every surface it holds. A session restores only a session serialized with its own
   * `catalogId`: {@link createSession} throws on any other.
   */
  catalogId: string;
  /** The conversation session id, so a restored session continues the same conversation. */
  sessionId?: string;
  /** The session token the restored session's requests carry with `sessionId`. */
  sessionToken?: string;
  /**
   * The id of the session's active turn: the last turn opened or retried. Activity snapshots from
   * component actions that open no turn and are not concurrent are recorded with this turn; their
   * text and tool calls are not.
   */
  activeTurnId?: string;
  /** The run of the `initialize` action that opened the session, when it sent one. */
  initialization?: SerializedInitialization;
  /** The session's turns, oldest first. */
  turns: SerializedTurn[];
  /** The session's validated component state, as in {@link A2uiState}. Absent when empty. */
  state?: Record<string, unknown>;
}

/**
 * A {@link SerializedTurn} as the runtime writes it. Only a private session sets `serverTurnId`,
 * and only it exposes the field, as `PrivateSerializedTurn`.
 */
export interface StoredSerializedTurn extends SerializedTurn {
  serverTurnId?: string;
}

/** A {@link SerializedSession} whose turns are {@link StoredSerializedTurn}s. */
export interface StoredSerializedSession extends Omit<SerializedSession, 'turns'> {
  turns: StoredSerializedTurn[];
}

/**
 * Thrown when {@link restoreSession} is given a serialized session whose
 * `version` this client does not support. No session is partially populated
 * when this is thrown.
 */
export class UnsupportedSerializedSessionVersionError extends Error {
  constructor(readonly version: unknown) {
    super(
      `Unsupported serialized-session version: ${String(
        version
      )}. This client supports version ${SERIALIZED_SESSION_VERSION}.`
    );
    this.name = 'UnsupportedSerializedSessionVersionError';
  }
}

/**
 * Thrown when {@link restoreSession} is given a serialized session whose `catalogId` is not the
 * restoring session's: its surfaces carry a catalog ID the session's renderer has no catalog for.
 * No session is partially populated when this is thrown.
 */
export class SerializedSessionCatalogIdMismatchError extends Error {
  constructor(
    readonly serializedCatalogId: unknown,
    readonly catalogId: string
  ) {
    super(
      `Serialized-session catalog ID mismatch: ${String(
        serializedCatalogId
      )}. This session declares ${catalogId}.`
    );
    this.name = 'SerializedSessionCatalogIdMismatchError';
  }
}

/**
 * Serializes a session's runtime store state into a versioned, persistable
 * {@link SerializedSession}.
 *
 * Persists `id`/`input`/`status`/`error`/`reason`/`errorCode`/`httpStatus` and
 * `response.activities` for every turn, `serverTurnId` for turns that have one,
 * `response.agent.{messages,toolCalls}` for turns that have an agent, and session-level
 * `initialization`, `sessionId`/`sessionToken`/`activeTurnId` and `state`, with the `catalogId` the
 * session declares. Never persists the derived `response.surfaces` or renderer stream.
 */
export function serializeSession(
  state: SessionStoreState<StoredTurn>,
  catalogId: string
): StoredSerializedSession {
  const {turns, initialization, activeTurnId, sessionId, sessionToken, state: sessionState} = state;

  const serializedTurns: StoredSerializedTurn[] = turns.map((turn) => {
    const response: SerializedTurnResponse = {
      activities: [...turn.response.activities],
    };

    if (turn.response.agent) {
      response.agent = {
        messages: [...turn.response.agent.messages],
        toolCalls: [...turn.response.agent.toolCalls],
      };
    }

    return {
      id: turn.id,
      input: {...turn.input},
      status: turn.status,
      ...runOutcome(turn),
      ...(turn.serverTurnId !== undefined && {serverTurnId: turn.serverTurnId}),
      response,
    };
  });

  const session: StoredSerializedSession = {
    version: SERIALIZED_SESSION_VERSION,
    catalogId,
    turns: serializedTurns,
  };
  if (sessionId !== undefined) {
    session.sessionId = sessionId;
  }
  if (sessionToken !== undefined) {
    session.sessionToken = sessionToken;
  }
  if (activeTurnId !== undefined) {
    session.activeTurnId = activeTurnId;
  }
  if (initialization !== undefined) {
    session.initialization = {
      activities: [...initialization.activities],
      status: initialization.status,
      ...runOutcome(initialization),
    };
  }
  if (sessionState !== undefined && Object.keys(sessionState).length > 0) {
    session.state = {...sessionState};
  }
  return session;
}

/**
 * Restores a runtime store state from a versioned {@link SerializedSession}.
 *
 * Rejects an unsupported `version` (throwing
 * {@link UnsupportedSerializedSessionVersionError}), then a `catalogId` other than the restoring
 * session's (throwing {@link SerializedSessionCatalogIdMismatchError}), before building any turns,
 * so no session is partially populated. Otherwise reproduces every persisted
 * turn, the initialization and the session's `state`, re-derives `surfaces` and
 * the renderer stream from the persisted `activities`, and downgrades any
 * mid-stream turn or initialization to `error` while preserving what it holds. A turn's
 * `serverTurnId` is restored only with `keepServerTurnIds`.
 */
export function restoreSession(
  serialized: StoredSerializedSession,
  {catalogId, keepServerTurnIds = false}: {catalogId: string; keepServerTurnIds?: boolean}
): SessionStoreState<StoredTurn> {
  if (serialized.version !== SERIALIZED_SESSION_VERSION) {
    throw new UnsupportedSerializedSessionVersionError(serialized.version);
  }
  if (serialized.catalogId !== catalogId) {
    throw new SerializedSessionCatalogIdMismatchError(serialized.catalogId, catalogId);
  }

  const {turns, activeTurnId, sessionId, sessionToken} = serialized;

  const restoredTurns: StoredTurn[] = turns.map((turn) => {
    const response: Turn['response'] = {
      activities: [...turn.response.activities],
      surfaces: deriveSurfaces(turn.response.activities),
    };
    if (turn.response.agent) {
      response.agent = {
        messages: [...turn.response.agent.messages],
        toolCalls: [...turn.response.agent.toolCalls],
      };
    }

    // A turn persisted mid-stream cannot resume; downgrade to error while
    // preserving the partial response exactly as persisted.
    return {
      id: turn.id,
      input: {...turn.input},
      response,
      ...(turn.status === 'streaming'
        ? STREAM_INTERRUPTED
        : {status: turn.status, ...runOutcome(turn)}),
      ...(keepServerTurnIds &&
        turn.serverTurnId !== undefined && {serverTurnId: turn.serverTurnId}),
    };
  });

  const initialization =
    serialized.initialization && restoreInitialization(serialized.initialization);

  const state: SessionStoreState<StoredTurn> = {
    turns: restoredTurns,
    state: serialized.state ? {...serialized.state} : {},
    rendererStream: deriveRendererStream({turns: restoredTurns, initialization}),
  };
  if (initialization !== undefined) {
    state.initialization = initialization;
  }
  if (activeTurnId !== undefined) {
    state.activeTurnId = activeTurnId;
  }
  if (sessionId !== undefined) {
    state.sessionId = sessionId;
  }
  if (sessionToken !== undefined) {
    state.sessionToken = sessionToken;
  }
  return state;
}

function restoreInitialization(initialization: SerializedInitialization): SessionInitialization {
  const activities = [...initialization.activities];
  if (initialization.status === 'streaming') {
    return {activities, ...STREAM_INTERRUPTED};
  }
  return {activities, status: initialization.status, ...runOutcome(initialization)};
}

function deriveRendererStream(runs: SessionRuns): RendererStream {
  let stream = EMPTY_RENDERER_STREAM;
  for (const activity of sessionActivities(runs)) {
    const messages = activity.kind === SURFACE_ACTIVITY_KIND ? activity.payload['messages'] : null;
    if (Array.isArray(messages)) {
      stream = appendToRendererStream(stream, messages);
    }
  }
  return stream;
}
