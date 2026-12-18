import {describe, expect, it} from 'vitest';
import {readFileSync} from 'node:fs';
import {
  collectAnnouncements,
  collectSurfaces,
  compareAnnouncements,
  parseSse,
  sessionKeysOf,
  sortDifferences,
  type KnownDifference,
} from './announcements.ts';

const snapshot = (
  messages: unknown[],
  metadata?: Record<string, unknown>,
  {named = true}: {named?: boolean} = {}
) =>
  `${named ? 'event:ACTIVITY_SNAPSHOT\n' : ''}data:${JSON.stringify({
    type: 'ACTIVITY_SNAPSHOT',
    messageId: 'activity-1',
    content: {messages},
    ...(metadata && {metadata}),
  })}\n\n`;

const createSurface = (surfaceId: string, components: string[]) => ({
  version: '1.0',
  createSurface: {
    surfaceId,
    catalogId: 'catalog',
    components: components.map((component, index) => ({id: `node-${index}`, component})),
  },
});

const updateComponents = (surfaceId: string, components: string[]) => ({
  version: '1.0',
  updateComponents: {
    surfaceId,
    components: components.map((component, index) => ({id: `node-${index}`, component})),
  },
});

const announce = (raw: string) => collectAnnouncements(parseSse(raw));

const knownDifferences = (
  JSON.parse(readFileSync(new URL('./known-differences.json', import.meta.url), 'utf8')) as {
    knownDifferences: KnownDifference[];
  }
).knownDifferences;

describe('collectAnnouncements', () => {
  it('keys each announced action by its surface operation and component types, not its id', () => {
    const raw = snapshot(
      [createSurface('surface-a', ['ProductList', 'CommerceSearch', 'ProductList'])],
      {concurrentActions: {'surface-a': {productClick: {logOnly: true}}}}
    );

    expect(announce(raw)).toEqual([
      {
        kind: 'concurrentActions',
        action: 'productClick',
        operation: 'createSurface',
        components: ['CommerceSearch', 'ProductList'],
        policy: {logOnly: true},
      },
    ]);
  });

  it('reads turn-opening actions, with an empty policy', () => {
    const raw = snapshot([updateComponents('bar', ['NextActionsBar'])], {
      turnOpeningActions: {bar: ['selectAction', 'selectSearchOption']},
    });

    expect(announce(raw)).toEqual([
      {
        kind: 'turnOpeningActions',
        action: 'selectAction',
        operation: 'updateComponents',
        components: ['NextActionsBar'],
        policy: {},
      },
      {
        kind: 'turnOpeningActions',
        action: 'selectSearchOption',
        operation: 'updateComponents',
        components: ['NextActionsBar'],
        policy: {},
      },
    ]);
  });

  it('counts a surface created and updated in one snapshot as created, with every component type', () => {
    const raw = snapshot(
      [createSurface('shell', ['Shell']), updateComponents('shell', ['InstantProducts'])],
      {concurrentActions: {shell: {fetchSuggestions: {}}}}
    );

    expect(announce(raw)).toEqual([
      expect.objectContaining({
        operation: 'createSurface',
        components: ['InstantProducts', 'Shell'],
      }),
    ]);
  });

  it('keys an announcement for a surface the snapshot does not carry under the none operation', () => {
    const raw = snapshot([], {concurrentActions: {shell: {fetchSuggestions: {}}}});

    expect(announce(raw)).toEqual([
      expect.objectContaining({operation: 'none', components: [], action: 'fetchSuggestions'}),
    ]);
  });

  it('reads an unnamed snapshot frame by its type', () => {
    const raw = snapshot(
      [createSurface('s', ['ProductList'])],
      {concurrentActions: {s: {productClick: {logOnly: true}}}},
      {named: false}
    );

    expect(announce(raw)).toHaveLength(1);
  });

  it('ignores other events and snapshots without announcements', () => {
    const raw =
      'event:RUN_STARTED\ndata:{"type":"RUN_STARTED","metadata":{"concurrentActions":{"s":{"a":{}}}}}\n\n' +
      snapshot([createSurface('s', ['ProductList'])]) +
      'data:not json\n\n';

    expect(announce(raw)).toEqual([]);
  });
});

describe('collectSurfaces', () => {
  it('lists the operation and component types of each surface, whether announced or not', () => {
    const raw =
      snapshot([createSurface('a', ['ProductList', 'CommerceSearch'])]) +
      snapshot([updateComponents('b', ['Text'])], undefined, {named: false});

    expect(collectSurfaces(parseSse(raw))).toEqual(
      new Set(['createSurface [CommerceSearch, ProductList]', 'updateComponents [Text]'])
    );
  });
});

describe('parseSse', () => {
  it.each([
    ['its event line', 'event:RUN_FINISHED'],
    ['its data', 'event:RUN_FINISHED\ndata:{"type":"RUN_FI'],
    ['its terminating blank line', 'event:RUN_FINISHED\ndata:{"type":"RUN_FINISHED"}\n'],
  ])('leaves out a last event cut off after %s', (_case, cutOff) => {
    const events = parseSse(`event:RUN_STARTED\ndata:{"type":"RUN_STARTED"}\n\n${cutOff}`);

    expect(events.map(({name}) => name)).toEqual(['RUN_STARTED']);
  });

  it('leaves out a frame without data, which an event stream does not dispatch', () => {
    expect(parseSse('event:RUN_FINISHED\n\n')).toEqual([]);
  });

  it('keeps a named frame whose data is not JSON, with empty data', () => {
    expect(parseSse('event:error\ndata:upstream failed\n\n')).toEqual([{name: 'error', data: {}}]);
  });
});

describe('sessionKeysOf', () => {
  it('returns the keys of the last event that carries both', () => {
    const events = parseSse(
      'event:turn_started\ndata:{"conversationSessionId":"s1","conversationToken":"t1"}\n\n' +
        'event:RUN_STARTED\ndata:{"type":"RUN_STARTED","conversationSessionId":"s1"}\n\n' +
        'event:RUN_STARTED\ndata:{"type":"RUN_STARTED","conversationSessionId":"s2","conversationToken":"t2"}\n\n'
    );

    expect(sessionKeysOf(events)).toEqual({conversationSessionId: 's2', conversationToken: 't2'});
  });

  it('returns undefined when no event carries them', () => {
    expect(sessionKeysOf(parseSse('data:{"type":"RUN_STARTED"}\n\n'))).toBeUndefined();
  });
});

describe('compareAnnouncements', () => {
  const shell = (policy: Record<string, unknown>) =>
    announce(
      snapshot([createSurface('shell-1', ['InstantProducts'])], {
        concurrentActions: {'shell-1': {fetchInstantProducts: policy}},
      })
    );

  it('finds no difference when both sides announce the same actions on surfaces with other ids', () => {
    const mock = announce(
      snapshot([createSurface('mock-shell', ['InstantProducts'])], {
        concurrentActions: {'mock-shell': {fetchInstantProducts: {cache: {ttlMs: 60000}}}},
      })
    );

    expect(compareAnnouncements(mock, shell({cache: {ttlMs: 60000}}))).toEqual({
      onlyMock: [],
      onlyGateway: [],
      policies: [],
    });
  });

  it('reports the announcements only one side makes', () => {
    const mock = announce(
      snapshot([createSurface('s', ['ProductList'])], {
        concurrentActions: {s: {productClick: {logOnly: true}}},
      })
    );
    const gateway = announce(
      snapshot([createSurface('s', ['QuerySuggestions'])], {
        concurrentActions: {s: {fetchSuggestions: {}}},
      })
    );

    const differences = compareAnnouncements(mock, gateway);

    expect(differences.onlyMock).toEqual([expect.objectContaining({action: 'productClick'})]);
    expect(differences.onlyGateway).toEqual([
      expect.objectContaining({action: 'fetchSuggestions'}),
    ]);
    expect(differences.policies).toEqual([]);
  });

  it('reports an action both sides announce under different policies', () => {
    const differences = compareAnnouncements(
      shell({cache: {ttlMs: 60000}}),
      shell({cache: {ttlMs: 30000}})
    );

    expect(differences.policies).toEqual([
      {
        key: 'concurrentActions fetchInstantProducts on createSurface [InstantProducts]',
        mock: [expect.objectContaining({policy: {cache: {ttlMs: 60000}}})],
        gateway: [expect.objectContaining({policy: {cache: {ttlMs: 30000}}})],
      },
    ]);
  });

  it('ignores the order of the keys of a policy', () => {
    const differences = compareAnnouncements(
      shell({logOnly: false, cache: {ttlMs: 1}}),
      shell({cache: {ttlMs: 1}, logOnly: false})
    );

    expect(differences.policies).toEqual([]);
  });

  it('reports a repeated announcement once', () => {
    const repeated = [...shell({}), ...shell({})];

    expect(compareAnnouncements(repeated, []).onlyMock).toHaveLength(1);
  });

  it('keys the same action on surfaces with other component types apart', () => {
    const differences = compareAnnouncements(
      announce(
        snapshot([createSurface('s', ['ProductList'])], {
          concurrentActions: {s: {productClick: {logOnly: true}}},
        })
      ),
      announce(
        snapshot([createSurface('s', ['ProductCarousel'])], {
          concurrentActions: {s: {productClick: {logOnly: true}}},
        })
      )
    );

    expect(differences.onlyMock).toHaveLength(1);
    expect(differences.onlyGateway).toHaveLength(1);
  });
});

describe('sortDifferences', () => {
  const bothDraw = (...keys: string[]) => ({mock: new Set(keys), gateway: new Set(keys)});
  const productSurface = (components: string[], policy: Record<string, unknown>) =>
    announce(
      snapshot([createSurface('s', components)], {
        concurrentActions: {s: {productClick: policy, updateCart: policy}},
      })
    );

  it('explains the log-only actions only the mock announces with the known difference', () => {
    const sorted = sortDifferences(
      'prompt "kayak"',
      compareAnnouncements(productSurface(['CommerceSearch', 'ProductList'], {logOnly: true}), []),
      knownDifferences,
      bothDraw('createSurface [CommerceSearch, ProductList]')
    );

    expect(sorted).toHaveLength(2);
    expect(sorted.every(({known}) => known === knownDifferences[0])).toBe(true);
  });

  it('leaves them unknown when the gateway draws no such surface', () => {
    const sorted = sortDifferences(
      'prompt "kayak"',
      compareAnnouncements(productSurface(['CommerceSearch', 'ProductList'], {logOnly: true}), []),
      knownDifferences,
      {mock: new Set(['createSurface [CommerceSearch, ProductList]']), gateway: new Set()}
    );

    expect(sorted.map(({known}) => known)).toEqual([undefined, undefined]);
  });

  it.each([
    ['the gateway announces them', 'onlyGateway'],
    ['the policy is not log-only', 'onlyMock'],
  ] as const)('leaves them unknown when %s', (_case, side) => {
    const announcements = productSurface(
      ['ProductList'],
      side === 'onlyMock' ? {} : {logOnly: true}
    );
    const differences =
      side === 'onlyMock'
        ? compareAnnouncements(announcements, [])
        : compareAnnouncements([], announcements);

    const sorted = sortDifferences(
      'prompt "kayak"',
      differences,
      knownDifferences,
      bothDraw('createSurface [ProductList]')
    );

    expect(sorted.map(({known}) => known)).toEqual([undefined, undefined]);
  });

  it('leaves an action unknown on a surface whose components do not dispatch it', () => {
    const sorted = sortDifferences(
      'prompt "kayak"',
      compareAnnouncements(
        announce(
          snapshot([createSurface('s', ['CommerceSearch', 'ProductList'])], {
            concurrentActions: {s: {documentClick: {logOnly: true}}},
          })
        ),
        []
      ),
      knownDifferences,
      bothDraw('createSurface [CommerceSearch, ProductList]')
    );

    expect(sorted.map(({known}) => known)).toEqual([undefined]);
  });

  it('explains documentClick on a comparison surface', () => {
    const sorted = sortDifferences(
      'prompt "kayak"',
      compareAnnouncements(
        announce(
          snapshot([createSurface('s', ['ComparisonTable'])], {
            concurrentActions: {s: {documentClick: {logOnly: true}}},
          })
        ),
        []
      ),
      knownDifferences,
      bothDraw('createSurface [ComparisonTable]')
    );

    expect(sorted.map(({known}) => known)).toEqual([knownDifferences[0]]);
  });

  it('leaves them unknown on a surface without a product or document component', () => {
    const sorted = sortDifferences(
      'prompt "kayak"',
      compareAnnouncements(productSurface(['Text'], {logOnly: true}), []),
      knownDifferences,
      bothDraw('createSurface [Text]')
    );

    expect(sorted.map(({known}) => known)).toEqual([undefined, undefined]);
  });

  it('matches a known difference only in the steps it names', () => {
    const known: KnownDifference = {reason: 'r', difference: 'onlyMock', steps: ['initialize']};
    const differences = compareAnnouncements(productSurface(['ProductList'], {}), []);

    const surfaces = bothDraw('createSurface [ProductList]');

    expect(sortDifferences('initialize', differences, [known], surfaces)[0].known).toBe(known);
    expect(
      sortDifferences('prompt "kayak"', differences, [known], surfaces)[0].known
    ).toBeUndefined();
  });

  it('describes a policy difference with both policies', () => {
    const sorted = sortDifferences(
      'initialize',
      compareAnnouncements(
        productSurface(['ProductList'], {logOnly: true}),
        productSurface(['ProductList'], {})
      ),
      [],
      bothDraw('createSurface [ProductList]')
    );

    expect(sorted[0]).toEqual({
      step: 'initialize',
      difference: 'policies',
      key: 'concurrentActions productClick on createSurface [ProductList]',
      detail: 'mock {"logOnly":true}, gateway {}',
      known: undefined,
    });
  });
});
