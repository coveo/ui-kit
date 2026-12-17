/**
 * Reads the action announcements of a converse stream, compares two sets of them, and sorts the
 * differences into known and unknown ones.
 *
 * An announcement is one action that an `ACTIVITY_SNAPSHOT`'s `metadata.turnOpeningActions` or
 * `metadata.concurrentActions` names for a surface. It is keyed by what doesn't vary between the mock
 * and Agent Gateway: the operation that carries the surface in the snapshot and the set of its
 * component types. Surface ids, text, products and turn ids are left out.
 */

export type AnnouncementKind = 'turnOpeningActions' | 'concurrentActions';

/** The operation that carries the surface in the snapshot, or `none` when the snapshot has none. */
export type SurfaceOperation = 'createSurface' | 'updateComponents' | 'none';

export interface Announcement {
  kind: AnnouncementKind;
  action: string;
  operation: SurfaceOperation;
  /** The component types of the surface in the snapshot, sorted. */
  components: string[];
  /** The announced policy, such as `{"logOnly":true}`. Always `{}` for a turn-opening action. */
  policy: Record<string, unknown>;
}

export interface PolicyDifference {
  key: string;
  mock: Announcement[];
  gateway: Announcement[];
}

export interface StepDifferences {
  onlyMock: Announcement[];
  onlyGateway: Announcement[];
  policies: PolicyDifference[];
}

export type DifferenceType = keyof StepDifferences;

/** An entry of `known-differences.json`. Each field but `reason` and `difference` narrows it. */
export interface KnownDifference {
  reason: string;
  difference: DifferenceType;
  steps?: string[];
  kind?: AnnouncementKind;
  actions?: string[];
  /**
   * The actions it covers by component type: matches when the surface has a component type whose
   * list holds the action.
   */
  actionsByComponent?: Record<string, string[]>;
  /** Matches when the side that announces it, for `onlyMock` or `onlyGateway`, has this policy. */
  policy?: Record<string, unknown>;
}

export interface SortedDifference {
  step: string;
  difference: DifferenceType;
  key: string;
  detail: string;
  known?: KnownDifference;
}

interface SseEvent {
  name: string;
  data: Record<string, unknown>;
}

/**
 * Splits a server-sent event stream into the events it dispatches: those with data, ended by a blank
 * line. Data that isn't a JSON object reads as `{}`, so an error frame with plain-text data still
 * counts.
 */
export function parseSse(raw: string): SseEvent[] {
  const events: SseEvent[] = [];
  // An event is complete only at the blank line that ends it, so the text after the last one, from a
  // stream cut off mid-event, is left out.
  for (const frame of raw.replace(/\r\n/g, '\n').split('\n\n').slice(0, -1)) {
    let name = 'message';
    const dataLines: string[] = [];
    for (const line of frame.split('\n')) {
      if (line.startsWith('event:')) {
        name = line.slice('event:'.length).trim();
      } else if (line.startsWith('data:')) {
        dataLines.push(line.slice('data:'.length).replace(/^ /, ''));
      }
    }
    if (dataLines.length === 0) {
      continue;
    }
    let data: unknown;
    try {
      data = JSON.parse(dataLines.join('\n'));
    } catch {
      data = {};
    }
    events.push({name, data: isRecord(data) ? data : {}});
  }
  return events;
}

/** The session keys the stream issued, from the last event that carries both. */
export function sessionKeysOf(
  events: SseEvent[]
): {conversationSessionId: string; conversationToken: string} | undefined {
  let keys: {conversationSessionId: string; conversationToken: string} | undefined;
  for (const {data} of events) {
    const {conversationSessionId, conversationToken} = data;
    if (typeof conversationSessionId === 'string' && typeof conversationToken === 'string') {
      keys = {conversationSessionId, conversationToken};
    }
  }
  return keys;
}

/** Every announcement of the stream's `ACTIVITY_SNAPSHOT` events. */
export function collectAnnouncements(events: SseEvent[]): Announcement[] {
  const announcements: Announcement[] = [];
  for (const {name, data} of events) {
    if (name !== 'ACTIVITY_SNAPSHOT' && data.type !== 'ACTIVITY_SNAPSHOT') {
      continue;
    }
    const metadata = isRecord(data.metadata) ? data.metadata : {};
    const surfaces = surfacesOf(isRecord(data.content) ? data.content.messages : undefined);
    const surfaceOf = (surfaceId: string) =>
      surfaces.get(surfaceId) ?? {operation: 'none' as const, components: new Set<string>()};

    if (isRecord(metadata.turnOpeningActions)) {
      for (const [surfaceId, actions] of Object.entries(metadata.turnOpeningActions)) {
        const {operation, components} = surfaceOf(surfaceId);
        for (const action of Array.isArray(actions) ? actions : []) {
          if (typeof action === 'string') {
            announcements.push({
              kind: 'turnOpeningActions',
              action,
              operation,
              components: [...components].sort(),
              policy: {},
            });
          }
        }
      }
    }

    if (isRecord(metadata.concurrentActions)) {
      for (const [surfaceId, actions] of Object.entries(metadata.concurrentActions)) {
        const {operation, components} = surfaceOf(surfaceId);
        for (const [action, policy] of Object.entries(isRecord(actions) ? actions : {})) {
          announcements.push({
            kind: 'concurrentActions',
            action,
            operation,
            components: [...components].sort(),
            policy: isRecord(policy) ? policy : {},
          });
        }
      }
    }
  }
  return announcements;
}

/** The operation and component types of every surface the stream's snapshots carry. */
export function collectSurfaces(events: SseEvent[]): Set<string> {
  const keys = new Set<string>();
  for (const {name, data} of events) {
    if (name !== 'ACTIVITY_SNAPSHOT' && data.type !== 'ACTIVITY_SNAPSHOT') {
      continue;
    }
    const content = isRecord(data.content) ? data.content.messages : undefined;
    for (const {operation, components} of surfacesOf(content).values()) {
      keys.add(surfaceKey({operation, components: [...components].sort()}));
    }
  }
  return keys;
}

export function surfaceKey({
  operation,
  components,
}: Pick<Announcement, 'operation' | 'components'>): string {
  return `${operation} [${components.join(', ')}]`;
}

/** What identifies an announcement on both sides: everything but its policy. */
export function announcementKey(announcement: Announcement): string {
  return `${announcement.kind} ${announcement.action} on ${surfaceKey(announcement)}`;
}

export function policyOf({policy}: Announcement): string {
  return canonicalJson(policy);
}

/** The announcements only one side makes, and those both make under different policies. */
export function compareAnnouncements(
  mock: Announcement[],
  gateway: Announcement[]
): StepDifferences {
  const mockByKey = groupByKey(mock);
  const gatewayByKey = groupByKey(gateway);
  const differences: StepDifferences = {onlyMock: [], onlyGateway: [], policies: []};

  for (const [key, announcements] of mockByKey) {
    const other = gatewayByKey.get(key);
    if (!other) {
      differences.onlyMock.push(...uniqueByPolicy(announcements));
    } else if (!samePolicies(announcements, other)) {
      differences.policies.push({
        key,
        mock: uniqueByPolicy(announcements),
        gateway: uniqueByPolicy(other),
      });
    }
  }
  for (const [key, announcements] of gatewayByKey) {
    if (!mockByKey.has(key)) {
      differences.onlyGateway.push(...uniqueByPolicy(announcements));
    }
  }
  return differences;
}

/**
 * Each difference of the step, with the known difference that explains it, if any. An announcement
 * only one side makes is known only when the other side carries the same surface in the step: a
 * side that drew no such surface, such as one whose search failed, differs in more than its
 * announcements.
 */
export function sortDifferences(
  step: string,
  differences: StepDifferences,
  knownDifferences: KnownDifference[],
  surfaces: {mock: Set<string>; gateway: Set<string>}
): SortedDifference[] {
  const sorted: SortedDifference[] = [];
  for (const difference of ['onlyMock', 'onlyGateway'] as const) {
    const otherSurfaces = difference === 'onlyMock' ? surfaces.gateway : surfaces.mock;
    for (const announcement of differences[difference]) {
      sorted.push({
        step,
        difference,
        key: announcementKey(announcement),
        detail: policyOf(announcement),
        known: otherSurfaces.has(surfaceKey(announcement))
          ? knownDifferences.find((known) =>
              matches(known, step, difference, announcement, announcement.policy)
            )
          : undefined,
      });
    }
  }
  for (const policyDifference of differences.policies) {
    const [announcement] = policyDifference.mock;
    sorted.push({
      step,
      difference: 'policies',
      key: policyDifference.key,
      detail: `mock ${policyDifference.mock.map(policyOf).join(' | ')}, gateway ${policyDifference.gateway.map(policyOf).join(' | ')}`,
      known: knownDifferences.find((known) =>
        matches(known, step, 'policies', announcement, undefined)
      ),
    });
  }
  return sorted;
}

function matches(
  known: KnownDifference,
  step: string,
  difference: DifferenceType,
  announcement: Announcement,
  policy: Record<string, unknown> | undefined
): boolean {
  return (
    known.difference === difference &&
    (known.steps === undefined || known.steps.includes(step)) &&
    (known.kind === undefined || known.kind === announcement.kind) &&
    (known.actions === undefined || known.actions.includes(announcement.action)) &&
    (known.actionsByComponent === undefined ||
      announcement.components.some((type) =>
        known.actionsByComponent?.[type]?.includes(announcement.action)
      )) &&
    (known.policy === undefined ||
      (policy !== undefined && canonicalJson(known.policy) === canonicalJson(policy)))
  );
}

/** The operation and component types of each surface the messages create or update. */
function surfacesOf(
  messages: unknown
): Map<string, {operation: SurfaceOperation; components: Set<string>}> {
  const surfaces = new Map<string, {operation: SurfaceOperation; components: Set<string>}>();
  if (!Array.isArray(messages)) {
    return surfaces;
  }
  for (const message of messages) {
    if (!isRecord(message)) {
      continue;
    }
    for (const operation of ['createSurface', 'updateComponents'] as const) {
      const body = message[operation];
      if (!isRecord(body) || typeof body.surfaceId !== 'string') {
        continue;
      }
      const surface = surfaces.get(body.surfaceId) ?? {
        operation,
        components: new Set<string>(),
      };
      if (operation === 'createSurface') {
        surface.operation = 'createSurface';
      }
      for (const node of Array.isArray(body.components) ? body.components : []) {
        if (isRecord(node) && typeof node.component === 'string') {
          surface.components.add(node.component);
        }
      }
      surfaces.set(body.surfaceId, surface);
    }
  }
  return surfaces;
}

function groupByKey(announcements: Announcement[]): Map<string, Announcement[]> {
  const groups = new Map<string, Announcement[]>();
  for (const announcement of announcements) {
    const key = announcementKey(announcement);
    groups.set(key, [...(groups.get(key) ?? []), announcement]);
  }
  return groups;
}

function uniqueByPolicy(announcements: Announcement[]): Announcement[] {
  const byPolicy = new Map<string, Announcement>();
  for (const announcement of announcements) {
    byPolicy.set(policyOf(announcement), byPolicy.get(policyOf(announcement)) ?? announcement);
  }
  return [...byPolicy.values()];
}

function samePolicies(left: Announcement[], right: Announcement[]): boolean {
  const policies = (announcements: Announcement[]) =>
    [...new Set(announcements.map(policyOf))].sort().join('\n');
  return policies(left) === policies(right);
}

function canonicalJson(value: unknown): string {
  return JSON.stringify(value, (_key, item: unknown) =>
    isRecord(item)
      ? Object.fromEntries(Object.entries(item).sort(([a], [b]) => a.localeCompare(b)))
      : item
  );
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}
