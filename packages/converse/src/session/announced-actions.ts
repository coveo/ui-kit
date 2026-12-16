/**
 * Concurrent actions announced by the producer (ADR-020).
 *
 * A producer announces, in the AG-UI `metadata` of a surface snapshot, the actions of each surface
 * it answers beside the turn, each with how long it allows an answer to be reused, if at all:
 *
 * ```json
 * {
 *   "metadata": {
 *     "concurrentActions": {"<surfaceId>": {"fetchInstantProducts": {"cache": {"ttlMs": 60000}}}}
 *   }
 * }
 * ```
 *
 * A producer announces an action that only logs, such as a product click, with `"logOnly": true`
 * (ADR-021); a `cache` beside it is ignored, even a malformed one.
 *
 * They are read as turn-opening actions are (ADR-019): the latest announcement for a surface wins,
 * an empty entry revokes it, and an announcement that does not have this shape is ignored.
 */

import type {Activity} from './types.js';

export interface CachePolicy {
  ttlMs: number;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** The latest well-formed entry for `surfaceId` under the metadata `key`. */
export function latestAnnouncement<T>(
  activities: readonly Activity[],
  key: string,
  surfaceId: string,
  read: (entry: unknown) => T | undefined
): T | undefined {
  let announced: T | undefined;
  for (const activity of activities) {
    const announcements = activity.metadata?.[key];
    if (isRecord(announcements) && surfaceId in announcements) {
      announced = read(announcements[surfaceId]) ?? announced;
    }
  }
  return announced;
}

export function readActionNames(entry: unknown): readonly string[] | undefined {
  return Array.isArray(entry) && entry.every((name) => typeof name === 'string')
    ? entry
    : undefined;
}

export interface ConcurrentAction {
  /** Absent when the action is not cached, and always when it is log-only. */
  cache?: CachePolicy;
  /** `true` when the action only logs (ADR-021). */
  logOnly?: true;
}

function isCachePolicy(policy: unknown): policy is CachePolicy {
  // `Number.isFinite` refuses anything that is no number.
  return isRecord(policy) && Number.isFinite(policy['ttlMs']) && (policy['ttlMs'] as number) > 0;
}

function isConcurrentActionEntry(action: unknown): action is Record<string, unknown> {
  return (
    isRecord(action) &&
    (action['logOnly'] === undefined || typeof action['logOnly'] === 'boolean') &&
    // A log-only action ignores its cache (ADR-021), well-formed or not.
    (action['logOnly'] === true || action['cache'] === undefined || isCachePolicy(action['cache']))
  );
}

function toConcurrentAction(action: Record<string, unknown>): ConcurrentAction {
  if (action['logOnly'] === true) {
    return {logOnly: true};
  }
  return action['cache'] === undefined ? {} : {cache: action['cache'] as CachePolicy};
}

function readConcurrentActions(
  entry: unknown
): Readonly<Record<string, ConcurrentAction>> | undefined {
  if (!isRecord(entry) || !Object.values(entry).every(isConcurrentActionEntry)) {
    return undefined;
  }
  return Object.fromEntries(
    Object.entries(entry).map(([name, action]) => [
      name,
      toConcurrentAction(action as Record<string, unknown>),
    ])
  );
}

const ANNOUNCEMENT_READERS: ReadonlyMap<string, (entry: unknown) => unknown> = new Map<
  string,
  (entry: unknown) => unknown
>([
  ['turnOpeningActions', readActionNames],
  ['concurrentActions', readConcurrentActions],
]);

/**
 * The reader of a surface's entry under the metadata `key`, which gives `undefined` for a malformed
 * entry; `undefined` when `key` holds no announcement.
 */
export function announcementReader(key: string): ((entry: unknown) => unknown) | undefined {
  return ANNOUNCEMENT_READERS.get(key);
}

/** `undefined` when the action is not concurrent. */
export function concurrentAction(
  activities: readonly Activity[],
  surfaceId: string,
  name: string
): ConcurrentAction | undefined {
  const actions = latestAnnouncement(
    activities,
    'concurrentActions',
    surfaceId,
    readConcurrentActions
  );
  return actions && Object.hasOwn(actions, name) ? actions[name] : undefined;
}
