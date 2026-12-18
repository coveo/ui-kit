import {describe, it, expect, afterEach} from 'vitest';
import http from 'node:http';
import {randomUUID} from 'node:crypto';
import {THERMIDOR_CATALOG_ID} from '@coveo/converse-schema';
import {createMockConverseServer} from './server.js';

function makeRequest(
  server: http.Server,
  options: http.RequestOptions,
  body?: string
): Promise<{
  statusCode: number;
  headers: http.IncomingHttpHeaders;
  body: string;
}> {
  return new Promise((resolve, reject) => {
    const address = server.address();
    if (!address || typeof address === 'string') {
      reject(new Error('Server not listening'));
      return;
    }

    const req = http.request({hostname: '127.0.0.1', port: address.port, ...options}, (res) => {
      let data = '';
      res.on('data', (chunk) => (data += chunk));
      res.on('end', () =>
        resolve({
          statusCode: res.statusCode ?? 0,
          headers: res.headers,
          body: data,
        })
      );
    });

    req.on('error', reject);
    if (body) {
      req.write(body);
    }
    req.end();
  });
}

describe('createMockConverseServer', () => {
  let server: http.Server;

  const startServer = async () => {
    const app = createMockConverseServer();
    server = app.listen(0);
    await new Promise<void>((resolve) => server.once('listening', () => resolve()));
  };

  afterEach(async () => {
    if (server?.listening) {
      await new Promise<void>((resolve) => server.close(() => resolve()));
    }
  });

  it('creates an HTTP server that responds to requests', async () => {
    await startServer();

    const res = await makeRequest(
      server,
      {
        method: 'POST',
        path: '/converse',
        headers: {'Content-Type': 'application/json'},
      },
      JSON.stringify({message: 'hello'})
    );

    expect(res.statusCode).toBe(200);
    expect(res.headers['content-type']).toBe('text/event-stream');
  });

  it('returns 404 for non-matching routes', async () => {
    await startServer();

    const res = await makeRequest(server, {
      method: 'GET',
      path: '/not-found',
    });

    expect(res.statusCode).toBe(404);
  });

  it('returns 405 for wrong method on /converse', async () => {
    await startServer();

    const res = await makeRequest(server, {
      method: 'GET',
      path: '/converse',
    });

    expect(res.statusCode).toBe(405);
  });

  it('handles OPTIONS preflight', async () => {
    await startServer();

    const res = await makeRequest(server, {
      method: 'OPTIONS',
      path: '/converse',
    });

    expect(res.statusCode).toBe(204);
    expect(res.headers['access-control-allow-origin']).toBe('*');
  });

  it('returns an app-like server with listen()', () => {
    const app = createMockConverseServer();
    expect(typeof app.listen).toBe('function');
  });

  it('handles full converse API route', async () => {
    await startServer();
    const res = await makeRequest(
      server,
      {
        method: 'POST',
        path: '/rest/organizations/myorg/commerce/unstable/agentic/converse',
        headers: {'Content-Type': 'application/json'},
      },
      JSON.stringify({message: 'kayaks'})
    );

    expect(res.statusCode).toBe(200);
    expect(res.headers['content-type']).toBe('text/event-stream');
  });

  it.each([
    '/api/preview/organizations/myorg/converse',
    '/api/preview/organizations/myorg/agents/commerce/agui/converse',
    '/schema/api/preview/organizations/myorg/converse',
    '/schema/api/preview/organizations/myorg/agents/commerce/agui/converse',
  ])('answers the preview route at %s', async (path) => {
    await startServer();
    const res = await makeRequest(
      server,
      {method: 'POST', path, headers: {'Content-Type': 'application/json'}},
      JSON.stringify({message: 'kayaks'})
    );

    expect(res.statusCode).toBe(200);
    expect(res.headers['content-type']).toBe('text/event-stream');
  });

  it("keeps a corrected search's correction on the first action of its surface", async () => {
    await startServer();
    const post = (body: unknown) =>
      makeRequest(
        server,
        {method: 'POST', path: '/converse-schema', headers: {'Content-Type': 'application/json'}},
        JSON.stringify(body)
      );

    const prompt = await post({message: 'water sprots'});
    const surfaceId = /"surfaceId":"(ui-commerce-water-sports-\d+)"/.exec(prompt.body)![1];
    const page = await post({
      action: {
        name: 'selectPage',
        context: {page: 1},
        sourceComponentId: 'pagination_2',
        surfaceId,
      },
    });

    expect(page.body).toContain(
      '"correction":{"originalQuery":"water sprots","cause":"correction","canOverride":false}'
    );
  });

  it('returns 400 for invalid JSON payload', async () => {
    await startServer();
    const res = await makeRequest(
      server,
      {
        method: 'POST',
        path: '/converse',
        headers: {'Content-Type': 'application/json'},
      },
      '{bad'
    );

    expect(res.statusCode).toBe(400);
    expect(JSON.parse(res.body)).toMatchObject({error: 'Invalid JSON'});
  });

  it('returns 400 when message is missing', async () => {
    await startServer();
    const res = await makeRequest(
      server,
      {
        method: 'POST',
        path: '/converse',
        headers: {'Content-Type': 'application/json'},
      },
      JSON.stringify({trackingId: 'x'})
    );

    expect(res.statusCode).toBe(400);
    expect(JSON.parse(res.body)).toEqual({
      error: 'Missing required field: message',
    });
  });

  it('sets CORS headers on non-POST converse route', async () => {
    await startServer();
    const res = await makeRequest(server, {
      method: 'GET',
      path: '/converse',
    });

    expect(res.statusCode).toBe(405);
    expect(res.headers['access-control-allow-origin']).toBe('*');
  });

  it('sets CORS headers on unknown route', async () => {
    await startServer();
    const res = await makeRequest(server, {
      method: 'GET',
      path: '/unknown',
    });

    expect(res.statusCode).toBe(404);
    expect(res.headers['access-control-allow-origin']).toBe('*');
  });

  it('accepts a schema action request with message: null and an action object', async () => {
    await startServer();
    const res = await makeRequest(
      server,
      {
        method: 'POST',
        path: '/converse-schema',
        headers: {'Content-Type': 'application/json'},
      },
      JSON.stringify({
        message: null,
        action: {name: 'selectPage', sourceComponentId: 'pagination_1', context: {page: 1}},
      })
    );

    expect(res.statusCode).toBe(200);
    expect(res.headers['content-type']).toBe('text/event-stream');
    expect(res.headers['access-control-allow-origin']).toBe('*');
  });

  it('mints new surface ids for each prompt, and answers an action on the surface it came from', async () => {
    await startServer();
    const post = (body: unknown) =>
      makeRequest(
        server,
        {method: 'POST', path: '/converse-schema', headers: {'Content-Type': 'application/json'}},
        JSON.stringify(body)
      );
    const createdIds = (stream: string) =>
      [...stream.matchAll(/"createSurface":\{"surfaceId":"([^"]+)"/g)].map((match) => match[1]);
    const surfaceIds = (stream: string) =>
      new Set([...stream.matchAll(/"surfaceId":"([^"]+)"/g)].map((match) => match[1]));

    const first = createdIds((await post({message: 'water sports'})).body);
    const second = createdIds((await post({message: 'water sports'})).body);

    expect(first.length).toBeGreaterThan(0);
    expect(second.filter((surfaceId) => first.includes(surfaceId))).toEqual([]);

    const searchSurfaceId = first.at(-1)!;
    const action = await post({
      message: null,
      action: {
        name: 'selectPage',
        surfaceId: searchSurfaceId,
        sourceComponentId: 'pagination_1',
        context: {page: 1},
      },
    });

    expect([...surfaceIds(action.body)]).toEqual([searchSurfaceId]);
  });

  it('announces the turn-opening actions of a next-actions bar in the snapshot metadata', async () => {
    await startServer();
    const res = await makeRequest(
      server,
      {method: 'POST', path: '/converse-schema', headers: {'Content-Type': 'application/json'}},
      JSON.stringify({
        message: 'Build a beginner surfing kit with budget, mid-range, and premium options',
      })
    );
    const snapshots = [...res.body.matchAll(/^data:(.+)$/gm)]
      .map((match) => JSON.parse(match[1]))
      .filter((event) => event.type === 'ACTIVITY_SNAPSHOT');
    const nextActionsSurfaceIds = snapshots.flatMap((event) =>
      event.content.messages
        .map(
          (message: {createSurface?: {surfaceId: string; components: {component: string}[]}}) =>
            message.createSurface
        )
        .filter((create?: {components: {component: string}[]}) =>
          create?.components.some((node) => node.component === 'NextActionsBar')
        )
        .map((create: {surfaceId: string}) => create.surfaceId)
    );
    const announced = snapshots
      .filter((event) => event.metadata?.turnOpeningActions)
      .map((event) => event.metadata.turnOpeningActions);

    expect(nextActionsSurfaceIds.length).toBeGreaterThan(0);
    expect(announced).toEqual(
      nextActionsSurfaceIds.map((surfaceId) => ({
        [surfaceId]: ['selectAction', 'selectSearchOption'],
      }))
    );
    // The bundle turn streams its progress block's steps first.
  }, 15_000);

  describe('schema sessions', () => {
    interface SseEvent {
      event: string;
      data: Record<string, unknown>;
    }

    const postSchema = (body: Record<string, unknown>) =>
      makeRequest(
        server,
        {method: 'POST', path: '/converse-schema', headers: {'Content-Type': 'application/json'}},
        JSON.stringify(body)
      );

    const parseEvents = (body: string): SseEvent[] =>
      body
        .split('\n\n')
        .filter((chunk) => chunk.trim().length > 0)
        .map((chunk) => {
          const [eventLine, dataLine] = chunk.split('\n');
          return {
            event: eventLine.slice('event:'.length),
            data: JSON.parse(dataLine.slice('data:'.length)),
          };
        });

    const surfaceMessages = (events: SseEvent[]) =>
      events
        .filter(({event}) => event === 'ACTIVITY_SNAPSHOT')
        .flatMap(({data}) => (data.content as {messages: Array<Record<string, unknown>>}).messages);

    const createdSurfaceIds = (events: SseEvent[]) =>
      surfaceMessages(events)
        .map((message) => message.createSurface as {surfaceId: string} | undefined)
        .filter((createSurface) => createSurface !== undefined)
        .map(({surfaceId}) => surfaceId);

    const sessionKeys = (events: SseEvent[]) => {
      const {conversationSessionId, conversationToken} = events.find(
        ({event}) => event === 'turn_started'
      )!.data as {conversationSessionId: string; conversationToken: string};
      return {conversationSessionId, conversationToken};
    };

    const statesByNode = (events: SseEvent[]) =>
      Object.fromEntries(
        surfaceMessages(events)
          .map(
            (message) =>
              message.updateDataModel as {surfaceId: string; path: string; value: unknown}
          )
          .filter((op) => op !== undefined)
          .map((op) => [`${op.surfaceId} ${op.path}`, op.value])
      );

    const initialize = async (keys: Record<string, string> = {}) => {
      const res = await postSchema({
        message: null,
        ...keys,
        action: {name: 'initialize', context: {}},
      });
      return parseEvents(res.body);
    };

    describe('a declared catalog ID', () => {
      const VERSIONED_ID = 'https://schema.converse.coveo.com/a2-ui/v1.0.0-beta.64/catalog.json';
      const capabilities = (supportedCatalogIds: unknown[]) => ({
        a2uiRendererCapabilities: {'1.0': {supportedCatalogIds}},
      });
      const surfaceCatalogIds = (events: SseEvent[]) =>
        surfaceMessages(events)
          .map((message) => message.createSurface as {catalogId?: string} | undefined)
          .filter((createSurface) => createSurface !== undefined)
          .map(({catalogId}) => catalogId);

      it('is written on every surface of the answer', async () => {
        await startServer();
        const opened = await initialize();

        const res = await postSchema({
          message: 'water sports',
          ...sessionKeys(opened),
          ...capabilities([VERSIONED_ID]),
        });

        expect(res.statusCode).toBe(200);
        const catalogIds = surfaceCatalogIds(parseEvents(res.body));
        expect(catalogIds.length).toBeGreaterThan(0);
        expect(new Set(catalogIds)).toEqual(new Set([VERSIONED_ID]));
      });

      it('is written on the session shell of initialize', async () => {
        await startServer();
        const res = await postSchema({
          message: null,
          action: {name: 'initialize', context: {}},
          ...capabilities([VERSIONED_ID]),
        });

        expect(surfaceCatalogIds(parseEvents(res.body))).toEqual([VERSIONED_ID]);
      });

      it.each([
        ['no declaration', {}],
        ['an empty list', capabilities([])],
        ['only the catalog ID without a version', capabilities([THERMIDOR_CATALOG_ID])],
      ])('leaves the catalog ID without a version with %s', async (_label, declaration) => {
        await startServer();
        const res = await postSchema({
          message: null,
          action: {name: 'initialize', context: {}},
          ...declaration,
        });

        expect(res.statusCode).toBe(200);
        expect(surfaceCatalogIds(parseEvents(res.body))).toEqual([THERMIDOR_CATALOG_ID]);
      });

      it.each([
        ['a malformed ID', 'not-a-catalog-id'],
        ['a non-string ID', 42],
      ])('refuses %s with AGENT:CATALOG_NOT_SUPPORTED before the stream', async (_label, id) => {
        await startServer();
        const res = await postSchema({message: 'water sports', ...capabilities([id])});

        expect(res.statusCode).toBe(400);
        expect(res.headers['content-type']).toContain('application/json');
        expect(JSON.parse(res.body)).toMatchObject({errorCode: 'AGENT:CATALOG_NOT_SUPPORTED'});
      });
    });

    it('answers initialize with new session keys and the session shell', async () => {
      await startServer();
      const first = await initialize();
      const second = await initialize();

      expect(sessionKeys(first).conversationSessionId).toEqual(expect.any(String));
      expect(sessionKeys(first).conversationToken).toEqual(expect.any(String));
      expect(sessionKeys(second).conversationSessionId).not.toBe(
        sessionKeys(first).conversationSessionId
      );
      const [createSurface] = surfaceMessages(first).map((message) => message.createSurface);
      expect(createSurface).toMatchObject({
        components: [
          {id: 'root', component: 'SessionShell'},
          {id: 'search_box', component: 'SearchBox'},
          {id: 'query_suggestions', component: 'QuerySuggestions'},
          {id: 'instant_products', component: 'InstantProducts'},
        ],
      });
      expect(createdSurfaceIds(second)[0]).not.toBe(createdSurfaceIds(first)[0]);
      const [snapshot] = first.filter(({event}) => event === 'ACTIVITY_SNAPSHOT');
      expect(snapshot.data.metadata).toEqual({
        concurrentActions: {
          [createdSurfaceIds(first)[0]]: {
            fetchInstantProducts: {cache: {ttlMs: 60000}},
            fetchSuggestions: {},
          },
        },
      });
    });

    const shellRecentQueries = (events: SseEvent[]) => {
      const [createSurface] = surfaceMessages(events).map(
        (message) =>
          message.createSurface as {
            dataModel: {state: Record<string, {recentQueries: string[]}>};
          }
      );
      return createSurface.dataModel.state['query_suggestions'].recentQueries;
    };

    const openSessionWithRecentQuery = async () => {
      const opened = await initialize();
      const keys = sessionKeys(opened);
      await postSchema({message: 'water sports', ...keys});
      return {opened, keys};
    };

    it('resumes a session whose keys match, with its recent queries in a new shell', async () => {
      await startServer();
      const {opened, keys} = await openSessionWithRecentQuery();

      const resumed = await initialize(keys);
      const prompted = parseEvents((await postSchema({message: 'life jackets', ...keys})).body);

      expect(sessionKeys(resumed)).toEqual(keys);
      expect(createdSurfaceIds(resumed)[0]).not.toBe(createdSurfaceIds(opened)[0]);
      expect(shellRecentQueries(resumed)).toEqual(['water sports']);
      expect(sessionKeys(prompted)).toEqual(keys);
      expect(shellRecentQueries(await initialize(keys))).toEqual(['life jackets', 'water sports']);
    });

    type Keys = ReturnType<typeof sessionKeys>;
    it.each<[string, (keys: Keys) => Keys]>([
      [
        'an unknown session id',
        () => ({conversationSessionId: randomUUID(), conversationToken: randomUUID()}),
      ],
      ['a wrong token', (keys) => ({...keys, conversationToken: randomUUID()})],
    ])('opens a new session with fresh keys on initialize with %s', async (_, keysToSend) => {
      await startServer();
      const {keys} = await openSessionWithRecentQuery();
      const sent = keysToSend(keys);

      const fallback = await initialize(sent);

      expect(sessionKeys(fallback).conversationSessionId).not.toBe(sent.conversationSessionId);
      expect(shellRecentQueries(fallback)).toEqual([]);
      expect(sessionKeys(await initialize(keys))).toEqual(keys);
    });

    it('opens a new session under a new client-chosen session id sent without a token', async () => {
      await startServer();
      const conversationSessionId = randomUUID();

      const opened = await initialize({conversationSessionId});

      expect(sessionKeys(opened)).toEqual({
        conversationSessionId,
        conversationToken: expect.any(String),
      });
      expect(shellRecentQueries(opened)).toEqual([]);
    });

    it("refuses initialize with an existing session's id and no token", async () => {
      await startServer();
      const {keys} = await openSessionWithRecentQuery();

      const res = await postSchema({
        message: null,
        conversationSessionId: keys.conversationSessionId,
        action: {name: 'initialize', context: {}},
      });

      expect(res.statusCode).toBe(403);
      expect(res.headers['access-control-allow-origin']).toBe('*');
      expect(JSON.parse(res.body)).toEqual({message: 'Invalid conversation token.'});
      expect(sessionKeys(await initialize(keys))).toEqual(keys);
    });

    it.each<[string, (keys: Keys) => Record<string, string>, number, string]>([
      [
        'a wrong token',
        (keys) => ({...keys, conversationToken: randomUUID()}),
        403,
        'Invalid conversation token.',
      ],
      [
        "an existing session's id and no token",
        (keys) => ({conversationSessionId: keys.conversationSessionId}),
        403,
        'Invalid conversation token.',
      ],
      [
        'an unknown session id and a token',
        () => ({conversationSessionId: randomUUID(), conversationToken: randomUUID()}),
        404,
        'Conversation not found.',
      ],
    ])(
      'refuses a prompt with %s, as Agent Gateway does',
      async (_, keysToSend, status, message) => {
        await startServer();
        const {keys} = await openSessionWithRecentQuery();

        const res = await postSchema({message: 'life jackets', ...keysToSend(keys)});

        expect(res.statusCode).toBe(status);
        expect(res.headers['access-control-allow-origin']).toBe('*');
        expect(JSON.parse(res.body)).toEqual({message});
        expect(shellRecentQueries(await initialize(keys))).toEqual(['water sports']);
      }
    );

    it('opens a session on a first prompt sent without a token', async () => {
      await startServer();
      const conversationSessionId = randomUUID();

      const chosen = parseEvents(
        (await postSchema({message: 'water sports', conversationSessionId})).body
      );
      const minted = parseEvents((await postSchema({message: 'water sports'})).body);

      expect(sessionKeys(chosen)).toEqual({
        conversationSessionId,
        conversationToken: expect.any(String),
      });
      expect(sessionKeys(minted).conversationSessionId).toEqual(expect.any(String));
      expect(shellRecentQueries(await initialize(sessionKeys(chosen)))).toEqual(['water sports']);
    });

    it("answers fetchSuggestions on the shell's surface only, keeping the session", async () => {
      await startServer();
      const opened = await initialize();
      const keys = sessionKeys(opened);
      const [shellId] = createdSurfaceIds(opened);
      const postFetchSuggestions = (query: string, surfaceId = shellId) =>
        postSchema({
          message: null,
          ...keys,
          action: {
            name: 'fetchSuggestions',
            surfaceId,
            sourceComponentId: 'query_suggestions',
            context: {query},
          },
        });
      const fetchSuggestions = (query: string) =>
        postFetchSuggestions(query).then((res) => parseEvents(res.body));

      const surf = await fetchSuggestions('surf');
      const empty = await fetchSuggestions('');
      const otherSurface = await postFetchSuggestions('surf', 'not-the-shell');

      expect(sessionKeys(surf)).toEqual(keys);
      expect(statesByNode(surf)[`${shellId} /state/query_suggestions`]).toMatchObject({
        query: 'surf',
        completions: [{expression: 'surfboards'}, {}, {}, {}, {}],
      });
      expect(statesByNode(empty)[`${shellId} /state/query_suggestions`]).toEqual({
        query: '',
        recentQueries: [],
        completions: [],
      });
      expect(otherSurface.statusCode).toBe(400);
      expect(JSON.parse(otherSurface.body)).toMatchObject({
        errorCode: 'AGENT:ACTION_NOT_APPLICABLE',
      });

      await initialize(keys);
      const replacedShell = await postFetchSuggestions('surf');
      expect(replacedShell.statusCode).toBe(400);
      expect(JSON.parse(replacedShell.body)).toMatchObject({
        errorCode: 'AGENT:ACTION_NOT_APPLICABLE',
      });
    });

    // Resolves once the response has started streaming, with the rest of the response.
    const streamingSchemaRequest = (body: Record<string, unknown>) =>
      new Promise<{completed: Promise<{statusCode: number; body: string}>}>((started, reject) => {
        const address = server.address() as {port: number};
        const req = http.request(
          {
            hostname: '127.0.0.1',
            port: address.port,
            method: 'POST',
            path: '/converse-schema',
            headers: {'Content-Type': 'application/json'},
          },
          (res) => {
            let data = '';
            const completed = new Promise<{statusCode: number; body: string}>((resolve) =>
              res.on('end', () => resolve({statusCode: res.statusCode ?? 0, body: data}))
            );
            res.once('data', () => started({completed}));
            res.on('data', (chunk) => (data += chunk));
          }
        );
        req.on('error', reject);
        req.end(JSON.stringify(body));
      });

    const concurrentAnnouncements = (events: SseEvent[]) =>
      Object.assign(
        {},
        ...events
          .filter(({event}) => event === 'ACTIVITY_SNAPSHOT')
          .map(
            ({data}) =>
              (data as {metadata?: {concurrentActions?: Record<string, unknown>}}).metadata
                ?.concurrentActions ?? {}
          )
      ) as Record<string, Record<string, unknown>>;

    const surfacesWith = (events: SseEvent[], component: string) =>
      surfaceMessages(events)
        .map(
          (message) =>
            message.createSurface as
              | {surfaceId: string; components: {component: string}[]}
              | undefined
        )
        .filter((create) => create?.components.some((node) => node.component === component))
        .map((create) => create!.surfaceId);

    it('announces productClick, updateCart and documentClick as log-only on the surfaces that show items (ADR-021)', async () => {
      await startServer();
      const keys = sessionKeys(await initialize());

      const search = parseEvents((await postSchema({message: 'water sports', ...keys})).body);
      const research = parseEvents(
        (
          await postSchema({
            message: 'tell me more about the thermoflex winter wetsuit',
            ...keys,
          })
        ).body
      );
      const comparison = parseEvents(
        (
          await postSchema({
            message: 'i like cold-water surfing. compare wetsuits for it',
            ...keys,
          })
        ).body
      );

      const productListSurfaceIds = surfacesWith(search, 'ProductList');
      expect(productListSurfaceIds.length).toBeGreaterThan(0);
      expect(concurrentAnnouncements(search)).toEqual(
        Object.fromEntries(
          productListSurfaceIds.map((surfaceId) => [
            surfaceId,
            {productClick: {logOnly: true}, updateCart: {logOnly: true}},
          ])
        )
      );
      expect(Object.values(concurrentAnnouncements(research))).toContainEqual({
        productClick: {logOnly: true},
        updateCart: {logOnly: true},
        documentClick: {logOnly: true},
      });
      const comparisonSurfaceIds = surfacesWith(comparison, 'ComparisonTable');
      expect(comparisonSurfaceIds.length).toBeGreaterThan(0);
      expect(concurrentAnnouncements(comparison)).toEqual(
        Object.fromEntries(
          comparisonSurfaceIds.map((surfaceId) => [surfaceId, {documentClick: {logOnly: true}}])
        )
      );
    }, 30_000);

    const decodeAnalyticsRef = (ref: string) => {
      const [version, content] = ref.split('.');
      const json = Buffer.from(content, 'base64url').toString();
      return {
        version: Buffer.from(version, 'base64url').toString(),
        json,
        content: JSON.parse(json),
      };
    };

    // Every object of a data-model write that holds an analyticsRef, in stream order.
    const itemsWithAnalyticsRef = (events: SseEvent[]) => {
      const items: Record<string, unknown>[] = [];
      const walk = (value: unknown) => {
        if (Array.isArray(value)) {
          value.forEach(walk);
        } else if (value && typeof value === 'object') {
          const record = value as Record<string, unknown>;
          if (typeof record.analyticsRef === 'string') {
            items.push(record);
          }
          Object.values(record).forEach(walk);
        }
      };
      surfaceMessages(events).forEach((message) =>
        walk((message.updateDataModel as {value?: unknown} | undefined)?.value)
      );
      return items;
    };

    it('writes a v1 analyticsRef with the turn and the position on each product and related document', async () => {
      await startServer();
      const keys = sessionKeys(await initialize());

      const search = parseEvents((await postSchema({message: 'water sports', ...keys})).body);
      const research = parseEvents(
        (
          await postSchema({
            message: 'tell me more about the thermoflex winter wetsuit',
            ...keys,
          })
        ).body
      );

      const listed = itemsWithAnalyticsRef(search)
        .filter((item) => typeof item.permanentid === 'string')
        .map((item) => decodeAnalyticsRef(item.analyticsRef as string));
      expect(listed.length).toBeGreaterThan(1);
      expect(new Set(listed.map(({version}) => version))).toEqual(new Set(['v1']));
      const [{content: first}] = listed;
      expect(first).toEqual({turnId: expect.any(String), position: 1});
      for (const {content} of listed) {
        expect(content.turnId).toBe(first.turnId);
      }

      const researched = itemsWithAnalyticsRef(research).map((item) => ({
        document: typeof item.title === 'string',
        ...decodeAnalyticsRef(item.analyticsRef as string).content,
      }));
      const documents = researched.filter(({document}) => document);
      expect(documents.map(({position}) => position)).toEqual(
        documents.map((_, index) => index + 1)
      );
      expect(documents[0].turnId).not.toBe(first.turnId);
      expect(researched.find(({document}) => !document)).toMatchObject({position: 1});
    }, 30_000);

    it("writes agent-smith's content, with sorted keys and a related document's permanentid", async () => {
      await startServer();
      const keys = sessionKeys(await initialize());

      const research = parseEvents(
        (
          await postSchema({
            message: 'tell me more about the thermoflex winter wetsuit',
            ...keys,
          })
        ).body
      );
      const comparison = parseEvents(
        (
          await postSchema({
            message: 'i like cold-water surfing. compare wetsuits for it',
            ...keys,
          })
        ).body
      );

      const product = itemsWithAnalyticsRef(research).find(
        (item) => typeof item.permanentid === 'string'
      )!;
      expect(decodeAnalyticsRef(product.analyticsRef as string).json).toMatch(
        /^\{"position":1,"turnId":"[^"]+"\}$/
      );

      // Only the related documents of a comparison carry one, not its product columns.
      const compared = itemsWithAnalyticsRef(comparison);
      expect(compared.length).toBeGreaterThan(1);
      const decoded = compared.map((item) => ({
        item,
        ...decodeAnalyticsRef(item.analyticsRef as string),
      }));
      for (const {item, json, content} of decoded) {
        expect(typeof item.title).toBe('string');
        expect(json).toMatch(/^\{"permanentid":"[^"]+","position":\d+,"turnId":"[^"]+"\}$/);
        expect(content.permanentid).toBe(item.clickUri);
      }
      expect(decoded.map(({content}) => content.position)).toEqual(
        decoded.map((_, index) => index + 1)
      );
    }, 30_000);

    it('announces the product actions of carousels and bundles, and counts positions across them', async () => {
      await startServer();
      const keys = sessionKeys(await initialize());

      const discovery = parseEvents((await postSchema({message: 'boating safety', ...keys})).body);
      const bundle = parseEvents(
        (
          await postSchema({
            message: 'build a beginner surfing kit with budget, mid-range, and premium options',
            ...keys,
          })
        ).body
      );

      const productActions = {productClick: {logOnly: true}, updateCart: {logOnly: true}};
      for (const [events, component] of [
        [discovery, 'ProductCarousel'],
        [bundle, 'ProductSummary'],
      ] as const) {
        const surfaceIds = surfacesWith(events, component);
        expect(surfaceIds.length).toBeGreaterThan(0);
        for (const surfaceId of surfaceIds) {
          expect(concurrentAnnouncements(events)[surfaceId]).toEqual(productActions);
        }
      }

      // The turn's two carousels share one sequence: the second one continues the first.
      const positionsPerWrite = surfaceMessages(discovery)
        .filter((message) => message.updateDataModel !== undefined)
        .map((message) =>
          itemsWithAnalyticsRef([
            {event: 'ACTIVITY_SNAPSHOT', data: {content: {messages: [message]}}},
          ]).map((item) => decodeAnalyticsRef(item.analyticsRef as string).content.position)
        )
        .filter((positions) => positions.length > 0);
      const positions = positionsPerWrite.flat();
      expect(positionsPerWrite.length).toBeGreaterThan(1);
      expect(positions).toEqual(positions.map((_, index) => index + 1));
    }, 30_000);

    it("writes a child's analyticsRef with its parent's position", async () => {
      await startServer();
      const keys = sessionKeys(await initialize());

      const search = parseEvents((await postSchema({message: 'water sports', ...keys})).body);

      const parents = itemsWithAnalyticsRef(search).filter(
        (item) => Array.isArray(item.children) && item.children.length > 0
      );
      expect(parents.length).toBeGreaterThan(0);
      for (const parent of parents) {
        const {position} = decodeAnalyticsRef(parent.analyticsRef as string).content;
        for (const child of parent.children as Record<string, unknown>[]) {
          expect(decodeAnalyticsRef(child.analyticsRef as string).content.position).toBe(position);
        }
      }
    }, 30_000);

    it("attributes an action's answer to the turn that created its surface, and counts its page's positions after the previous pages", async () => {
      await startServer();
      const keys = sessionKeys(await initialize());

      const search = parseEvents((await postSchema({message: 'water sports', ...keys})).body);
      const [surfaceId] = surfacesWith(search, 'ProductList');
      // A later prompt opens another turn, which the search's next page must not be attributed to.
      const research = parseEvents(
        (
          await postSchema({
            message: 'tell me more about the thermoflex winter wetsuit',
            ...keys,
          })
        ).body
      );
      const paged = parseEvents(
        (
          await postSchema({
            message: null,
            ...keys,
            action: {
              name: 'selectPage',
              surfaceId,
              sourceComponentId: 'pagination_2',
              context: {page: 1},
            },
          })
        ).body
      );

      const refsOf = (events: SseEvent[]) =>
        itemsWithAnalyticsRef(events)
          .filter((item) => typeof item.permanentid === 'string')
          .map((item) => decodeAnalyticsRef(item.analyticsRef as string).content);
      const [searchTurnId] = new Set(refsOf(search).map(({turnId}) => turnId));
      const [researchTurnId] = new Set(refsOf(research).map(({turnId}) => turnId));
      const acted = refsOf(paged);
      expect(searchTurnId).not.toBe(researchTurnId);
      expect(acted.length).toBeGreaterThan(0);
      expect(new Set(acted.map(({turnId}) => turnId))).toEqual(new Set([searchTurnId]));

      const pagination = surfaceMessages(paged)
        .map((message) => message.updateDataModel as {path?: string; value?: unknown} | undefined)
        .find((update) => update?.path?.endsWith('/pagination_2'))?.value as {
        page: number;
        pageSize: number;
      };
      expect(pagination.page).toBe(1);
      expect(Math.min(...acted.map(({position}) => position))).toBe(pagination.pageSize + 1);
    }, 30_000);

    it('answers a log-only action with an empty run, beside a turn in flight', async () => {
      await startServer();
      const keys = sessionKeys(await initialize());
      const prompt = await streamingSchemaRequest({message: 'hello', ...keys});

      const click = await postSchema({
        message: null,
        ...keys,
        clientId: 'client-1',
        action: {
          name: 'productClick',
          surfaceId: 'search-1',
          sourceComponentId: 'product-list',
          context: {productId: 'wetsuit-1', analyticsRef: 'djE.eyJwb3NpdGlvbiI6MX0'},
        },
        context: {capture: true},
      });

      expect(click.statusCode).toBe(200);
      const events = parseEvents(click.body);
      expect(events.map(({event}) => event)).toEqual([
        'turn_started',
        'RUN_STARTED',
        'RUN_FINISHED',
        'turn_complete',
      ]);
      expect(sessionKeys(events)).toEqual(keys);
      expect((await prompt.completed).statusCode).toBe(200);
    });

    it('answers the page actions, sent with no surface, with an empty run beside a turn in flight', async () => {
      await startServer();
      const keys = sessionKeys(await initialize());
      const prompt = await streamingSchemaRequest({message: 'hello', ...keys});
      const pageActions = [
        {name: 'productView', context: {productId: 'wetsuit-1', name: 'Wetsuit', price: 199}},
        {
          name: 'updateCart',
          context: {productId: 'wetsuit-1', quantity: 1, operation: 'add'},
        },
        {
          name: 'purchase',
          context: {
            products: [{productId: 'wetsuit-1', quantity: 1}],
            transaction: {id: 'order-1', revenue: 199},
          },
        },
      ];

      for (const action of pageActions) {
        const answer = await postSchema({message: null, ...keys, action});

        expect(answer.statusCode).toBe(200);
        const events = parseEvents(answer.body);
        expect(events.map(({event}) => event)).toEqual([
          'turn_started',
          'RUN_STARTED',
          'RUN_FINISHED',
          'turn_complete',
        ]);
        expect(sessionKeys(events)).toEqual(keys);
      }
      expect((await prompt.completed).statusCode).toBe(200);
    });

    it.each<[string, (keys: Keys) => Record<string, string>]>([
      ['no session keys', () => ({})],
      ['a new session id and no token', () => ({conversationSessionId: randomUUID()})],
      [
        'an unknown session id and a token',
        () => ({conversationSessionId: randomUUID(), conversationToken: randomUUID()}),
      ],
      ["a session's id and a wrong token", (keys) => ({...keys, conversationToken: randomUUID()})],
    ])(
      'answers a page action sent with %s with an empty run that carries no session keys',
      async (_, keysToSend) => {
        await startServer();
        const keys = sessionKeys(await initialize());

        const answer = await postSchema({
          message: null,
          ...keysToSend(keys),
          action: {
            name: 'purchase',
            context: {
              products: [{productId: 'wetsuit-1', quantity: 1}],
              transaction: {id: 'order-1', revenue: 199},
            },
          },
        });

        expect(answer.statusCode).toBe(200);
        expect(parseEvents(answer.body)).toEqual([
          {event: 'turn_started', data: {}},
          expect.objectContaining({event: 'RUN_STARTED'}),
          expect.objectContaining({event: 'RUN_FINISHED'}),
          {event: 'turn_complete', data: {}},
        ]);
        expect(sessionKeys(await initialize(keys))).toEqual(keys);
      }
    );

    it('starts no session for a page action sent with a new session id', async () => {
      await startServer();
      const conversationSessionId = randomUUID();

      await postSchema({
        message: null,
        conversationSessionId,
        action: {
          name: 'productView',
          context: {productId: 'wetsuit-1', name: 'Wetsuit', price: 199},
        },
      });

      expect(sessionKeys(await initialize({conversationSessionId}))).toEqual({
        conversationSessionId,
        conversationToken: expect.any(String),
      });
    });

    it('answers fetchSuggestions beside another request, and another request beside it', async () => {
      await startServer();
      const opened = await initialize();
      const keys = sessionKeys(opened);
      const [shellId] = createdSurfaceIds(opened);
      const fetchSuggestionsBody = (query: string) => ({
        message: null,
        ...keys,
        action: {
          name: 'fetchSuggestions',
          surfaceId: shellId,
          sourceComponentId: 'query_suggestions',
          context: {query},
        },
      });
      const suggestionsOf = (body: string) =>
        statesByNode(parseEvents(body))[`${shellId} /state/query_suggestions`];

      const prompt = await streamingSchemaRequest({message: 'hello', ...keys});
      const besidePrompt = await postSchema(fetchSuggestionsBody('surf'));
      expect(besidePrompt.statusCode).toBe(200);
      expect(sessionKeys(parseEvents(besidePrompt.body))).toEqual(keys);
      expect(suggestionsOf(besidePrompt.body)).toMatchObject({
        query: 'surf',
        completions: [{expression: 'surfboards'}, {}, {}, {}, {}],
      });
      expect((await prompt.completed).statusCode).toBe(200);

      const suggestions = await streamingSchemaRequest(fetchSuggestionsBody('kayak'));
      const [besideSuggestions, otherSuggestions] = await Promise.all([
        postSchema({message: 'water sports', ...keys}),
        postSchema(fetchSuggestionsBody('wetsuit')),
      ]);
      expect(besideSuggestions.statusCode).toBe(200);
      expect(otherSuggestions.statusCode).toBe(200);
      const completed = await suggestions.completed;
      expect(completed.statusCode).toBe(200);
      expect(suggestionsOf(completed.body)).toMatchObject({query: 'kayak'});
    });

    it("answers the session's recent queries, and clears or removes them in the turn slot", async () => {
      await startServer();
      const opened = await initialize();
      const keys = sessionKeys(opened);
      const [shellId] = createdSurfaceIds(opened);
      const act = (name: string, context: Record<string, unknown>) =>
        postSchema({
          message: null,
          ...keys,
          action: {name, surfaceId: shellId, sourceComponentId: 'query_suggestions', context},
        });
      const recentQueries = async () =>
        (
          statesByNode(parseEvents((await act('fetchSuggestions', {query: ''})).body))[
            `${shellId} /state/query_suggestions`
          ] as {recentQueries: string[]}
        ).recentQueries;

      await postSchema({message: 'water sports', ...keys});
      expect(await recentQueries()).toEqual(['water sports']);

      const prompt = postSchema({message: 'hello', ...keys});
      await new Promise((resolve) => setTimeout(resolve, 100));
      const [clearConflict, removeConflict] = await Promise.all([
        act('clearRecentQueries', {}),
        act('removeRecentQuery', {query: 'water sports'}),
      ]);
      expect(clearConflict.statusCode).toBe(409);
      expect(removeConflict.statusCode).toBe(409);
      await prompt;

      expect((await act('removeRecentQuery', {query: 'Water Sports'})).statusCode).toBe(200);
      expect(await recentQueries()).toEqual([]);
    });

    const fetchInstantProducts = (
      keys: Partial<Record<'conversationSessionId' | 'conversationToken', string>>,
      surfaceId: string,
      query: string
    ) =>
      postSchema({
        message: null,
        ...keys,
        action: {
          name: 'fetchInstantProducts',
          surfaceId,
          sourceComponentId: 'instant_products',
          context: {query},
        },
      });

    it('answers fetchInstantProducts beside a streaming answer, without taking its turn slot', async () => {
      await startServer();
      const opened = await initialize();
      const keys = sessionKeys(opened);
      const [shellId] = createdSurfaceIds(opened);
      const prompt = postSchema({message: 'hello', ...keys});
      await new Promise((resolve) => setTimeout(resolve, 100));

      const [products, conflict] = await Promise.all([
        fetchInstantProducts(keys, shellId, 'surfboards'),
        postSchema({message: 'water sports', ...keys}),
      ]);

      expect(products.statusCode).toBe(200);
      expect(products.headers['access-control-allow-origin']).toBe('*');
      expect(
        statesByNode(parseEvents(products.body))[`${shellId} /state/instant_products`]
      ).toMatchObject({query: 'surfboards', products: [{}, {}, {}, {}]});
      expect(conflict.statusCode).toBe(409);
      expect((await prompt).statusCode).toBe(200);

      const answered = parseEvents((await postSchema({message: 'water sports', ...keys})).body);
      const searchSurfaceId = createdSurfaceIds(answered).at(-1)!;
      const page = await postSchema({
        message: null,
        ...keys,
        action: {
          name: 'selectPage',
          surfaceId: searchSurfaceId,
          sourceComponentId: 'pagination_2',
          context: {page: 1},
        },
      });
      expect(page.statusCode).toBe(200);
      expect(
        statesByNode(parseEvents(page.body))[`${searchSurfaceId} /state/query_summary_2`]
      ).toMatchObject({query: 'Water Sports'});
    });

    it('refuses fetchInstantProducts without a session', async () => {
      await startServer();
      const [shellId] = createdSurfaceIds(await initialize());

      const res = await fetchInstantProducts({}, shellId, 'surfboards');

      expect(res.statusCode).toBe(400);
      expect(res.headers['access-control-allow-origin']).toBe('*');
      expect(JSON.parse(res.body)).toEqual({
        errorCode: 'AGENT:ACTION_NOT_APPLICABLE',
        message: expect.any(String),
      });
    });

    it('frees the session once the stream of a disconnected client ends', async () => {
      await startServer();
      const keys = sessionKeys(await initialize());
      await new Promise<void>((resolve) => {
        const address = server.address() as {port: number};
        const req = http.request(
          {
            hostname: '127.0.0.1',
            port: address.port,
            method: 'POST',
            path: '/converse-schema',
            headers: {'Content-Type': 'application/json'},
          },
          (res) =>
            res.once('data', () => {
              req.destroy();
              resolve();
            })
        );
        req.on('error', () => {});
        req.on('close', resolve);
        req.end(JSON.stringify({message: 'water sports', ...keys}));
      });

      await expect
        .poll(async () => (await postSchema({message: 'water sports', ...keys})).statusCode, {
          timeout: 5000,
          interval: 200,
        })
        .toBe(200);
    });

    describe('a facet search for a failing word', () => {
      const searchBrands = (
        keys: {conversationSessionId: string; conversationToken: string},
        surfaceId: string,
        query: string
      ) =>
        postSchema({
          message: null,
          ...keys,
          action: {
            name: 'search',
            surfaceId,
            sourceComponentId: 'facet_brand_2',
            context: {query},
          },
        });

      const startSearch = async () => {
        const keys = sessionKeys(await initialize());
        const events = parseEvents((await postSchema({message: 'water sports', ...keys})).body);
        const searchSurfaceId = createdSurfaceIds(events).find((surfaceId) =>
          surfaceId.startsWith('ui-commerce-water-sports-')
        )!;
        return {keys, searchSurfaceId};
      };

      it("ends the action's stream with the gateway's RUN_ERROR for `fail`", async () => {
        await startServer();
        const {keys, searchSurfaceId} = await startSearch();

        const res = await searchBrands(keys, searchSurfaceId, ' Fail ');

        expect(res.statusCode).toBe(200);
        expect(res.headers['content-type']).toBe('text/event-stream');
        expect(parseEvents(res.body)).toEqual([
          {
            event: 'RUN_ERROR',
            data: {
              type: 'RUN_ERROR',
              message:
                'An unexpected error occurred. Contact Coveo support. Documentation URL: https://docs.coveo.com/en/errors/agent/internal_error',
              code: 'AGENT:INTERNAL_ERROR',
            },
          },
        ]);
      });

      it('rejects the request before its stream starts for `reject`', async () => {
        await startServer();
        const {keys, searchSurfaceId} = await startSearch();

        const res = await searchBrands(keys, searchSurfaceId, 'reject');

        expect(res.statusCode).toBe(400);
        expect(res.headers['access-control-allow-origin']).toBe('*');
        expect(JSON.parse(res.body)).toEqual({
          errorCode: 'AGENT:ACTION_NOT_APPLICABLE',
          message: expect.any(String),
        });
      });

      it('leaves the session free, so the next search is answered', async () => {
        await startServer();
        const {keys, searchSurfaceId} = await startSearch();
        await searchBrands(keys, searchSurfaceId, 'fail');
        await searchBrands(keys, searchSurfaceId, 'reject');

        const res = await searchBrands(keys, searchSurfaceId, 'o');
        const brandFacet = statesByNode(parseEvents(res.body))[
          `${searchSurfaceId} /state/facet_brand_2`
        ] as {facetSearch?: {query?: string}};

        expect(res.statusCode).toBe(200);
        expect(brandFacet.facetSearch?.query).toBe('o');
      });

      it.each(['fail', 'reject'])(
        'answers another action whose query is `%s` as usual',
        async (query) => {
          await startServer();
          const {keys, searchSurfaceId} = await startSearch();

          const res = await postSchema({
            message: null,
            ...keys,
            action: {
              name: 'restoreState',
              surfaceId: searchSurfaceId,
              sourceComponentId: 'root',
              context: {query, page: 0, pageSize: 12},
            },
          });

          expect(res.statusCode).toBe(200);
          expect(parseEvents(res.body).map(({event}) => event)).not.toContain('RUN_ERROR');
        }
      );
    });

    it('answers 409 to a request on a session with a request in flight', async () => {
      await startServer();
      const keys = sessionKeys(await initialize());
      const prompt = postSchema({message: 'hello', ...keys});
      await new Promise((resolve) => setTimeout(resolve, 100));

      const conflict = await postSchema({message: 'water sports', ...keys});
      const otherSession = await postSchema({message: 'water sports'});

      expect(conflict.statusCode).toBe(409);
      expect(conflict.headers['access-control-allow-origin']).toBe('*');
      expect(JSON.parse(conflict.body)).toEqual({
        errorCode: 'AGENT:ACTION_IN_FLIGHT',
        message: 'Another turn is in progress for this session.',
      });
      expect(otherSession.statusCode).toBe(200);
      expect((await prompt).statusCode).toBe(200);

      const afterwards = await postSchema({message: 'water sports', ...keys});
      expect(afterwards.statusCode).toBe(200);
    });
  });

  it('returns 400 on schema route when both message and action are absent', async () => {
    await startServer();
    const res = await makeRequest(
      server,
      {
        method: 'POST',
        path: '/converse-schema',
        headers: {'Content-Type': 'application/json'},
      },
      JSON.stringify({trackingId: 'x'})
    );

    expect(res.statusCode).toBe(400);
    expect(JSON.parse(res.body)).toEqual({
      error: 'Missing required field: message or action',
    });
  });
});
