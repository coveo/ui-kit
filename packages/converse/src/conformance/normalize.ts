import type {Session} from '@/src/session/create-session.js';
import type {SerializedSession} from '@/src/session/serialize.js';
import type {Json, JsonObject, SnapshotField} from './scenario.js';

/**
 * Replaces the ids the session generates (turn ids) with `$turn1`, `$turn2`, … in the order the
 * runner first meets them, and maps them back for steps such as `retry`. An id the session did not
 * generate, such as one a restored blob carries, is kept as is.
 */
export class IdPlaceholders {
  private readonly generated = new Set<string>();
  private readonly toPlaceholder = new Map<string, string>();
  private readonly toId = new Map<string, string>();

  /** Records an id the session generated. */
  generatedId(id: string): void {
    this.generated.add(id);
  }

  placeholder(id: string): string {
    if (!this.generated.has(id)) {
      return id;
    }
    let placeholder = this.toPlaceholder.get(id);
    if (!placeholder) {
      placeholder = `$turn${this.toPlaceholder.size + 1}`;
      this.toPlaceholder.set(id, placeholder);
      this.toId.set(placeholder, id);
    }
    return placeholder;
  }

  resolve(value: string): string {
    return this.toId.get(value) ?? value;
  }
}

/** Drops `undefined` members and returns plain JSON, as a scenario file holds it. */
function toJson(value: unknown): Json {
  return value === undefined ? null : (JSON.parse(JSON.stringify(value)) as Json);
}

function withoutKey(value: unknown, key: string): JsonObject {
  const {[key]: _dropped, ...rest} = value as Record<string, unknown>;
  return toJson(rest) as JsonObject;
}

function normalizeRun<T extends {id?: string; error?: string}>(
  run: T,
  ids: IdPlaceholders
): JsonObject {
  const normalized = withoutKey(run, 'error');
  if (typeof run.id === 'string') {
    normalized.id = ids.placeholder(run.id);
  }
  return normalized;
}

/**
 * The language-neutral projection of a session (README, "The normalized snapshot"): every field of
 * `getSnapshot()` plus the session keys, with generated ids replaced, error messages dropped, and
 * absent optional values left out (or `null` at the top level).
 */
export function normalizeSnapshot(
  session: Session,
  ids: IdPlaceholders
): Record<SnapshotField, Json> {
  const snapshot = session.getSnapshot();
  const request = snapshot.request;
  return {
    sessionId: session.sessionId ?? null,
    sessionToken: session.sessionToken ?? null,
    initialization: snapshot.initialization ? normalizeRun(snapshot.initialization, ids) : null,
    turns: snapshot.turns.map((turn) => {
      const normalized = normalizeRun(turn, ids);
      // A turn object may carry a private `serverTurnId`; the public projection never does.
      delete normalized.serverTurnId;
      return normalized;
    }),
    surfaces: toJson(snapshot.surfaces),
    a2uiMessages: toJson(snapshot.a2uiMessages),
    state: toJson(snapshot.state),
    request:
      request === undefined
        ? null
        : toJson(
            'turnId' in request && request.turnId !== undefined
              ? {...request, turnId: ids.placeholder(request.turnId)}
              : request
          ),
    actionError: snapshot.actionError ? withoutKey(snapshot.actionError, 'message') : null,
    concurrentRequests: toJson(snapshot.concurrentRequests),
    concurrentFailures: snapshot.concurrentFailures.map((failure) =>
      withoutKey(failure, 'message')
    ),
  };
}

/** The serialized blob with generated ids replaced and error messages dropped. */
export function normalizeSerialized(blob: SerializedSession, ids: IdPlaceholders): JsonObject {
  const normalized = toJson(blob) as JsonObject;
  normalized.turns = blob.turns.map((turn) => normalizeRun(turn, ids));
  if (blob.initialization) {
    normalized.initialization = normalizeRun(blob.initialization, ids);
  }
  if (blob.activeTurnId !== undefined) {
    normalized.activeTurnId = ids.placeholder(blob.activeTurnId);
  }
  return normalized;
}
