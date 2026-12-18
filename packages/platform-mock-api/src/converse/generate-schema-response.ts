import {HttpResponse} from 'msw';
import {RunError, buildStreamingResponse} from './events.js';
import {schemaBundleEvents} from './templates/schema-response-bundle.js';
import {schemaDiscoveryEvents} from './templates/schema-response-discovery.js';
import {schemaFallbackEvents} from './templates/schema-response-fallback.js';
import {schemaComparisonEvents} from './templates/schema-response-comparison.js';
import {schemaProductResearchEvents} from './templates/schema-response-product-research.js';
import {
  INSTANT_PRODUCTS_ID,
  QUERY_SUGGESTIONS_ID,
  buildInstantProductsEvents,
  buildQuerySuggestionsEvents,
  buildRecentQueriesClearedEvents,
  buildRecentQueryRemovedEvents,
  buildSessionShellEvents,
} from './templates/schema-response-session-shell.js';
import {
  SEARCH_SURFACE_ID,
  buildWaterSportsInitialEvents,
  buildWaterSportsActionEvents,
  pageActionRejection,
  productSearchQuery,
  rerunsSearch,
  searchProductsFor,
  sortActionRejection,
} from './templates/schema-response-search.js';
import {
  PROGRESS_BLOCK_ACTIVITY_ID,
  PROGRESS_BLOCK_STATE_ACTIVITY_ID,
  buildConversationResponse,
} from './templates/shared.js';
import type {ConverseEvent} from './events.js';

const DEFAULT_DELAY_MS = 25;

// Per message (five per action response): ~1s, like a local backend, so optimistic updates show.
const ACTION_DELAY_MS = 200;

// Per message (five per suggestions response): ~150ms, about a real querySuggest round trip.
const SUGGESTIONS_DELAY_MS = 30;

// Per message (five per instant_products response): ~400ms, as productSuggest takes at least twice
// as long as querySuggest.
const INSTANT_PRODUCTS_DELAY_MS = 80;

interface SessionKeys {
  conversationSessionId: string;
  conversationToken: string;
}

interface SchemaAction {
  name: string;
  context: Record<string, unknown>;
  surfaceId?: string | null;
  sourceComponentId?: string;
}

function withSessionKeys(events: ConverseEvent[], keys: SessionKeys): ConverseEvent[] {
  return events.map((event) =>
    event.event === 'turn_started' || event.event === 'turn_complete'
      ? {...event, data: {...keys}}
      : event
  );
}

// `buildConversationResponse` builds `turn_started` and `turn_complete` with placeholder session
// keys, and they are the only events of this mock that carry them.
function withoutSessionKeys(events: ConverseEvent[]): ConverseEvent[] {
  return events.map((event) =>
    event.event === 'turn_started' || event.event === 'turn_complete' ? {...event, data: {}} : event
  );
}

function isInitialize(action: SchemaAction): boolean {
  return action.name === 'initialize' && !action.surfaceId && !action.sourceComponentId;
}

interface SchemaPromptMapping {
  prompt: string;
  // A factory so the stateful "water sports" search surface can reset and rebuild its events
  // on every prompt response; static templates simply return their constant.
  buildEvents: (mintSurfaceId?: (surfaceId: string) => string) => ConverseEvent[];
}

const SCHEMA_PROMPT_TEMPLATE_MAP: ReadonlyArray<SchemaPromptMapping> = [
  {
    prompt: 'build a beginner surfing kit with budget, mid-range, and premium options',
    buildEvents: () => schemaBundleEvents,
  },
  {
    prompt: 'water sports',
    buildEvents: (mintSurfaceId) => buildWaterSportsInitialEvents(null, mintSurfaceId),
  },
  {
    prompt: 'water sprots',
    buildEvents: (mintSurfaceId) =>
      buildWaterSportsInitialEvents(
        {originalQuery: 'water sprots', cause: 'correction', canOverride: false},
        mintSurfaceId
      ),
  },
  {
    prompt: 'swim gear',
    buildEvents: (mintSurfaceId) =>
      buildWaterSportsInitialEvents(
        {originalQuery: 'swim gear', cause: 'trigger', canOverride: true},
        mintSurfaceId
      ),
  },
  {
    prompt: 'i like cold-water surfing. compare wetsuits for it',
    buildEvents: () => schemaComparisonEvents,
  },
  {prompt: 'boating safety', buildEvents: () => schemaDiscoveryEvents},
  {
    prompt: 'tell me more about the thermoflex winter wetsuit',
    buildEvents: () => schemaProductResearchEvents,
  },
];

// A surface lives for the whole session, from its creation to its deletion (Converse ADR-018), so
// a producer mints a new surface id for each surface it creates. Each prompt answer suffixes its
// template's surface ids with the prompt's sequence number, so asking twice draws two blocks.
let promptSequence = 0;

function renameSurfaceIds(value: unknown, rename: (surfaceId: string) => string): unknown {
  if (Array.isArray(value)) {
    return value.map((item) => renameSurfaceIds(item, rename));
  }
  if (!value || typeof value !== 'object') {
    return value;
  }
  return Object.fromEntries(
    Object.entries(value).map(([key, entry]) => [
      key,
      key === 'surfaceId' && typeof entry === 'string'
        ? rename(entry)
        : renameSurfaceIds(entry, rename),
    ])
  );
}

function withSurfaceIds(
  events: ConverseEvent[],
  rename: (surfaceId: string) => string
): ConverseEvent[] {
  return events.map((event) =>
    event.event === 'ACTIVITY_SNAPSHOT'
      ? {...event, data: renameSurfaceIds(event.data, rename) as ConverseEvent['data']}
      : event
  );
}

const PROGRESS_BLOCK_ACTIVITY_IDS = [PROGRESS_BLOCK_ACTIVITY_ID, PROGRESS_BLOCK_STATE_ACTIVITY_ID];

// The progress block's two activity ids are per turn, like its surface id (Converse ADR-028), so
// each prompt answer suffixes them the same way.
function withProgressBlockActivityIds(
  events: ConverseEvent[],
  rename: (activityId: string) => string
): ConverseEvent[] {
  return events.map((event) => {
    const {messageId} = event.data as {messageId?: unknown};
    return event.event === 'ACTIVITY_SNAPSHOT' &&
      typeof messageId === 'string' &&
      PROGRESS_BLOCK_ACTIVITY_IDS.includes(messageId)
      ? {...event, data: {...event.data, messageId: rename(messageId)}}
      : event;
  });
}

// Agent Gateway announces, in the AG-UI metadata of a surface snapshot, the actions whose answer it
// gives as a new turn of the conversation (Converse ADR-019): those of a NextActionsBar.
const NEXT_ACTIONS_BAR_TURN_OPENING_ACTIONS = ['selectAction', 'selectSearchOption'];

// Converse ADR-021 has these only logged: answered with an empty run, beside the turn, and announced
// as log-only on each surface whose components dispatch them. Agent Gateway doesn't do it yet; the
// mock does, and the mock-converse-api gateway comparison lists it as a known difference.
const LOG_ONLY_ACTIONS_BY_COMPONENT: Readonly<Record<string, readonly string[]>> = {
  ProductList: ['productClick', 'updateCart'],
  ProductCarousel: ['productClick', 'updateCart'],
  ProductSummary: ['productClick', 'updateCart'],
  ProductResearchCard: ['productClick', 'updateCart', 'documentClick'],
  ComparisonTable: ['documentClick'],
};

const LOG_ONLY_ACTIONS = new Set(Object.values(LOG_ONLY_ACTIONS_BY_COMPONENT).flat());

/** The component types of each surface the messages create or update, by surface id. */
function componentsBySurface(messages: unknown): Map<string, Set<string>> {
  const surfaces = new Map<string, Set<string>>();
  if (!Array.isArray(messages)) {
    return surfaces;
  }
  for (const message of messages) {
    const operation = message?.createSurface ?? message?.updateComponents;
    const components: unknown = operation?.components;
    if (!Array.isArray(components) || typeof operation.surfaceId !== 'string') {
      continue;
    }
    const types = surfaces.get(operation.surfaceId) ?? new Set<string>();
    for (const node of components) {
      if (typeof node?.component === 'string') {
        types.add(node.component);
      }
    }
    surfaces.set(operation.surfaceId, types);
  }
  return surfaces;
}

function logOnlyActionsOf(components: Set<string>): Record<string, {logOnly: true}> {
  const names = [...components].flatMap((type) => LOG_ONLY_ACTIONS_BY_COMPONENT[type] ?? []);
  return Object.fromEntries(names.map((name) => [name, {logOnly: true as const}]));
}

function withActionAnnouncements(events: ConverseEvent[]): ConverseEvent[] {
  return events.map((event) => {
    if (event.event !== 'ACTIVITY_SNAPSHOT') {
      return event;
    }
    const data = event.data as Record<string, unknown>;
    const content = data['content'] as {messages?: unknown} | undefined;
    const surfaces = [...componentsBySurface(content?.messages)];
    const turnOpeningActions = Object.fromEntries(
      surfaces
        .filter(([, components]) => components.has('NextActionsBar'))
        .map(([surfaceId]) => [surfaceId, NEXT_ACTIONS_BAR_TURN_OPENING_ACTIONS])
    );
    const concurrentActions = Object.fromEntries(
      surfaces
        .map(([surfaceId, components]) => [surfaceId, logOnlyActionsOf(components)] as const)
        .filter(([, actions]) => Object.keys(actions).length > 0)
    );
    if (Object.keys(turnOpeningActions).length + Object.keys(concurrentActions).length === 0) {
      return event;
    }
    const metadata = (data['metadata'] as Record<string, unknown> | undefined) ?? {};
    return {
      ...event,
      data: {
        ...data,
        metadata: {
          ...metadata,
          ...(Object.keys(turnOpeningActions).length > 0 && {turnOpeningActions}),
          ...(Object.keys(concurrentActions).length > 0 && {concurrentActions}),
        },
      },
    };
  });
}

// The producer writes an `analyticsRef` on each item it returns (analytics RFC, step 1):
// `base64url('v1').base64url(content)`, where the content holds what the client can't provide, the
// turn that showed the item and its position, counted from 1 across the answer, and, for a related
// document, its permanentid. The content is compact JSON with sorted keys, as agent-smith's encoder
// writes it. Products and their children carry one, and so do the related documents of a
// ProductResearchCard or a ComparisonTable; a child shares its parent's position. Clients send it
// back unchanged and never read it.

function base64url(text: string): string {
  let binary = '';
  for (const byte of new TextEncoder().encode(text)) {
    binary += String.fromCharCode(byte);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function analyticsRef(content: Record<string, unknown>): string {
  const sorted = Object.fromEntries(
    Object.entries(content).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
  );
  return `${base64url('v1')}.${base64url(JSON.stringify(sorted))}`;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isProduct(value: unknown): value is Record<string, unknown> {
  return (
    isRecord(value) &&
    typeof value['permanentid'] === 'string' &&
    typeof value['ec_name'] === 'string'
  );
}

// Agent Gateway mints a turn id for every request, but keeps only a prompt's: it sends it to the
// agent, records it in the turn's analytics event and stamps the turn's surfaces with it. So an
// action's answer carries the turn id of the prompt answer that created its surface. An answer on a
// surface no prompt created, such as the shell's instant products, has no turn to point to and gets
// an id of its own.
const turnIdsBySurface = new Map<string, string>();

function surfaceIdsCreatedBy(events: ConverseEvent[]): string[] {
  return events.flatMap((event) => {
    const messages = (event.data as {content?: {messages?: unknown}} | undefined)?.content
      ?.messages;
    return Array.isArray(messages)
      ? messages.flatMap((message) =>
          typeof message?.createSurface?.surfaceId === 'string'
            ? [message.createSurface.surfaceId as string]
            : []
        )
      : [];
  });
}

function turnIdOfSurface(surfaceId: string | null | undefined): string {
  return (surfaceId && turnIdsBySurface.get(surfaceId)) || crypto.randomUUID();
}

// A paginated list counts its products from the first of its page, as Headless and the analytics
// event schema do: the first product of the second page of 12 is at position 13. The mock shows one
// page at a time, so an answer's pagination state gives the offset of its products.
function paginationOffsetOf(value: unknown): number {
  if (Array.isArray(value)) {
    return value.reduce((offset: number, entry) => offset || paginationOffsetOf(entry), 0);
  }
  if (!isRecord(value)) {
    return 0;
  }
  const {page, pageSize, totalPages} = value;
  if (typeof page === 'number' && typeof pageSize === 'number' && typeof totalPages === 'number') {
    return page * pageSize;
  }
  return Object.values(value).reduce(
    (offset: number, entry) => offset || paginationOffsetOf(entry),
    0
  );
}

function updateDataModelValues(events: ConverseEvent[]): unknown[] {
  return events.flatMap((event) => {
    const messages = (event.data as {content?: {messages?: unknown}} | undefined)?.content
      ?.messages;
    return Array.isArray(messages)
      ? messages.flatMap((message) =>
          isRecord(message) && isRecord(message['updateDataModel'])
            ? [message['updateDataModel']['value']]
            : []
        )
      : [];
  });
}

function withAnalyticsRefs(events: ConverseEvent[], turnId: string): ConverseEvent[] {
  let products = paginationOffsetOf(updateDataModelValues(events));
  let documents = 0;

  function product(value: Record<string, unknown>, position: number): Record<string, unknown> {
    const children = Array.isArray(value['children'])
      ? value['children'].map((child) => (isProduct(child) ? product(child, position) : child))
      : undefined;
    return {
      ...value,
      ...(children && {children}),
      analyticsRef: analyticsRef({turnId, position}),
    };
  }

  // A related document has no permanentid field, so its ref carries it. The mock knows none for its
  // documents: their clickUri stands in for it.
  function relatedDocument(value: unknown): unknown {
    if (!isRecord(value)) {
      return value;
    }
    const permanentid =
      typeof value['clickUri'] === 'string' ? value['clickUri'] : String(value['title']);
    return {...value, analyticsRef: analyticsRef({turnId, position: ++documents, permanentid})};
  }

  function walk(value: unknown): unknown {
    if (Array.isArray(value)) {
      return value.map(walk);
    }
    if (!isRecord(value)) {
      return value;
    }
    if (isProduct(value)) {
      return product(value, ++products);
    }
    return Object.fromEntries(
      Object.entries(value).map(([key, entry]) =>
        key === 'relatedDocuments' && Array.isArray(entry)
          ? [key, entry.map(relatedDocument)]
          : [key, walk(entry)]
      )
    );
  }

  return events.map((event) => {
    if (event.event !== 'ACTIVITY_SNAPSHOT') {
      return event;
    }
    const data = event.data as Record<string, unknown>;
    const content = data['content'] as {messages?: unknown} | undefined;
    if (!Array.isArray(content?.messages)) {
      return event;
    }
    const messages = content.messages.map((message: unknown) =>
      isRecord(message) && isRecord(message['updateDataModel'])
        ? {
            ...message,
            updateDataModel: {
              ...message['updateDataModel'],
              value: walk(message['updateDataModel']['value']),
            },
          }
        : message
    );
    return {...event, data: {...data, content: {...content, messages}}};
  });
}

let logOnlySequence = 0;

/**
 * The answer to a log-only action under Converse ADR-021: an empty run, which writes nothing. Without
 * `session`, it carries no session keys, as the answer to a page action that names no session.
 */
function buildLogOnlyResponse(session?: SessionKeys) {
  const events = buildConversationResponse({
    runId: `schema-log-only-${++logOnlySequence}`,
    middleEvents: [],
    includeInitialStateSnapshot: false,
    includeFinalStateSnapshot: false,
  });
  return buildStreamingResponse(
    session ? withSessionKeys(events, session) : withoutSessionKeys(events),
    {delayBetweenMessages: 0}
  );
}

// The page actions: an app sends the actions of SessionShell from its own pages, with no surface
// (converse-schema ADR-033). Agent Gateway only logs them, as it does a log-only action.
const PAGE_ACTIONS = new Set(['productView', 'updateCart', 'purchase']);

function isPageAction(action: SchemaAction): boolean {
  return !action.surfaceId && PAGE_ACTIONS.has(action.name);
}

function isLogOnlyAction(action: SchemaAction): boolean {
  return LOG_ONLY_ACTIONS.has(action.name) || isPageAction(action);
}

// Agent Gateway answers these beside the turn (Converse ADR-022): they take no turn slot and save
// nothing, so it announces them as concurrent on the shell, with how long their answers are cached.
// Suggestions read the session's recent queries, which change with every search, so they are not
// cached (Converse ADR-024).
const SHELL_CONCURRENT_ACTIONS: Record<string, {cache?: {ttlMs: number}}> = {
  fetchInstantProducts: {cache: {ttlMs: 60_000}},
  fetchSuggestions: {},
};

function withShellAnnouncements(events: ConverseEvent[], shellSurfaceId: string): ConverseEvent[] {
  return events.map((event) =>
    event.event === 'ACTIVITY_SNAPSHOT'
      ? {
          ...event,
          data: {
            ...event.data,
            metadata: {
              concurrentActions: {[shellSurfaceId]: SHELL_CONCURRENT_ACTIONS},
            },
          },
        }
      : event
  );
}

// A log-only action is answered beside the turn too.
function isConcurrentAction(action: SchemaAction): boolean {
  return Object.hasOwn(SHELL_CONCURRENT_ACTIONS, action.name) || isLogOnlyAction(action);
}

// The shell each session's initialize created, by session id.
const shellSurfaceIdsBySession = new Map<string, string>();

const actionNotApplicableResponse = () =>
  HttpResponse.json(
    {
      errorCode: 'AGENT:ACTION_NOT_APPLICABLE',
      message: "The action does not apply to this session's surfaces.",
    },
    {status: 400}
  );

// A facet search for one of these words fails, so the demo can show a failed action: `fail` ends
// the action's stream with Agent Gateway's RUN_ERROR, as when the Commerce API fails, and `reject`
// rejects the request before the stream starts.
const FAILING_FACET_SEARCHES = {
  fail: () =>
    buildStreamingResponse(
      [
        RunError({
          message:
            'An unexpected error occurred. Contact Coveo support. Documentation URL: https://docs.coveo.com/en/errors/agent/internal_error',
          code: 'AGENT:INTERNAL_ERROR',
        }),
      ],
      {delayBetweenMessages: ACTION_DELAY_MS}
    ),
  reject: actionNotApplicableResponse,
};

function failingFacetSearch(action: SchemaAction) {
  if (action.name !== 'search') {
    return undefined;
  }
  const query = queryOf(action).trim().toLowerCase();
  return Object.hasOwn(FAILING_FACET_SEARCHES, query)
    ? FAILING_FACET_SEARCHES[query as keyof typeof FAILING_FACET_SEARCHES]
    : undefined;
}

const MAX_RECENT_QUERIES = 10;

// The session's recent queries (Converse ADR-024), newest first, by session id.
const recentQueriesBySession = new Map<string, string[]>();

function recordRecentQuery(sessionId: string, query: string | null) {
  const normalized = query?.trim().toLowerCase();
  if (!normalized) {
    return;
  }
  const others = (recentQueriesBySession.get(sessionId) ?? []).filter(
    (entry) => entry !== normalized
  );
  recentQueriesBySession.set(sessionId, [normalized, ...others].slice(0, MAX_RECENT_QUERIES));
}

function removeRecentQuery(sessionId: string, query: string) {
  const removed = query.trim().toLowerCase();
  const entries = recentQueriesBySession.get(sessionId) ?? [];
  recentQueriesBySession.set(
    sessionId,
    entries.filter((entry) => entry !== removed)
  );
}

function queryOf(action: SchemaAction): string {
  return typeof action.context.query === 'string' ? action.context.query : '';
}

function appliesToQuerySuggestions(action: SchemaAction, session: SessionKeys): boolean {
  const shellSurfaceId = shellSurfaceIdsBySession.get(session.conversationSessionId);
  return (
    shellSurfaceId !== undefined &&
    action.surfaceId === shellSurfaceId &&
    action.sourceComponentId === QUERY_SUGGESTIONS_ID
  );
}

function buildRecentQueriesActionResponse(action: SchemaAction, session: SessionKeys) {
  if (!appliesToQuerySuggestions(action, session)) {
    return actionNotApplicableResponse();
  }
  const sessionId = session.conversationSessionId;
  let events: ConverseEvent[];
  if (action.name === 'clearRecentQueries') {
    recentQueriesBySession.delete(sessionId);
    events = buildRecentQueriesClearedEvents({
      surfaceId: action.surfaceId!,
      sourceComponentId: QUERY_SUGGESTIONS_ID,
    });
  } else {
    removeRecentQuery(sessionId, queryOf(action));
    events = buildRecentQueryRemovedEvents();
  }
  return buildStreamingResponse(withSessionKeys(events, session), {
    delayBetweenMessages: ACTION_DELAY_MS,
  });
}

function buildInstantProductsResponse(action: SchemaAction, session: SessionKeys) {
  const shellSurfaceId = shellSurfaceIdsBySession.get(session.conversationSessionId);
  if (
    !shellSurfaceId ||
    action.surfaceId !== shellSurfaceId ||
    action.sourceComponentId !== INSTANT_PRODUCTS_ID
  ) {
    return actionNotApplicableResponse();
  }
  return buildStreamingResponse(
    withSessionKeys(
      withAnalyticsRefs(
        buildInstantProductsEvents({surfaceId: shellSurfaceId, query: queryOf(action)}),
        turnIdOfSurface(shellSurfaceId)
      ),
      session
    ),
    {delayBetweenMessages: INSTANT_PRODUCTS_DELAY_MS}
  );
}

function matchSchemaPrompt(
  message: string,
  mintSurfaceId?: (surfaceId: string) => string
): ConverseEvent[] {
  const normalized = message.trim().toLowerCase();
  const match = SCHEMA_PROMPT_TEMPLATE_MAP.find((entry) => entry.prompt === normalized);
  if (match) {
    return match.buildEvents(mintSurfaceId);
  }
  // Any other prompt that finds products searches for it.
  return searchProductsFor(normalized).length > 0
    ? buildWaterSportsInitialEvents(null, mintSurfaceId, message.trim())
    : schemaFallbackEvents;
}

const schemaBaseResponse = (body: unknown, session: SessionKeys) => {
  promptSequence += 1;
  const suffix = promptSequence;
  const mintSurfaceId = (surfaceId: string) => `${surfaceId}-${suffix}`;
  let events = schemaFallbackEvents;
  if (
    body &&
    typeof body === 'object' &&
    'message' in body &&
    typeof (body as Record<string, unknown>).message === 'string'
  ) {
    events = matchSchemaPrompt((body as Record<string, unknown>).message as string, mintSurfaceId);
  }
  events = withSurfaceIds(events, mintSurfaceId);
  events = withProgressBlockActivityIds(events, mintSurfaceId);
  events = withActionAnnouncements(events);
  const turnId = crypto.randomUUID();
  for (const surfaceId of surfaceIdsCreatedBy(events)) {
    turnIdsBySurface.set(surfaceId, turnId);
  }
  events = withAnalyticsRefs(events, turnId);
  recordRecentQuery(
    session.conversationSessionId,
    productSearchQuery(mintSurfaceId(SEARCH_SURFACE_ID))
  );
  return buildStreamingResponse(withSessionKeys(events, session), {
    delayBetweenMessages: DEFAULT_DELAY_MS,
  });
};

// The decomposed search surface is the only prompt surface that supports component actions and
// keeps in-memory state, so every other action recomputes that surface.
// Raw action-events builder for the decomposed search surface. buildSchemaActionResponse wraps
// this in a streaming HTTP response; tests use the raw events to assert on component state.
function buildSearchActionEvents(action: SchemaAction): ConverseEvent[] {
  return buildWaterSportsActionEvents(
    action,
    action.sourceComponentId,
    action.surfaceId ?? undefined
  );
}

function buildSchemaActionResponse(action: SchemaAction, session: SessionKeys) {
  if (isInitialize(action)) {
    promptSequence += 1;
    const shellSurfaceId = `session-shell-${promptSequence}`;
    shellSurfaceIdsBySession.set(session.conversationSessionId, shellSurfaceId);
    return buildStreamingResponse(
      withSessionKeys(
        withShellAnnouncements(
          buildSessionShellEvents(
            shellSurfaceId,
            recentQueriesBySession.get(session.conversationSessionId)
          ),
          shellSurfaceId
        ),
        session
      ),
      {delayBetweenMessages: DEFAULT_DELAY_MS}
    );
  }
  if (isLogOnlyAction(action)) {
    return buildLogOnlyResponse(session);
  }
  if (action.name === 'fetchInstantProducts') {
    return buildInstantProductsResponse(action, session);
  }
  if (action.name === 'clearRecentQueries' || action.name === 'removeRecentQuery') {
    return buildRecentQueriesActionResponse(action, session);
  }
  if (action.name === 'fetchSuggestions') {
    if (!appliesToQuerySuggestions(action, session)) {
      return actionNotApplicableResponse();
    }
    return buildStreamingResponse(
      withSessionKeys(
        buildQuerySuggestionsEvents({
          surfaceId: action.surfaceId!,
          sourceComponentId: QUERY_SUGGESTIONS_ID,
          query: queryOf(action),
          sessionRecentQueries: recentQueriesBySession.get(session.conversationSessionId) ?? [],
        }),
        session
      ),
      {delayBetweenMessages: SUGGESTIONS_DELAY_MS}
    );
  }
  const failure = failingFacetSearch(action);
  if (failure) {
    return failure();
  }
  const rejection =
    sortActionRejection(action) ?? pageActionRejection(action, action.surfaceId ?? undefined);
  if (rejection) {
    return HttpResponse.json(rejection, {status: 400});
  }
  // The search surface's answer targets the surface the action came from, under the id its prompt
  // minted for it.
  const sourceSurfaceId = action.surfaceId;
  const searchSurfaceId = sourceSurfaceId?.startsWith(`${SEARCH_SURFACE_ID}-`)
    ? sourceSurfaceId
    : undefined;
  const reruns =
    searchSurfaceId !== undefined &&
    rerunsSearch(action, action.sourceComponentId, searchSurfaceId);
  const events = withSurfaceIds(buildSearchActionEvents(action), (surfaceId) =>
    sourceSurfaceId?.startsWith(`${surfaceId}-`) ? sourceSurfaceId : surfaceId
  );
  if (reruns) {
    recordRecentQuery(session.conversationSessionId, productSearchQuery(searchSurfaceId!));
  }
  return buildStreamingResponse(
    withSessionKeys(withAnalyticsRefs(events, turnIdOfSurface(sourceSurfaceId)), session),
    {
      delayBetweenMessages: ACTION_DELAY_MS,
    }
  );
}

export {
  schemaBaseResponse,
  matchSchemaPrompt,
  buildLogOnlyResponse,
  buildSchemaActionResponse,
  buildSearchActionEvents,
  isConcurrentAction,
  isInitialize,
  isLogOnlyAction,
  isPageAction,
};
export type {SchemaAction, SessionKeys};
