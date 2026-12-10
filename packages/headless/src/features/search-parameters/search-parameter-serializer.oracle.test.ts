/*
This oracle owns the promise that a search's parameters survive a trip through the URL: the
fragment that `buildSearchParameterSerializer().serialize` writes, and that `UrlManager.state`
exposes, reads back through `deserialize`, which `UrlManager` and `synchronize` call, as the same
parameters. It owns `search-parameter-serializer.ts#buildSearchParameterSerializer`.

```ts
deserialize(serialize(params)) // → params, for every valid SearchParameters
deserialize(serialize({q: 'a', f: {author: [1]}, zz: 'b'})) // → {q: 'a'}: invalid parts left out
serialize({q: 'hi \uD83D'}) // → a string; it does not throw
deserialize('q=50%&tab=All') // → {tab: 'All'}: the pair that cannot be decoded is ignored
```

Facet values are URL-encoded, so a facet value of `'a&b'` is safe. A facet id is the same kind of
string, and a URL has no idea which side of `f-<id>=` a character came from: an id of `'a&b'`
written as-is ends the pair early, and the URL comes back holding a different facet.

The fragment is a list of pairs joined by `&`. A basic pair is `key=value`; a facet pair is
`kind-id=value,value`, and a range is `start..end`, or `start...end` when the end is inclusive.
Three parts make the promise hard to keep: the delimiters (`&`, `=`, `-`, `,`, `..`), which every
id and value must survive; the casts, which turn text back into booleans, integers, ranges, and
dates; and the facet records, whose ids are arbitrary keys, `__proto__` included.

Round trip: for every SearchParameters whose strings are well formed, whose facet ids are non-empty,
whose facet value lists are non-empty, whose numbers are finite and not -0, whose ranges are
`selected` with a boolean `endInclusive`, and whose dates are Search API dates from 1401 or relative
dates, `deserialize(serialize(params))` equals `params`. The authority is the unit test "can
serialize and deserialize all search parameters" (search-parameter-serializer.test.ts:438), the
`SearchParameters` docs ("the key is the facet id"; for `mnf`, "the value is the selected numeric
range"), and the `UrlManager` contract of restoring a search from its URL. A break shows up as a
reload or a shared link that selects a different facet, or none.

Invalid parts are left out: for every valid parameter set mixed with unknown keys, a string facet
holding a non-string, or a range without a start or an end, the URL holds one pair per valid basic
key and per facet id of a kind with no invalid entry, and nothing else; read back, with unknown
pairs and invalid range pairs appended, it gives the valid set, and a facet id whose appended
ranges are all invalid holds an empty list. The unit tests state each part: "does not include
invalid keys", "when the #f parameter contains invalid values, it does not include it", the #nf and
#df tests for ranges without start or end, "removes keys that are invalid", and the deserializer
tests for a range with a non-numeric value, an invalid date format, or one bound.

Serialize returns: for every SearchParameters value, lone surrogates and empty lists included,
`serialize` returns a string, since its contract returns one.

Deserialize returns: for every string, `deserialize` returns. Decision by Louis Bompart (GitHub
louis-bompart), 2026-12-10: a malformed fragment drops only its broken part; a pair whose value
cannot be percent-decoded is ignored, and every other pair is read as usual.

The model of each law is the parameters the history started from, with the invalid parts taken
out for the second law: the URL adds nothing and loses nothing. Constructed histories put a
delimiter in a facet id, name a facet `__proto__`, use `mnf`, mix inclusive and exclusive ranges
and both kinds of date, and break one pair of an otherwise valid fragment. The driver calls the
real serializer and records the restored parameters as plain data, or the error it threw; the
check compares them with the model.

Limits: the round trip leaves out empty facet records and value lists, `-0`, non-finite range
bounds, non-integer page numbers, empty facet ids, and lone surrogates, whose restored form no law
states yet. The invalid-parts law poisons only `f`, `nf`, and `df`, the kinds the unit tests cover.
When a key appears twice in a fragment, which one wins is not stated. The documented example
format `f[author]=Cervantes` is not read.
*/
import {differs, oracleProperty, pass} from '@tanstack/oracles';
import fc from 'fast-check';
import type {SearchParameters} from './search-parameter-actions.js';
import {buildSearchParameterSerializer} from './search-parameter-serializer.js';

type Range = {start: number | string; end: number | string; endInclusive: boolean; state: string};
type Params = Record<string, unknown>;

const stringFacetKinds = ['f', 'fExcluded', 'cf', 'sf', 'af'] as const;
const rangeFacetKinds = ['nf', 'df'] as const;

// The history's strings: well formed for the round trip, any UTF-16 for "serialize returns".
const text = fc.string({unit: 'binary', maxLength: 12});
const codeUnit = fc.integer({min: 0, max: 0xffff}).map(
  (n) => String.fromCharCode(n),
  (s) => {
    if (typeof s !== 'string' || s.length !== 1) throw new Error('not one code unit');
    return s.charCodeAt(0);
  }
);
const anyText = fc.string({unit: codeUnit, maxLength: 12});
const facetId = fc.string({unit: 'binary', minLength: 1, maxLength: 10});

const finite = fc.double({noNaN: true, noDefaultInfinity: true}).filter((x) => !Object.is(x, -0));
const numericRange = fc.record({
  start: finite,
  end: finite,
  endInclusive: fc.boolean(),
  state: fc.constant('selected'),
});

const pad = (n: number, width: number) => String(n).padStart(width, '0');
const absoluteDate = fc
  .tuple(
    fc.integer({min: 1401, max: 9999}),
    fc.integer({min: 1, max: 12}),
    fc.integer({min: 1, max: 28}),
    fc.integer({min: 0, max: 23}),
    fc.integer({min: 0, max: 59}),
    fc.integer({min: 0, max: 59})
  )
  .map(
    ([y, mo, d, h, mi, s]) =>
      `${pad(y, 4)}/${pad(mo, 2)}/${pad(d, 2)}@${pad(h, 2)}:${pad(mi, 2)}:${pad(s, 2)}`,
    (value) => {
      const m =
        typeof value === 'string' && /^(\d{4})\/(\d\d)\/(\d\d)@(\d\d):(\d\d):(\d\d)$/.exec(value);
      if (!m) throw new Error('not an absolute date');
      return m.slice(1).map(Number) as [number, number, number, number, number, number];
    }
  );
const relativeDate = fc.oneof(
  fc.constant('now'),
  fc
    .tuple(
      fc.constantFrom<string>('past', 'next'),
      fc.integer({min: 1, max: 100}),
      fc.constantFrom<string>('minute', 'hour', 'day', 'week', 'month', 'quarter', 'year')
    )
    .map(
      ([period, amount, unit]) => `${period}-${amount}-${unit}`,
      (value) => {
        const m = typeof value === 'string' && /^(past|next)-(\d+)-([a-z]+)$/.exec(value);
        if (!m) throw new Error('not a relative date');
        return [m[1], Number(m[2]), m[3]] as [string, number, string];
      }
    )
);
const dateRange = fc.record({
  start: fc.oneof(absoluteDate, relativeDate),
  end: fc.oneof(absoluteDate, relativeDate),
  endInclusive: fc.boolean(),
  state: fc.constant('selected'),
});

const facets = <T>(values: fc.Arbitrary<T>) =>
  fc.dictionary(facetId, values, {minKeys: 1, maxKeys: 3});

/** The round trip's domain: every key of SearchParameters, each one optional. */
const validParams: fc.Arbitrary<Params> = fc.record(
  {
    q: text,
    aq: text,
    cq: text,
    sortCriteria: text,
    tab: text,
    enableQuerySyntax: fc.boolean(),
    debug: fc.boolean(),
    firstResult: fc.maxSafeInteger(),
    numberOfResults: fc.maxSafeInteger(),
    f: facets(fc.array(text, {minLength: 1, maxLength: 3})),
    fExcluded: facets(fc.array(text, {minLength: 1, maxLength: 3})),
    cf: facets(fc.array(text, {minLength: 1, maxLength: 3})),
    sf: facets(fc.array(text, {minLength: 1, maxLength: 3})),
    af: facets(fc.array(text, {minLength: 1, maxLength: 3})),
    nf: facets(fc.array(numericRange, {minLength: 1, maxLength: 3})),
    df: facets(fc.array(dateRange, {minLength: 1, maxLength: 3})),
    mnf: facets(numericRange),
  },
  {requiredKeys: []}
);

/** The type's whole domain, for "serialize returns": any UTF-16, any number, empty lists. */
const anyParams: fc.Arbitrary<Params> = fc.record(
  {
    q: anyText,
    aq: anyText,
    tab: anyText,
    firstResult: fc.double(),
    f: fc.dictionary(anyText, fc.array(anyText, {maxLength: 3}), {maxKeys: 3}),
    cf: fc.dictionary(anyText, fc.array(anyText, {maxLength: 3}), {maxKeys: 3}),
    nf: fc.dictionary(
      anyText,
      fc.array(
        fc.record({
          start: fc.double(),
          end: fc.double(),
          endInclusive: fc.boolean(),
          state: fc.constant('selected'),
        }),
        {maxLength: 2}
      ),
      {maxKeys: 2}
    ),
    mnf: fc.dictionary(
      anyText,
      fc.record({
        start: fc.double(),
        end: fc.double(),
        endInclusive: fc.boolean(),
        state: fc.constant('selected'),
      }),
      {maxKeys: 2}
    ),
  },
  {requiredKeys: []}
);

/** Copies production's result into plain data, own enumerable keys only, as a caller reads it. */
function toData(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(toData);
  if (value !== null && typeof value === 'object') {
    return Object.fromEntries(Object.keys(value).map((k) => [k, toData((value as Params)[k])]));
  }
  return value;
}

function errorOf(error: unknown) {
  return {threw: error instanceof Error ? `${error.name}: ${error.message}` : String(error)};
}

/** A generated facet record with one facet added, kept within the generator's three keys. */
const withFacet = (record: unknown, id: string, value: unknown): Params =>
  Object.fromEntries([
    ...Object.entries((record as Params | undefined) ?? {})
      .filter(([k]) => k !== id)
      .slice(0, 1),
    [id, value],
  ]);

const ids = (params: Params, kinds: ReadonlyArray<string>) =>
  kinds.flatMap((k) => Object.keys((params[k] as Params | undefined) ?? {}));

// ---------------------------------------------------------------------------------------------
// Round trip
// ---------------------------------------------------------------------------------------------

oracleProperty({
  id: 'search-url-round-trip',
  owns: [
    'src/features/search-parameters/search-parameter-serializer.ts#buildSearchParameterSerializer',
  ],
  law: {
    statement:
      'For every valid SearchParameters (well-formed strings, non-empty facet ids and value lists, finite non -0 numbers, integer page numbers, selected ranges with a boolean endInclusive, Search API dates from 1401 or relative dates), deserialize(serialize(params)) equals params.',
    authority:
      'search-parameter-serializer.test.ts:438 "can serialize and deserialize all search parameters"; SearchParameters docs in search-parameter-actions.ts ("the key is the facet id"; mnf: "the value is the selected numeric range"); the UrlManager contract of restoring a search from its URL fragment.',
    limits:
      'Empty facet records and value lists, -0, non-finite bounds, non-integer page numbers, empty facet ids, and lone surrogates are outside the domain. Duplicate keys in a fragment are not generated.',
  },
  histories: {
    arbitrary: validParams,
    runs: 100,
    fixedSeeds: [20261210],
    states: [
      'facet id with a URL delimiter',
      'facet id named like a prototype property',
      'manual numeric range',
      'inclusive and exclusive range ends',
      'absolute and relative dates',
    ],
    constructed: [
      {
        name: 'delimiters in facet ids',
        enters: ['facet id with a URL delimiter'],
        build: (g): Params => ({
          ...g,
          f: withFacet(g.f, 'a&b', ['x']),
          cf: withFacet(g.cf, 'a=b', ['y', 'z']),
          nf: withFacet(g.nf, 'p&q=r', [
            {start: 1, end: 2, endInclusive: false, state: 'selected'},
          ]),
        }),
      },
      {
        name: 'a facet named __proto__',
        enters: ['facet id named like a prototype property'],
        build: (g): Params => ({
          ...g,
          f: withFacet(g.f, '__proto__', ['v']),
        }),
      },
      {
        name: 'manual numeric ranges',
        enters: ['manual numeric range'],
        build: (g): Params => ({
          ...g,
          mnf: withFacet(g.mnf, 'price', {
            start: -1.5,
            end: 20,
            endInclusive: true,
            state: 'selected',
          }),
        }),
      },
      {
        name: 'every key, both range ends, both date kinds',
        enters: ['inclusive and exclusive range ends', 'absolute and relative dates'],
        build: (): Params => ({
          q: 'a&b=c,d%',
          aq: '@x==y',
          cq: '',
          sortCriteria: 'relevancy',
          tab: 'All',
          enableQuerySyntax: true,
          debug: false,
          firstResult: 20,
          numberOfResults: 10,
          f: {author: ['a,b', 'c']},
          fExcluded: {source: ['x']},
          cf: {geo: ['Canada', 'Québec']},
          sf: {type: ['pdf']},
          af: {lang: ['en']},
          nf: {
            size: [
              {start: 0, end: 0.5, endInclusive: false, state: 'selected'},
              {start: -10, end: 1e21, endInclusive: true, state: 'selected'},
            ],
          },
          df: {
            created: [
              {start: '2010/01/01@05:00:00', end: 'now', endInclusive: true, state: 'selected'},
              {start: 'past-1-year', end: 'next-2-week', endInclusive: false, state: 'selected'},
            ],
          },
        }),
      },
    ],
  },
  reached: (params) => {
    const all = ids(params, [...stringFacetKinds, ...rangeFacetKinds, 'mnf']);
    const ranges = Object.values((params.nf as Record<string, Range[]> | undefined) ?? {}).flat();
    const dates = Object.values((params.df as Record<string, Range[]> | undefined) ?? {})
      .flat()
      .flatMap((r) => [r.start, r.end]) as string[];
    const isAbsolute = (d: string) => d.includes('@');
    return [
      ...(all.some((id) => /[&=]/.test(id)) ? ['facet id with a URL delimiter'] : []),
      ...(all.includes('__proto__') ? ['facet id named like a prototype property'] : []),
      ...(Object.keys((params.mnf as Params | undefined) ?? {}).length > 0
        ? ['manual numeric range']
        : []),
      ...(ranges.some((r) => r.endInclusive) && ranges.some((r) => !r.endInclusive)
        ? ['inclusive and exclusive range ends']
        : []),
      ...(dates.some(isAbsolute) && dates.some((d) => !isAbsolute(d))
        ? ['absolute and relative dates']
        : []),
    ];
  },
  // The URL adds nothing and loses nothing: the owed result is the parameters themselves.
  model: (params) => toData(params),
  driver: (params, observe) => {
    const {serialize, deserialize} = buildSearchParameterSerializer();
    try {
      const fragment = serialize(params as SearchParameters);
      observe('restored', toData(deserialize(fragment)));
    } catch (error) {
      observe('restored', errorOf(error));
    }
  },
  check: (_params, observations, expected) =>
    differs(
      'restored',
      'round trip',
      observations.find((o) => o.checkpoint === 'restored')?.value,
      expected
    ) ?? pass,
  calibrations: [
    {
      name: 'a restored URL that lost one facet kind',
      law: 'round trip',
      history: {constructed: 'every key, both range ends, both date kinds'},
      corrupt: (trace) =>
        trace.map((o) => {
          const {f: _lost, ...rest} = o.value as Params;
          return {...o, value: rest};
        }),
    },
    {
      name: 'a range whose inclusive end came back exclusive',
      law: 'round trip',
      history: {constructed: 'every key, both range ends, both date kinds'},
      corrupt: (trace) =>
        trace.map((o) => {
          const value = o.value as {nf: Record<string, Range[]>};
          return {
            ...o,
            value: {
              ...value,
              nf: {...value.nf, size: value.nf.size.map((r) => ({...r, endInclusive: false}))},
            },
          };
        }),
    },
  ],
});

// ---------------------------------------------------------------------------------------------
// Invalid parts are left out
// ---------------------------------------------------------------------------------------------

type BadRange = {kind: 'nf' | 'df'; id: string; ranges: string[]};
type PoisonHistory = {
  params: Params;
  poisoned: Array<'f' | 'nf' | 'df'>;
  missing: 'start' | 'end';
  unknownKeys: Record<string, string>;
  unknownPairs: Array<[string, string]>;
  badRanges: BadRange[];
};

// An unknown key starts with '~', which no valid key or facet prefix does, and holds no '&' or '='.
const unknownKey = fc
  .string({unit: fc.constantFrom(...'abcdefghijklmnopqrstuvwxyz0123456789-_.'), maxLength: 8})
  .map(
    (s) => `~${s}`,
    (v) => {
      if (typeof v !== 'string' || !v.startsWith('~')) throw new Error('not an unknown key');
      return v.slice(1);
    }
  );

// Range text a fragment can carry that is no range: a bound that is not a number, a lone number,
// a date that is not a Search API date or a relative date, a date before 1401 (absolute or relative), or a relative date
// with no amount.
const badNumericRange = fc.constantFrom('0..a', 'a..1', '0', '', '1...b', '..2');
const badDateRange = fc.constantFrom(
  '2010/01/01@05:00:00..a',
  '2010/01/01@05:00:00',
  'a...now',
  '1400/12/31@23:59:59..now',
  'past-0-year..now',
  'now..next-0-day',
  'past-1-eon..now',
  'past-700-year..now'
);
const badRange: fc.Arbitrary<BadRange> = fc.oneof(
  fc.record({
    kind: fc.constant('nf' as const),
    id: fc.string({unit: fc.constantFrom(...'abcxyz'), minLength: 1, maxLength: 3}),
    ranges: fc.array(badNumericRange, {minLength: 1, maxLength: 2}),
  }),
  fc.record({
    kind: fc.constant('df' as const),
    id: fc.string({unit: fc.constantFrom(...'abcxyz'), minLength: 1, maxLength: 3}),
    ranges: fc.array(badDateRange, {minLength: 1, maxLength: 2}),
  })
);

const poisonHistory: fc.Arbitrary<PoisonHistory> = fc.record({
  params: validParams,
  poisoned: fc.subarray(['f', 'nf', 'df'] as Array<'f' | 'nf' | 'df'>),
  missing: fc.constantFrom('start' as const, 'end' as const),
  unknownKeys: fc.dictionary(unknownKey, text, {maxKeys: 2}),
  unknownPairs: fc.array(fc.tuple(unknownKey, unknownKey), {maxLength: 2}),
  badRanges: fc.array(badRange, {maxLength: 2}),
});

// The invalid entry the unit tests name for each kind: a non-string facet value, or a range that
// lacks its start or its end.
const poisonOf = (kind: 'f' | 'nf' | 'df', missing: 'start' | 'end') => {
  if (kind === 'f') return [1];
  const bound = kind === 'nf' ? 10 : '2010/01/01@05:00:00';
  return [missing === 'end' ? {start: bound} : {end: bound}];
};

/** The kind of each pair in a fragment: the text before its first `-` or `=`. */
const pairKinds = (fragment: string) =>
  fragment === '' ? [] : fragment.split('&').map((pair) => pair.split('=')[0].split('-')[0]);

oracleProperty({
  id: 'search-url-invalid-parts-left-out',
  owns: [
    'src/features/search-parameters/search-parameter-serializer.ts#buildSearchParameterSerializer',
  ],
  law: {
    statement:
      'For every valid SearchParameters mixed with unknown keys, a string facet holding a non-string value, or a range facet holding a range without a start or an end, serialize writes one pair for each valid basic key and each facet id of a kind with no invalid entry, and nothing else. For every such fragment with unknown pairs and invalid range pairs appended, deserialize returns those valid parameters, and each facet id whose appended ranges are all invalid holds an empty list.',
    authority:
      'search-parameter-serializer.test.ts:36 "does not include invalid keys", :63 "when the #f parameter contains invalid values, it does not include it", :79-128 the #nf and #df ranges without start or end, :158 "removes keys that are invalid", :327-431 "when a numeric (date) facet range contains a non-numeric value (an invalid format, one number), the deserializer sets the values for the facetId to an empty array".',
    limits:
      "Only f, nf, and df are poisoned: the unit tests state the rule for those kinds. An appended range pair holds only invalid ranges; a pair that mixes valid and invalid ranges is not generated. A date before 1401 and a relative date with an amount of 0 are invalid as the Search API's limits make them. The valid part has the round trip law's domain and limits.",
  },
  histories: {
    arbitrary: poisonHistory,
    runs: 100,
    fixedSeeds: [20261210],
    states: [
      'string facet poisoned',
      'range missing its end',
      'range missing its start',
      'unknown key and unknown pair',
      'invalid numeric range in a fragment',
      'invalid date range in a fragment',
    ],
    constructed: [
      {
        name: 'every kind poisoned, unknown keys and pairs, invalid ranges',
        enters: [
          'string facet poisoned',
          'range missing its end',
          'unknown key and unknown pair',
          'invalid numeric range in a fragment',
          'invalid date range in a fragment',
        ],
        build: (g): PoisonHistory => ({
          params: g.params,
          poisoned: ['f', 'nf', 'df'],
          missing: 'end',
          unknownKeys: {...withFacet(g.unknownKeys, '~invalid', 'b')} as Record<string, string>,
          unknownPairs: [...g.unknownPairs.slice(0, 1), ['~x', '~y']],
          badRanges: [
            {kind: 'nf', id: 'a', ranges: ['0..a']},
            {kind: 'df', id: 'b', ranges: ['past-0-year..now', '1400/12/31@23:59:59..now']},
          ],
        }),
      },
      {
        name: 'a numeric range missing its start',
        enters: ['range missing its start'],
        build: (g): PoisonHistory => ({...g, poisoned: ['nf'], missing: 'start'}),
      },
    ],
  },
  reached: (h) => [
    ...(h.poisoned.includes('f') ? ['string facet poisoned'] : []),
    ...(h.poisoned.some((k) => k !== 'f')
      ? [h.missing === 'end' ? 'range missing its end' : 'range missing its start']
      : []),
    ...(Object.keys(h.unknownKeys).length > 0 && h.unknownPairs.length > 0
      ? ['unknown key and unknown pair']
      : []),
    ...(h.badRanges.some((r) => r.kind === 'nf') ? ['invalid numeric range in a fragment'] : []),
    ...(h.badRanges.some((r) => r.kind === 'df') ? ['invalid date range in a fragment'] : []),
  ],
  // The fragment holds one pair per valid basic key and per facet id of a kind left in; the
  // restored parameters are that valid part, and an appended invalid range pair, read last,
  // leaves its facet id with no ranges.
  model: (h) => {
    const kept = Object.entries(h.params).filter(([k]) => !h.poisoned.includes(k as 'f'));
    const fragment = kept
      .flatMap(([k, v]) =>
        (stringFacetKinds as ReadonlyArray<string>).includes(k) ||
        k === 'nf' ||
        k === 'df' ||
        k === 'mnf'
          ? Object.keys(v as Params).map(() => k)
          : [k]
      )
      .sort();
    const restored = toData(Object.fromEntries(kept)) as Record<string, Params>;
    for (const {kind, id} of h.badRanges) {
      restored[kind] = {...restored[kind], [id]: []};
    }
    return {fragment, restored};
  },
  driver: (h, observe) => {
    const mixed: Params = {...h.params, ...h.unknownKeys};
    for (const kind of h.poisoned) {
      mixed[kind] = {
        ...((h.params[kind] as Params | undefined) ?? {}),
        poisoned: poisonOf(kind, h.missing),
      };
    }
    const {serialize, deserialize} = buildSearchParameterSerializer();
    try {
      const written = serialize(mixed as SearchParameters);
      observe('fragment', pairKinds(written).sort());
      const fragment = [
        written,
        ...h.unknownPairs.map(([k, v]) => `${k}=${v}`),
        ...h.badRanges.map(({kind, id, ranges}) => `${kind}-${id}=${ranges.join(',')}`),
      ]
        .filter((part) => part !== '')
        .join('&');
      observe('restored', toData(deserialize(fragment)));
    } catch (error) {
      observe('restored', errorOf(error));
    }
  },
  check: (_h, observations, expected) => {
    const seen = (checkpoint: string) =>
      observations.find((o) => o.checkpoint === checkpoint)?.value;
    return (
      differs('fragment', 'invalid parts left out', seen('fragment'), expected.fragment) ??
      differs('restored', 'invalid parts left out', seen('restored'), expected.restored) ??
      pass
    );
  },
  calibrations: [
    {
      name: 'an unknown key written into the URL',
      law: 'invalid parts left out',
      history: {constructed: 'every kind poisoned, unknown keys and pairs, invalid ranges'},
      corrupt: (trace) =>
        trace.map((o) =>
          o.checkpoint === 'fragment'
            ? {...o, value: [...(o.value as string[]), '~invalid'].sort()}
            : o
        ),
    },
    {
      name: 'an unknown key that came back',
      law: 'invalid parts left out',
      history: {constructed: 'every kind poisoned, unknown keys and pairs, invalid ranges'},
      corrupt: (trace) =>
        trace.map((o) =>
          o.checkpoint === 'restored' ? {...o, value: {...(o.value as Params), '~invalid': 'b'}} : o
        ),
    },
    {
      name: 'an invalid date range read as a range',
      law: 'invalid parts left out',
      history: {constructed: 'every kind poisoned, unknown keys and pairs, invalid ranges'},
      corrupt: (trace) =>
        trace.map((o) =>
          o.checkpoint === 'restored'
            ? {
                ...o,
                value: {
                  ...(o.value as Params),
                  df: {
                    b: [{start: 'past-0-year', end: 'now', endInclusive: false, state: 'selected'}],
                  },
                },
              }
            : o
        ),
    },
  ],
});

// ---------------------------------------------------------------------------------------------
// Serialize returns
// ---------------------------------------------------------------------------------------------

oracleProperty({
  id: 'search-url-serialize-returns',
  owns: [
    'src/features/search-parameters/search-parameter-serializer.ts#buildSearchParameterSerializer',
  ],
  law: {
    statement:
      'For every SearchParameters value, including strings with lone surrogates, empty facet ids and value lists, and any number, serialize returns a string.',
    authority:
      'The contract of serialize, whose result is a string (UrlManager.state.fragment); SearchParameters types q, aq, tab, facet ids and values as string and range bounds as number.',
    limits:
      'This law states only that serialize returns a string. What a lone surrogate reads back as is not stated.',
  },
  histories: {
    arbitrary: anyParams,
    runs: 100,
    fixedSeeds: [20261210],
    states: [
      'lone surrogate in the query',
      'lone surrogate in a facet value',
      'lone surrogate in a facet id',
    ],
    constructed: [
      {
        name: 'half an emoji everywhere',
        enters: [
          'lone surrogate in the query',
          'lone surrogate in a facet value',
          'lone surrogate in a facet id',
        ],
        build: (g): Params => ({
          ...g,
          q: 'hi \uD83D',
          f: withFacet(g.f, 'author', ['\uDE00x']),
          cf: withFacet(g.cf, 'geo\uD83D', ['Canada']),
        }),
      },
    ],
  },
  reached: (params) => {
    const lone = (s: unknown) =>
      typeof s === 'string' &&
      /[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/.test(s);
    const facetEntries = [...stringFacetKinds, 'nf', 'mnf'].flatMap((k) =>
      Object.entries((params[k] as Params | undefined) ?? {})
    );
    return [
      ...(lone(params.q) ? ['lone surrogate in the query'] : []),
      ...(facetEntries.some(([, v]) => Array.isArray(v) && v.some(lone))
        ? ['lone surrogate in a facet value']
        : []),
      ...(facetEntries.some(([id]) => lone(id)) ? ['lone surrogate in a facet id'] : []),
    ];
  },
  model: () => ({returned: 'string'}),
  driver: (params, observe) => {
    try {
      const fragment = buildSearchParameterSerializer().serialize(params as SearchParameters);
      observe('serialize', {returned: typeof fragment});
    } catch (error) {
      observe('serialize', errorOf(error));
    }
  },
  check: (_params, observations, expected) =>
    differs(
      'serialize',
      'serialize returns',
      observations.find((o) => o.checkpoint === 'serialize')?.value,
      expected
    ) ?? pass,
  calibrations: [
    {
      name: 'serialize threw a URIError',
      law: 'serialize returns',
      history: {constructed: 'half an emoji everywhere'},
      corrupt: (trace) => trace.map((o) => ({...o, value: {threw: 'URIError: URI malformed'}})),
    },
  ],
});

// ---------------------------------------------------------------------------------------------
// Deserialize returns
// ---------------------------------------------------------------------------------------------

type BrokenHistory =
  | {kind: 'one broken pair'; params: Params; key: string; id: string; value: string; at: number}
  | {kind: 'any fragment'; pieces: string[]};

// Keys whose values are percent-decoded, so a stray '%' in them cannot be decoded.
const decodedKeys = ['q', 'aq', 'cq', 'sortCriteria', 'tab', ...stringFacetKinds] as const;
// A value that cannot be percent-decoded: a '%' without two hex digits, or bytes that are not UTF-8.
const plain = fc.string({
  unit: fc.constantFrom(...'abcdefghijklmnopqrstuvwxyz0123456789 '),
  maxLength: 4,
});
const tail = fc.string({unit: fc.constantFrom(...'ghijklmnopqrstuvwxyz'), maxLength: 4});
const undecodable = fc
  .tuple(
    plain,
    fc.constantFrom<string>('%', '%E0', '%E0%A4', '%ED%A0%80', '%FF', '%C0%AF', '%A'),
    tail
  )
  .map(
    ([a, bad, b]) => `${a}\u0000${bad}\u0000${b}`,
    (v) => {
      if (typeof v !== 'string') throw new Error('not a value');
      const parts = v.split('\u0000');
      if (parts.length !== 3) throw new Error('not a broken value');
      return parts as [string, string, string];
    }
  );
const piece = fc.oneof(
  fc.constantFrom(...decodedKeys, 'nf', 'df', 'mnf', 'firstResult', 'enableQuerySyntax'),
  fc.constantFrom('&', '=', '-', ',', '..', '...', '%', '%2', '%E0', '%ZZ', '[', ']'),
  anyText
);

const brokenHistory: fc.Arbitrary<BrokenHistory> = fc.oneof(
  fc.record({
    kind: fc.constant('one broken pair' as const),
    params: validParams,
    key: fc.constantFrom(...decodedKeys),
    id: fc.string({
      unit: fc.constantFrom(...'abcdefghijklmnopqrstuvwxyz'),
      minLength: 1,
      maxLength: 6,
    }),
    value: undecodable,
    at: fc.nat({max: 20}),
  }),
  fc.record({kind: fc.constant('any fragment' as const), pieces: fc.array(piece, {maxLength: 12})})
);

oracleProperty({
  id: 'search-url-deserialize-returns',
  owns: [
    'src/features/search-parameters/search-parameter-serializer.ts#buildSearchParameterSerializer',
  ],
  law: {
    statement:
      'For every string, deserialize returns. In a fragment that serialize wrote, with one pair inserted whose value cannot be percent-decoded, that pair is ignored and every other pair is read: the result is the serialized parameters.',
    authority:
      'Decision by Louis Bompart (GitHub louis-bompart), 2026-12-10: a malformed fragment drops only its broken part. UrlManager reads the fragment from the page URL, which the user controls (headless-url-manager.ts, "can parse an url fragment").',
    limits:
      'Range values (nf, df, mnf) are read with parseFloat or the date validators, not percent-decoded, so the broken pair is a decoded key. For an arbitrary string, the law states only that deserialize returns.',
  },
  histories: {
    arbitrary: brokenHistory,
    runs: 100,
    fixedSeeds: [20261210],
    states: ['broken basic value', 'broken facet value', 'arbitrary fragment'],
    constructed: [
      {
        name: 'q=50%',
        enters: ['broken basic value'],
        build: (): BrokenHistory => ({
          kind: 'one broken pair',
          params: {tab: 'All'},
          key: 'q',
          id: 'a',
          value: '50\u0000%\u0000',
          at: 0,
        }),
      },
      {
        name: 'a broken author after a good one',
        enters: ['broken facet value'],
        build: (g): BrokenHistory => ({
          kind: 'one broken pair',
          params: {...(g.kind === 'one broken pair' ? g.params : {}), f: {author: ['a']}},
          key: 'f',
          id: 'author',
          value: 'x\u0000%E0%A4\u0000',
          at: 20,
        }),
      },
      {
        name: 'pieces of a fragment',
        enters: ['arbitrary fragment'],
        build: (): BrokenHistory => ({
          kind: 'any fragment',
          pieces: ['q', '=', '%', '&', 'f', '-', 'a', '=', '%E0'],
        }),
      },
    ],
  },
  reached: (h) =>
    h.kind === 'any fragment'
      ? ['arbitrary fragment']
      : [
          (stringFacetKinds as ReadonlyArray<string>).includes(h.key)
            ? 'broken facet value'
            : 'broken basic value',
        ],
  model: (h) => (h.kind === 'any fragment' ? {returned: true} : toData(h.params)),
  driver: (h, observe) => {
    const {serialize, deserialize} = buildSearchParameterSerializer();
    try {
      if (h.kind === 'any fragment') {
        deserialize(h.pieces.join(''));
        observe('restored', {returned: true});
        return;
      }
      const fragment = serialize(h.params as SearchParameters);
      const pairs = fragment === '' ? [] : fragment.split('&');
      const name = (stringFacetKinds as ReadonlyArray<string>).includes(h.key)
        ? `${h.key}-${h.id}`
        : h.key;
      pairs.splice(h.at % (pairs.length + 1), 0, `${name}=${h.value.split('\u0000').join('')}`);
      observe('restored', toData(deserialize(pairs.join('&'))));
    } catch (error) {
      observe('restored', errorOf(error));
    }
  },
  check: (_h, observations, expected) =>
    differs(
      'restored',
      'deserialize returns',
      observations.find((o) => o.checkpoint === 'restored')?.value,
      expected
    ) ?? pass,
  calibrations: [
    {
      name: 'deserialize threw a URIError',
      law: 'deserialize returns',
      history: {constructed: 'q=50%'},
      corrupt: (trace) => trace.map((o) => ({...o, value: {threw: 'URIError: URI malformed'}})),
    },
    {
      name: 'the broken pair was read instead of ignored',
      law: 'deserialize returns',
      history: {constructed: 'q=50%'},
      corrupt: (trace) => trace.map((o) => ({...o, value: {...(o.value as Params), q: '50%'}})),
    },
    {
      name: 'an arbitrary fragment threw',
      law: 'deserialize returns',
      history: {constructed: 'pieces of a fragment'},
      corrupt: (trace) => trace.map((o) => ({...o, value: {threw: 'URIError: URI malformed'}})),
    },
  ],
});
