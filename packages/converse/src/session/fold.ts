import type {NormalizedStreamEvent} from '@/src/internal/api/protocol/stream-types.js';
import {getActivityMetadata} from '@/src/internal/api/protocol/activity-metadata.js';
import {devWarn} from '@/src/internal/utils/dev-warn.js';
import {announcementReader} from './announced-actions.js';
import type {
  Activity,
  DiscoveredSurface,
  StoredTurn,
  SessionInitialization,
  ToolCall,
  Turn,
  TurnAgent,
  TurnInput,
  TurnResponse,
} from './types.js';

function emptyResponse(): TurnResponse {
  return {activities: [], surfaces: []};
}

function cloneResponse(response: TurnResponse): TurnResponse {
  const next: TurnResponse = {
    activities: [...response.activities],
    surfaces: [...response.surfaces],
  };
  if (response.agent) {
    next.agent = {
      messages: [...response.agent.messages],
      toolCalls: [...response.agent.toolCalls],
    };
  }
  return next;
}

function cloneTurn(turn: StoredTurn): StoredTurn {
  return {
    id: turn.id,
    input: {...turn.input},
    response: cloneResponse(turn.response),
    status: turn.status,
    ...runOutcome(turn),
    ...(turn.serverTurnId !== undefined && {serverTurnId: turn.serverTurnId}),
  };
}

/** What the fold does beyond the public `Turn`. */
export interface FoldOptions {
  keepServerTurnId?: boolean;
}

function ensureAgent(response: TurnResponse): TurnAgent {
  if (!response.agent) {
    response.agent = {messages: [], toolCalls: []};
  }
  return response.agent;
}

/**
 * The pure event fold: maps a single SSE activity into the active turn's
 * response, returning a new turn without mutating the input.
 *
 * This is the single place a {@link TurnResponse} is constructed from the
 * stream.
 *
 * The fold is pure: `(previousTurn, activity) → nextTurn`; folding the same
 * activity sequence twice yields deeply-equal turns. The session's surfaces, renderer stream and
 * component state span every turn, so the session derives them from all the turns' activities
 * (ADR-018), not the fold.
 *
 * With `keepServerTurnId`, a `RUN_STARTED` sets the turn's `serverTurnId` from the gateway's
 * `turnId`; only a private session asks for it.
 */
export function foldActivity(
  previousTurn: StoredTurn,
  activity: NormalizedStreamEvent,
  {keepServerTurnId = false}: FoldOptions = {}
): StoredTurn {
  const turn = cloneTurn(previousTurn);
  const response = turn.response;

  switch (activity.type) {
    case 'TEXT_MESSAGE_START': {
      const agent = ensureAgent(response);
      agent.messages = [
        ...agent.messages,
        {content: '', role: (activity as {role?: string}).role ?? 'assistant'},
      ];
      return turn;
    }

    case 'TEXT_MESSAGE_CONTENT': {
      const agent = ensureAgent(response);
      const delta = (activity as {delta: string}).delta;
      if (agent.messages.length > 0) {
        const messages = [...agent.messages];
        const last = messages[messages.length - 1];
        messages[messages.length - 1] = {...last, content: last.content + delta};
        agent.messages = messages;
      }
      return turn;
    }

    case 'TEXT_MESSAGE_END': {
      return turn;
    }

    case 'TOOL_CALL_START': {
      const agent = ensureAgent(response);
      const {toolCallId, toolCallName} = activity as {toolCallId: string; toolCallName: string};
      agent.toolCalls = [
        ...agent.toolCalls,
        {id: toolCallId, name: toolCallName, args: '', status: 'calling'},
      ];
      return turn;
    }

    case 'TOOL_CALL_ARGS': {
      const agent = ensureAgent(response);
      const {toolCallId, delta} = activity as {toolCallId: string; delta: string};
      agent.toolCalls = mapToolCall(agent.toolCalls, toolCallId, (toolCall) => ({
        ...toolCall,
        args: toolCall.args + delta,
      }));
      return turn;
    }

    case 'TOOL_CALL_END': {
      return turn;
    }

    case 'TOOL_CALL_RESULT': {
      const agent = ensureAgent(response);
      const {toolCallId, content} = activity as {toolCallId: string; content: string};
      agent.toolCalls = mapToolCall(agent.toolCalls, toolCallId, (toolCall) => ({
        ...toolCall,
        result: content,
        status: 'completed',
      }));
      return turn;
    }

    case 'ACTIVITY_SNAPSHOT': {
      const content = (activity as {content: unknown}).content as Record<string, unknown>;
      const metadata = getActivityMetadata(activity);
      const eventMetadata = (activity as {metadata?: unknown}).metadata;
      const nextActivity: Activity = {
        id: (activity as {messageId?: string}).messageId ?? '',
        kind: (activity as {activityType?: string}).activityType ?? '',
        payload: content,
        replace: metadata.replace ?? false,
        ...(eventMetadata && typeof eventMetadata === 'object' && !Array.isArray(eventMetadata)
          ? {metadata: eventMetadata as Record<string, unknown>}
          : {}),
      };

      // A replace snapshot merges onto the same-`messageId` activity in place (see
      // mergeActivityPayload); a distinct or non-replace snapshot appends.
      const existingIndex =
        nextActivity.replace && nextActivity.id
          ? response.activities.findIndex((existing) => existing.id === nextActivity.id)
          : -1;
      if (nextActivity.kind === SURFACE_ACTIVITY_KIND) {
        warnSurfaceSpecErrors(
          response.surfaces,
          existingIndex === -1 ? undefined : response.activities[existingIndex].payload,
          content
        );
      }
      if (existingIndex === -1) {
        response.activities = [...response.activities, nextActivity];
      } else {
        const previous = response.activities[existingIndex];
        const metadata = mergeActivityMetadata(previous.metadata, nextActivity.metadata);
        const merged: Activity = {
          ...nextActivity,
          payload: mergeActivityPayload(previous.payload, nextActivity.payload),
          ...(metadata && {metadata}),
        };
        response.activities = response.activities.map((existing, index) =>
          index === existingIndex ? merged : existing
        );
      }

      // Surfaces are a derived projection of `activities`: re-derive from the
      // full activity list so `response.surfaces` always agrees with a fresh
      // derivation off `response.activities`.
      response.surfaces = deriveSurfaces(response.activities);
      return turn;
    }

    case 'RUN_FINISHED': {
      turn.status = 'complete';
      return turn;
    }

    case 'turn_complete': {
      turn.status = 'complete';
      return turn;
    }

    case 'RUN_ERROR': {
      const {message, code} = activity as {message?: string; code?: unknown};
      turn.status = 'error';
      turn.error = message || 'An error occurred during the turn.';
      turn.reason = 'failed';
      if (typeof code === 'string' && code) {
        turn.errorCode = code;
      }
      return turn;
    }

    case 'RUN_STARTED': {
      // A named SSE frame skips the parser's check, so the type is checked here too.
      const {turnId} = activity as {turnId?: unknown};
      if (keepServerTurnId && typeof turnId === 'string' && turnId) {
        turn.serverTurnId = turnId;
      }
      return turn;
    }

    case 'CUSTOM':
    case 'turn_started': {
      return turn;
    }

    default:
      return foldUnknown(turn, activity);
  }
}

/**
 * Merges a superseding snapshot's AG-UI `metadata` onto the one it replaces, as its payload is: an
 * entry `next` sets wins, one level deep, and the entries it leaves out carry forward. An
 * incremental snapshot that does not repeat a surface's turn-opening announcement keeps it, and
 * one that sends it malformed leaves the earlier announcement as it is (ADR-019).
 */
function mergeActivityMetadata(
  previous: Record<string, unknown> | undefined,
  next: Record<string, unknown> | undefined
): Record<string, unknown> | undefined {
  if (!previous || !next) {
    return next ?? previous;
  }
  const merged: Record<string, unknown> = {...previous};
  for (const [key, value] of Object.entries(next)) {
    const prior = merged[key];
    merged[key] = isRecord(prior) ? mergeMetadataEntry(key, prior, value) : value;
  }
  return merged;
}

/**
 * Merges one metadata entry onto the earlier record. An announcement, such as `turnOpeningActions`,
 * merges by surface and takes only the surfaces whose entry its reader accepts, and keeps the
 * earlier record when `next` sends no record; any other entry is replaced unless both are records.
 */
function mergeMetadataEntry(key: string, prior: Record<string, unknown>, next: unknown): unknown {
  const read = announcementReader(key);
  if (!read) {
    return isRecord(next) ? {...prior, ...next} : next;
  }
  if (!isRecord(next)) {
    return prior;
  }
  const wellFormed = Object.entries(next).filter(([, entry]) => read(entry) !== undefined);
  return {...prior, ...Object.fromEntries(wellFormed)};
}

/**
 * Merges a superseding snapshot onto the one it replaces so an incremental snapshot (only the
 * slices that changed that turn) does not drop slices an earlier same-`messageId` snapshot wrote.
 * `next` wins per slice; unmentioned prior slices carry forward, except those of a surface `next`
 * creates or deletes, whose earlier topology and data model it ends. Carried writes replay before
 * `next`'s messages, so a newer write that overlaps an older one at another path (a whole-model
 * write over a carried `/isLoading`, or the reverse) still wins.
 */
function mergeActivityPayload(
  previous: Record<string, unknown>,
  next: Record<string, unknown>
): Record<string, unknown> {
  const nextMessages = next['messages'];
  const previousMessages = previous['messages'];
  if (!Array.isArray(nextMessages) || !Array.isArray(previousMessages)) {
    return next;
  }

  const nextSlices = new Set<string>();
  const restartedSurfaceIds = new Set<string>();
  let nextHasComponents = false;
  for (const message of nextMessages) {
    const lifecycleSurfaceId = surfaceLifecycleId(message);
    if (lifecycleSurfaceId !== null) {
      restartedSurfaceIds.add(lifecycleSurfaceId);
    }
    const slice = updateDataModelSlice(message);
    if (slice !== null) {
      nextSlices.add(slice);
    }
    if (isUpdateComponents(message)) {
      nextHasComponents = true;
    }
  }

  // Gateway topology is a whole-surface re-projection (never a per-node delta), so last one wins.
  const priorComponents = latestUpdateComponents(previousMessages);
  const carriedComponents =
    nextHasComponents ||
    priorComponents === null ||
    restartedSurfaceIds.has(operationSurfaceId(priorComponents, 'updateComponents') ?? '')
      ? []
      : [priorComponents];

  const carriedForward = previousMessages.filter((message) => {
    const slice = updateDataModelSlice(message);
    return (
      slice !== null &&
      !nextSlices.has(slice) &&
      !restartedSurfaceIds.has(operationSurfaceId(message, 'updateDataModel') ?? '')
    );
  });

  return {...next, messages: [...carriedComponents, ...carriedForward, ...nextMessages]};
}

/** The surface id an operation of `message` targets, or null when it is not that operation. */
function operationSurfaceId(message: unknown, operation: string): string | null {
  if (!isRecord(message)) {
    return null;
  }
  const body = message[operation];
  return isRecord(body) && typeof body['surfaceId'] === 'string' ? body['surfaceId'] : null;
}

/** The surface a `createSurface` or `deleteSurface` message starts or ends, or null. */
function surfaceLifecycleId(message: unknown): string | null {
  return (
    operationSurfaceId(message, 'createSurface') ?? operationSurfaceId(message, 'deleteSurface')
  );
}

function isUpdateComponents(message: unknown): boolean {
  return isRecord(message) && isRecord(message['updateComponents']);
}

function latestUpdateComponents(messages: readonly unknown[]): unknown {
  for (let index = messages.length - 1; index >= 0; index -= 1) {
    if (isUpdateComponents(messages[index])) {
      return messages[index];
    }
  }
  return null;
}

/**
 * A slice key for an updateDataModel op, or null when the message isn't one. Keyed by
 * `(surfaceId, path)`, not path alone: state is per-surface, so two surfaces can share a path.
 * A missing path, `""` and `"/"` all write the whole data model, so they share the root key `""`.
 */
function updateDataModelSlice(message: unknown): string | null {
  if (!isRecord(message)) {
    return null;
  }
  const updateDataModel = message['updateDataModel'];
  if (!isRecord(updateDataModel)) {
    return null;
  }
  const surfaceId = updateDataModel['surfaceId'];
  const rawPath = updateDataModel['path'];
  const path = rawPath === undefined || rawPath === '/' ? '' : rawPath;
  if (typeof surfaceId !== 'string' || typeof path !== 'string') {
    return null;
  }
  return `${surfaceId}\u0000${path}`;
}

function mapToolCall(
  toolCalls: ToolCall[],
  toolCallId: string,
  update: (toolCall: ToolCall) => ToolCall
): ToolCall[] {
  return toolCalls.map((toolCall) => (toolCall.id === toolCallId ? update(toolCall) : toolCall));
}

function foldUnknown(turn: Turn, activity: NormalizedStreamEvent): Turn {
  const raw = activity as unknown as Record<string, unknown>;
  if (raw.type === 'error') {
    const errorObj = raw.error;
    turn.status = 'error';
    turn.error =
      typeof errorObj === 'object' && errorObj !== null && 'message' in errorObj
        ? String((errorObj as {message: unknown}).message)
        : 'A gateway error occurred.';
    turn.reason = 'failed';
    return turn;
  }
  return turn;
}

/**
 * Creates the initial turn for an input, before any activity is folded.
 */
export function createTurn(id: string, input: TurnInput): Turn {
  return {id, input, response: emptyResponse(), status: 'streaming'};
}

/**
 * Folds one streamed event into the session's initialization, as {@link foldActivity} folds it into
 * a turn. The initialization keeps only its activities and status: agent messages and tool calls
 * have no transcript to appear in.
 */
export function foldInitialization(
  initialization: SessionInitialization,
  activity: NormalizedStreamEvent
): SessionInitialization {
  const folded = foldActivity(
    {
      id: '',
      input: {},
      response: {
        activities: initialization.activities,
        surfaces: deriveSurfaces(initialization.activities),
      },
      status: initialization.status,
      ...runOutcome(initialization),
    },
    activity
  );
  return {
    activities: folded.response.activities,
    status: folded.status,
    ...runOutcome(folded),
  };
}

/** The `error`, `reason`, `errorCode` and `httpStatus` a run carries, without the keys it lacks. */
export function runOutcome(
  run: Pick<Turn, 'error' | 'reason' | 'errorCode' | 'httpStatus'>
): Pick<Turn, 'error' | 'reason' | 'errorCode' | 'httpStatus'> {
  return {
    ...(run.error === undefined ? {} : {error: run.error}),
    ...(run.reason === undefined ? {} : {reason: run.reason}),
    ...(run.errorCode === undefined ? {} : {errorCode: run.errorCode}),
    ...(run.httpStatus === undefined ? {} : {httpStatus: run.httpStatus}),
  };
}

/**
 * Folds an entire activity sequence over an initial turn. Convenience wrapper
 * used by determinism checks and the session runtime.
 */
export function foldActivities(
  initialTurn: Turn,
  activities: NormalizedStreamEvent[],
  options?: FoldOptions
): StoredTurn {
  return activities.reduce<StoredTurn>(
    (turn, activity) => foldActivity(turn, activity, options),
    initialTurn
  );
}

/**
 * Surface derivation — RECORDED INTERIM DEBT (ADR-015).
 *
 * This block is the SINGLE location in the
 * package that walks a raw A2-UI activity payload (`activity.payload.messages`
 * → `createSurface` → find the canonical `root` node in `components` → read the
 * root node's top-level `component` discriminant; `deleteSurface` and the
 * `isLoading` data-model flag drive the surface lifecycle). It persists until
 * server-surfaced typed routing lands (ADR-015 Option C, a separate future
 * ADR). No consumer — sample or internal `dispatchAction` — may walk activities;
 * they read the typed `response.surfaces` projection.
 *
 * `surfaces` is a derived projection of `activities`, never an independent
 * source of truth: it is re-derived here from the full activity list so
 * dropping it and recomputing from `response.activities` yields a deeply-equal
 * list.
 */

/**
 * The A2-UI v1.0 canonical surface root node id. `createSurface` implicitly mounts the reserved
 * `Surface` container with `child: "root"`, so the surface's root is the node whose `id` is this
 * value. The envelope carries no `rootId`.
 */
const ROOT_COMPONENT_ID = 'root';

/** The AG-UI `activityType` of a snapshot that carries A2-UI surface messages. */
export const SURFACE_ACTIVITY_KIND = 'a2ui-surface';

/** The catalog-declared data-model flag marking a surface as a loading placeholder. */
const LOADING_FLAG = 'isLoading';

/**
 * Derives the ordered list of surfaces borne by a turn's activities. Every
 * entry carries a non-empty `surfaceId` and a non-empty `rootComponentType`;
 * turns with no surface-bearing activities yield an empty list. A `createSurface`
 * without a `catalogId` is kept: from A2-UI v1.0 the default catalog is optional, and each
 * component of such a surface names its own.
 *
 * Messages are applied in stream order, following the A2-UI surface lifecycle:
 * `deleteSurface` removes a surface, and `isLoading` tracks the surface's
 * effective data model — its `createSurface.dataModel`, then any
 * `updateDataModel` written at `/` (or with no or an empty path) or at `/isLoading`. The flag is
 * the data model's root `isLoading` key.
 */
export function deriveSurfaces(activities: Activity[]): DiscoveredSurface[] {
  const surfaces = new Map<string, DiscoveredSurface>();

  for (const activity of activities) {
    if (activity.kind !== SURFACE_ACTIVITY_KIND) {
      continue;
    }

    const messages = activity.payload['messages'];
    if (!Array.isArray(messages)) {
      continue;
    }

    for (const message of messages) {
      applySurfaceMessage(surfaces, message);
    }
  }

  return [...surfaces.values()];
}

function applySurfaceMessage(surfaces: Map<string, DiscoveredSurface>, message: unknown): void {
  if (!isRecord(message)) {
    return;
  }

  const surface = readSurface(message);
  if (surface !== null) {
    // A (re-)created surface is the newest one the agent drew, so it moves to the end rather than
    // keeping the position of the surface it replaces.
    surfaces.delete(surface.surfaceId);
    surfaces.set(surface.surfaceId, surface);
    return;
  }

  const deleteSurface = message['deleteSurface'];
  if (isRecord(deleteSurface) && typeof deleteSurface['surfaceId'] === 'string') {
    surfaces.delete(deleteSurface['surfaceId']);
    return;
  }

  const updateDataModel = message['updateDataModel'];
  if (!isRecord(updateDataModel) || typeof updateDataModel['surfaceId'] !== 'string') {
    return;
  }
  const existing = surfaces.get(updateDataModel['surfaceId']);
  const isLoading = readLoadingUpdate(updateDataModel['path'], updateDataModel['value']);
  if (existing !== undefined && isLoading !== undefined) {
    surfaces.set(existing.surfaceId, {...existing, isLoading});
  }
}

/**
 * Reads the loading flag an `updateDataModel` writes, or `undefined` when the write leaves it
 * untouched. Only a whole-model write (`/` or no path) and a direct `/isLoading` write reach it.
 */
function readLoadingUpdate(path: unknown, value: unknown): boolean | undefined {
  if (path === undefined || path === '' || path === '/') {
    return isRecord(value) && value[LOADING_FLAG] === true;
  }
  if (path === `/${LOADING_FLAG}`) {
    return value === true;
  }
  return undefined;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

/**
 * Reads a single `createSurface` message into a {@link DiscoveredSurface},
 * resolving the root component type from the canonical `root` node in
 * `createSurface.components` (the A2-UI v1.0 node with `id: "root"`) and reading its
 * top-level `component` discriminant (PascalCase). Returns null when the message is not
 * a well-formed surface (missing surfaceId, no `root` component, or no root `component`
 * discriminant).
 */
function readSurface(message: unknown): DiscoveredSurface | null {
  if (!isRecord(message)) {
    return null;
  }

  const createSurface = message['createSurface'];
  if (!isRecord(createSurface)) {
    return null;
  }

  const surfaceId = createSurface['surfaceId'];
  if (typeof surfaceId !== 'string' || surfaceId.length === 0) {
    return null;
  }

  const components = createSurface['components'];
  if (!Array.isArray(components)) {
    return null;
  }

  // A2-UI v1.0: the surface's root is the canonical node with `id: "root"` mounted under the
  // implicit `Surface` container. The `createSurface` envelope carries no `rootId`.
  const rootComponent = components.find(
    (comp) => isRecord(comp) && comp['id'] === ROOT_COMPONENT_ID
  );
  if (!isRecord(rootComponent)) {
    return null;
  }

  const rootComponentType = rootComponent['component'];
  if (typeof rootComponentType !== 'string' || rootComponentType.length === 0) {
    return null;
  }

  const dataModel = createSurface['dataModel'];
  const isLoading = isRecord(dataModel) && readInlineLoadingFlag(dataModel);

  return {surfaceId, rootComponentType, isLoading};
}

/**
 * Warns, during development, about an A2-UI spec error in the `createSurface` messages of an
 * incoming surface snapshot: a surface created again while it still exists, which `surfaces`
 * collapses and the renderer stream turns into a replacement. Only the incoming snapshot is
 * checked, so each error is reported once rather than on every re-derivation. A replace snapshot
 * may re-send the `createSurface` of the activity it supersedes.
 */
function warnSurfaceSpecErrors(
  liveSurfaces: readonly DiscoveredSurface[],
  supersededPayload: Record<string, unknown> | undefined,
  payload: Record<string, unknown>
): void {
  const messages = payload['messages'];
  if (!Array.isArray(messages)) {
    return;
  }
  const liveIds = new Set(liveSurfaces.map((surface) => surface.surfaceId));
  const supersededMessages = supersededPayload?.['messages'];
  if (Array.isArray(supersededMessages)) {
    for (const message of supersededMessages) {
      const surfaceId = operationSurfaceId(message, 'createSurface');
      if (surfaceId !== null) {
        liveIds.delete(surfaceId);
      }
    }
  }
  for (const message of messages) {
    const deletedId = operationSurfaceId(message, 'deleteSurface');
    if (deletedId !== null) {
      liveIds.delete(deletedId);
      continue;
    }
    const surfaceId = operationSurfaceId(message, 'createSurface');
    if (surfaceId === null) {
      continue;
    }
    if (liveIds.has(surfaceId)) {
      devWarn(
        `createSurface "${surfaceId}" re-creates a surface that still exists without a deleteSurface (an A2-UI spec error).`
      );
    }
    liveIds.add(surfaceId);
  }
}

/**
 * Reads the loading flag an inline `createSurface.dataModel` seeds, at its root `isLoading` key. A
 * key such as `/isLoading` is a literal key in an A2-UI 1.0 data model, not a JSON Pointer, so the
 * renderer never reads it as the flag, and neither does the session.
 */
function readInlineLoadingFlag(dataModel: Record<string, unknown>): boolean {
  return dataModel[LOADING_FLAG] === true;
}
