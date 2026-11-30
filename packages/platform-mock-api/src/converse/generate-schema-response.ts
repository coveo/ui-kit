import {HttpResponse} from 'msw';
import {RunError, buildStreamingResponse} from './events.js';
import {schemaBundleEvents} from './templates/schema-response-bundle.js';
import {schemaDiscoveryEvents} from './templates/schema-response-discovery.js';
import {schemaFallbackEvents} from './templates/schema-response-fallback.js';
import {schemaComparisonEvents} from './templates/schema-response-comparison.js';
import {schemaProductResearchEvents} from './templates/schema-response-product-research.js';
import {matchPerfPrompt} from './templates/schema-response-related-documents-perf.js';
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
import {PROGRESS_BLOCK_ACTIVITY_ID, PROGRESS_BLOCK_STATE_ACTIVITY_ID} from './templates/shared.js';
import type {ConverseEvent} from './events.js';

const DEFAULT_DELAY_MS = 25;

// Per message (five per action response): ~1s, like a local backend, so optimistic updates show.
const ACTION_DELAY_MS = 200;

// Per message (five per suggestions response): ~150ms, about a real querySuggest round trip.
const SUGGESTIONS_DELAY_MS = 30;

// Per message (five per instant-products response): ~400ms, as productSuggest takes at least twice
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

// A surface lives for the whole session, from its creation to its deletion (Thermidor ADR-018), so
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

// The progress block's two activity ids are per turn, like its surface id (Thermidor ADR-028), so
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
// gives as a new turn of the conversation (Thermidor ADR-019): those of a NextActionsBar.
const NEXT_ACTIONS_BAR_TURN_OPENING_ACTIONS = ['selectAction', 'selectSearchOption'];

function nextActionsBarSurfaceIds(messages: unknown): string[] {
  if (!Array.isArray(messages)) {
    return [];
  }
  return messages.flatMap((message) => {
    const operation = message?.createSurface ?? message?.updateComponents;
    const components: unknown = operation?.components;
    const hasNextActionsBar =
      Array.isArray(components) && components.some((node) => node?.component === 'NextActionsBar');
    return hasNextActionsBar && typeof operation.surfaceId === 'string'
      ? [operation.surfaceId]
      : [];
  });
}

function withTurnOpeningAnnouncements(events: ConverseEvent[]): ConverseEvent[] {
  return events.map((event) => {
    if (event.event !== 'ACTIVITY_SNAPSHOT') {
      return event;
    }
    const data = event.data as Record<string, unknown>;
    const content = data['content'] as {messages?: unknown} | undefined;
    const surfaceIds = nextActionsBarSurfaceIds(content?.messages);
    if (surfaceIds.length === 0) {
      return event;
    }
    const turnOpeningActions = Object.fromEntries(
      surfaceIds.map((surfaceId) => [surfaceId, NEXT_ACTIONS_BAR_TURN_OPENING_ACTIONS])
    );
    return {...event, data: {...data, metadata: {turnOpeningActions}}};
  });
}

// Agent Gateway answers these beside the turn (Thermidor ADR-022): they take no turn slot and save
// nothing, so it announces them as concurrent on the shell, with how long their answers are cached.
// Suggestions read the session's recent queries, which change with every search, so they are not
// cached (Thermidor ADR-024).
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

function isConcurrentAction(action: SchemaAction): boolean {
  return Object.hasOwn(SHELL_CONCURRENT_ACTIONS, action.name);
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

// The session's recent queries (Thermidor ADR-024), newest first, by session id.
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
      buildInstantProductsEvents({surfaceId: shellSurfaceId, query: queryOf(action)}),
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
  const perfEvents = matchPerfPrompt(normalized);
  if (perfEvents) {
    return perfEvents;
  }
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
  events = withTurnOpeningAnnouncements(events);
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
  return buildStreamingResponse(withSessionKeys(events, session), {
    delayBetweenMessages: ACTION_DELAY_MS,
  });
}

export {
  schemaBaseResponse,
  matchSchemaPrompt,
  buildSchemaActionResponse,
  buildSearchActionEvents,
  isConcurrentAction,
  isInitialize,
};
export type {SchemaAction, SessionKeys};
