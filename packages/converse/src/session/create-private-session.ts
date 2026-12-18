import type {RequestScopeFields} from '@/src/internal/api/unified/unified-endpoint-types.js';
import type {ContractsSchema} from './contracts.js';
import {
  createSessionRuntime,
  type Session,
  type SessionConfig,
  type SessionSnapshot,
} from './create-session.js';
import type {SerializedSession, SerializedTurn} from './serialize.js';
import type {Turn} from './types.js';

/**
 * **For internal Coveo use only.** Not supported for customers; may change without notice.
 *
 * A {@link Turn} of a {@link PrivateSession}, with the id the endpoint gave it.
 */
export interface PrivateTurn extends Turn {
  /**
   * The `turnId` from the `RUN_STARTED` of the request that opened or last retried the turn.
   * Absent until that event arrives, or when the endpoint sent none.
   */
  serverTurnId?: string;
}

/**
 * **For internal Coveo use only.** Not supported for customers; may change without notice.
 *
 * A {@link SerializedTurn} of a {@link PrivateSerializedSession}, with the turn's
 * {@link PrivateTurn.serverTurnId}.
 */
export interface PrivateSerializedTurn extends SerializedTurn {
  /** The turn's {@link PrivateTurn.serverTurnId}, when it has one. */
  serverTurnId?: string;
}

/**
 * **For internal Coveo use only.** Not supported for customers; may change without notice.
 *
 * The session {@link PrivateSession.serialize} returns: a `SerializedSession` whose turns are
 * {@link PrivateSerializedTurn}s. It has the same `version` as a `SerializedSession`, and the
 * public `createSession` restores it without the `serverTurnId`s.
 */
export interface PrivateSerializedSession extends Omit<SerializedSession, 'turns'> {
  /** The session's turns, oldest first. */
  turns: PrivateSerializedTurn[];
}

/**
 * **For internal Coveo use only.** Not supported for customers; may change without notice.
 *
 * The configuration accepted by {@link createPrivateSession}: the public `SessionConfig`,
 * with `agentConfigurationId` and `trackingId` optional. Each id that is set is sent with
 * every converse request; an unset one is left out. The session doesn't validate the ids;
 * the endpoint does. As with `createSession`, the required `navigatorContextProvider`
 * supplies the `language`, `country` and `currency` sent with every request.
 */
export interface PrivateSessionConfig<
  TContracts extends ContractsSchema = ContractsSchema,
> extends Omit<
  SessionConfig<TContracts>,
  'agentConfigurationId' | 'trackingId' | 'sessionToRestore'
> {
  /** The identifier of the configured agent that answers the session, when the endpoint needs one. */
  agentConfigurationId?: string;
  /** The tracking identifier of the experience, when the endpoint needs one. */
  trackingId?: string;
  /**
   * A session returned by {@link PrivateSession.serialize}, to restore when the session is
   * created, as `SessionConfig.sessionToRestore`. Its turns keep their `serverTurnId`.
   */
  sessionToRestore?: PrivateSerializedSession;
}

/**
 * **For internal Coveo use only.** Not supported for customers; may change without notice.
 *
 * The snapshot of a {@link PrivateSession}: a `SessionSnapshot` whose turns are
 * {@link PrivateTurn}s.
 */
export interface PrivateSessionSnapshot extends Omit<SessionSnapshot, 'turns'> {
  /** The turns, as {@link PrivateSession.turns}. */
  readonly turns: readonly PrivateTurn[];
}

/**
 * **For internal Coveo use only.** Not supported for customers; may change without notice.
 *
 * The session {@link createPrivateSession} returns: a `Session` whose turns are
 * {@link PrivateTurn}s, which carry the endpoint's id for each turn.
 */
export interface PrivateSession<TContracts extends ContractsSchema = ContractsSchema> extends Omit<
  Session<TContracts>,
  'turns' | 'getSnapshot' | 'serialize'
> {
  /** The session's turns, as `Session.turns`, with the endpoint's id for each turn. */
  readonly turns: readonly PrivateTurn[];
  /**
   * Returns the session's {@link PrivateSessionSnapshot}, as `Session.getSnapshot`.
   *
   * @returns The current snapshot.
   */
  getSnapshot(): PrivateSessionSnapshot;
  /**
   * Serializes the session, as `Session.serialize`, with each turn's `serverTurnId`.
   *
   * @returns A {@link PrivateSerializedSession} to save and pass back later as
   * {@link PrivateSessionConfig.sessionToRestore}.
   */
  serialize(): PrivateSerializedSession;
}

const REQUEST_SCOPE_KEYS = [
  'agentConfigurationId',
  'trackingId',
] as const satisfies readonly (keyof RequestScopeFields & keyof PrivateSessionConfig)[];

/**
 * **For internal Coveo use only.** Not supported for customers; may change without notice.
 *
 * Creates a session, like the public `createSession`, for a Coveo internal application
 * that calls a private converse endpoint. `agentConfigurationId` and `trackingId` are
 * optional; each one that is set is sent with every converse request (`initialize`,
 * prompts and actions), with the navigator context's locale.
 *
 * @example
 * ```ts
 * import {createPrivateSession} from '@coveo/converse/private';
 *
 * const session = createPrivateSession({
 *   contracts,
 *   catalogId,
 *   organizationId,
 *   accessToken,
 *   endpoint: privateConverseUrl,
 *   trackingId,
 *   sessionId: crypto.randomUUID(),
 *   navigatorContextProvider: () => ({...getNavigatorContext(), language: 'en', country: 'US', currency: 'USD'}),
 * });
 * ```
 */
export function createPrivateSession<TContracts extends ContractsSchema>(
  config: PrivateSessionConfig<TContracts>
): PrivateSession<TContracts> {
  const requestScope: RequestScopeFields = {};
  for (const key of REQUEST_SCOPE_KEYS) {
    if (config[key] !== undefined) {
      requestScope[key] = config[key];
    }
  }
  return createSessionRuntime(config, requestScope, {keepServerTurnIds: true});
}
