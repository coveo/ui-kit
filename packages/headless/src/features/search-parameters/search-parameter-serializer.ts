import {isString} from '@coveo/bueno';
import {
  API_DATE_FORMAT,
  isSearchApiDate,
  validateAbsoluteDate,
} from '../../api/search/date/date-format.js';
import {isRelativeDateFormat, validateRelativeDate} from '../../api/search/date/relative-date.js';
import {
  buildDateRange,
  type DateRangeRequest,
} from '../../controllers/facets/range-facet/date-facet/headless-date-facet.js';
import {buildNumericRange} from '../../controllers/facets/range-facet/numeric-facet/headless-numeric-facet.js';
import type {FacetValueState} from '../../ssr.index.js';
import type {RangeValueRequest} from '../facets/range-facets/generic/interfaces/range-facet.js';
import type {NumericRangeRequest} from '../facets/range-facets/numeric-facet-set/interfaces/request.js';
import type {SearchParameters} from './search-parameter-actions.js';

export const rangeDelimiterExclusive = '..';
export const rangeDelimiterInclusive = '...';
export const facetSearchParamRegex = /^(f|fExcluded|cf|nf|df|sf|af|mnf)-(.+)$/;
export type SearchParameterKey = keyof SearchParameters;
type UnknownObject = {[field: string]: unknown[]};

type FacetSearchParameters = keyof Pick<
  SearchParameters,
  'f' | 'fExcluded' | 'cf' | 'sf' | 'af' | 'nf' | 'df' | 'mnf'
>;

type FacetKey = keyof typeof supportedFacetParameters;

const supportedFacetParameters: Record<FacetSearchParameters, boolean> = {
  f: true,
  fExcluded: true,
  cf: true,
  sf: true,
  af: true,
  nf: true,
  df: true,
  mnf: true,
};

export const delimiter = '&';
const equal = '=';
const surrogatePairOrLoneSurrogate = /[\uD800-\uDBFF][\uDC00-\uDFFF]|[\uD800-\uDFFF]/g;

/**
 * Percent-encodes a value. A lone surrogate has no UTF-8 form, so `encodeURIComponent` would throw
 * on it: it is written as U+FFFD instead.
 */
export function encodeSearchParameterValue(value: string | number | boolean) {
  return encodeURIComponent(
    String(value).replace(surrogatePairOrLoneSurrogate, (match) =>
      match.length === 2 ? match : '\uFFFD'
    )
  );
}

export function buildSearchParameterSerializer() {
  return {serialize: serialize(serializePair), deserialize: deserialize};
}

export function keyHasObjectValue(key: string): key is FacetKey {
  return key in supportedFacetParameters;
}

export function isValidBasicKey(key: string): key is Exclude<SearchParameterKey, FacetKey> {
  const supportedBasicParameters: Record<
    Exclude<keyof SearchParameters, FacetSearchParameters>,
    boolean
  > = {
    q: true,
    aq: true,
    cq: true,
    enableQuerySyntax: true,
    firstResult: true,
    numberOfResults: true,
    sortCriteria: true,
    debug: true,
    tab: true,
  };
  return key in supportedBasicParameters;
}

export function isRangeFacetKey(key: string): key is Extract<FacetKey, 'nf' | 'df' | 'mnf'> {
  const supportedRangeFacetParameters: Pick<typeof supportedFacetParameters, 'df' | 'nf' | 'mnf'> =
    {
      nf: true,
      df: true,
      mnf: true,
    };
  const isRangeFacet = key in supportedRangeFacetParameters;
  return keyHasObjectValue(key) && isRangeFacet;
}

export function isValidKey(key: string): key is SearchParameterKey {
  return isValidBasicKey(key) || keyHasObjectValue(key);
}

export const serialize =
  <T extends {}>(pairSerializer: (pair: [string, unknown]) => string) =>
  (obj: T) => {
    return Object.entries(obj)
      .map(pairSerializer)
      .filter((str) => str)
      .join(delimiter);
  };

function serializePair(pair: [string, unknown]) {
  const [key, val] = pair;

  if (!isValidKey(key)) {
    return '';
  }

  if (keyHasObjectValue(key) && !isRangeFacetKey(key)) {
    return isFacetObject(val) ? serializeFacets(key, val) : '';
  }

  if (key === 'nf' || key === 'df') {
    return isRangeFacetObject(val) ? serializeRangeFacets(key, val) : '';
  }

  if (key === 'mnf') {
    return isManualRangeFacetObject(val)
      ? serializeRangeFacets(
          key,
          Object.fromEntries(Object.entries(val).map(([facetId, range]) => [facetId, [range]]))
        )
      : '';
  }

  return serializeSpecialCharacters(key, val);
}

export function serializeSpecialCharacters(key: string, val: unknown) {
  return `${key}${equal}${encodeSearchParameterValue(val as string | number | boolean)}`;
}

export function isFacetObject(obj: unknown): obj is Record<string, string[]> {
  if (!isObject(obj)) {
    return false;
  }

  const isValidValue = (v: unknown) => typeof v === 'string';
  return allEntriesAreValid(obj, isValidValue);
}

export function isRangeFacetObject(obj: unknown): obj is Record<string, RangeValueRequest[]> {
  if (!isObject(obj)) {
    return false;
  }

  return allEntriesAreValid(obj, isRangeValue);
}

function isManualRangeFacetObject(obj: unknown): obj is Record<string, RangeValueRequest> {
  return isObject(obj) && Object.values(obj).every(isRangeValue);
}

function isRangeValue(value: unknown) {
  return isObject(value) && 'start' in value && 'end' in value;
}

export function isObject(obj: unknown): obj is object {
  return !!(obj && typeof obj === 'object');
}

export function allEntriesAreValid(obj: object, isValidValue: (v: unknown) => boolean) {
  const invalidEntries = Object.entries(obj).filter((entry) => {
    const values = entry[1];
    return !Array.isArray(values) || !values.every(isValidValue);
  });

  return invalidEntries.length === 0;
}

export function serializeFacets(key: string, facets: Record<string, string[]>) {
  return Object.entries(facets)
    .map(
      ([facetId, values]) =>
        `${key}-${encodeSearchParameterValue(facetId)}${equal}${values.map((value) => encodeSearchParameterValue(value)).join(',')}`
    )
    .join(delimiter);
}

export function serializeRangeFacets(key: string, facets: Record<string, RangeValueRequest[]>) {
  return Object.entries(facets)
    .map(([facetId, ranges]) => {
      const value = ranges
        .map(
          ({start, end, endInclusive}) =>
            `${start}${endInclusive ? rangeDelimiterInclusive : rangeDelimiterExclusive}${end}`
        )
        .join(',');
      return `${key}-${encodeSearchParameterValue(facetId)}${equal}${value}`;
    })
    .join(delimiter);
}

/**
 * Reads a fragment back into search parameters. A pair that cannot be read, such as one whose value
 * is not valid percent-encoding or a facet kind with no facet id, is ignored, so a hand-edited URL
 * keeps the rest of its search.
 */
function deserialize(fragment: string): SearchParameters {
  const keyValuePairs = fragment
    .split(delimiter)
    .flatMap((part): [SearchParameterKey, unknown][] => {
      try {
        const pair = preprocessObjectPairs(splitOnFirstEqual(part));
        return isValidPair(pair) ? [cast(pair)] : [];
      } catch {
        return [];
      }
    });

  return keyValuePairs.reduce((acc: SearchParameters, pair) => {
    const [key, val] = pair;

    if (key === 'mnf') {
      const ranges = Object.entries(val as UnknownObject).filter(([, values]) => values.length);
      const mergedValues: SearchParameters['mnf'] = {
        ...acc.mnf,
        ...Object.fromEntries(
          ranges.map(([facetId, values]) => [facetId, values[0] as NumericRangeRequest])
        ),
      };
      // oxlint-disable-next-line oxc/no-accumulating-spread -- <>
      return {...acc, mnf: mergedValues};
    }

    if (keyHasObjectValue(key)) {
      const mergedValues = {...acc[key], ...(val as object)};
      // oxlint-disable-next-line oxc/no-accumulating-spread -- <>
      return {...acc, [key]: mergedValues};
    }

    // oxlint-disable-next-line oxc/no-accumulating-spread -- <>
    return {...acc, [key]: val};
  }, {});
}

export function splitOnFirstEqual(str: string) {
  const [first, ...rest] = str.split(equal);
  const second = rest.join(equal);

  return [first, second];
}

export function preprocessObjectPairs(pair: string[], regex = facetSearchParamRegex) {
  const [key, val] = pair;
  const result = regex.exec(key);

  if (!result) {
    return pair;
  }

  const paramKey = result[1];
  const id = decodeFacetId(result[2]);
  const values = val.split(',');
  const processedValues = processObjectValues(paramKey, values);
  const obj = {[id]: processedValues};

  return [paramKey, JSON.stringify(obj)];
}

/**
 * Facet ids written before they were percent-encoded can hold a literal `%`, so an id that is not
 * valid percent-encoding is read as it is.
 */
function decodeFacetId(id: string) {
  try {
    return decodeURIComponent(id);
  } catch {
    return id;
  }
}

function processObjectValues(key: string, values: string[]) {
  if (key === 'nf' || key === 'mnf') {
    return buildNumericRanges(values, 'selected');
  }

  if (key === 'df') {
    return buildDateRanges(values, 'selected');
  }

  return values;
}

export function buildNumericRanges(ranges: string[], state: FacetValueState) {
  const numericRanges = [];

  for (const range of ranges) {
    const {startAsString, endAsString, isEndInclusive} = splitRangeValueAsStringByDelimiter(range);

    const start = parseFloat(startAsString);
    const end = parseFloat(endAsString);

    if (!Number.isFinite(start) || !Number.isFinite(end)) {
      continue;
    }

    numericRanges.push(buildNumericRange({start, end, state, endInclusive: isEndInclusive}));
  }

  return numericRanges;
}

function isValidDateRangeValue(date: string) {
  try {
    if (isSearchApiDate(date)) {
      validateAbsoluteDate(date, API_DATE_FORMAT);
      return true;
    }
    if (isRelativeDateFormat(date)) {
      validateRelativeDate(date);
      return true;
    }

    return false;
  } catch (_) {
    return false;
  }
}

export function buildDateRanges(ranges: string[], state: FacetValueState) {
  const dateRanges: DateRangeRequest[] = [];

  for (const range of ranges) {
    const {isEndInclusive, startAsString, endAsString} = splitRangeValueAsStringByDelimiter(range);
    if (!isValidDateRangeValue(startAsString) || !isValidDateRangeValue(endAsString)) {
      continue;
    }

    dateRanges.push(
      buildDateRange({
        start: startAsString,
        end: endAsString,
        state,
        endInclusive: isEndInclusive,
      })
    );
  }

  return dateRanges;
}

function isValidPair<K extends SearchParameterKey>(pair: string[]): pair is [K, string] {
  const validKey = isValidKey(pair[0]);
  const lengthOfTwo = pair.length === 2;
  return validKey && lengthOfTwo;
}

export function cast<K extends SearchParameterKey>(pair: [K, string], decode = true): [K, unknown] {
  const [key, value] = pair;

  if (key === 'enableQuerySyntax') {
    return [key, value === 'true'];
  }

  if (key === 'debug') {
    return [key, value === 'true'];
  }

  if (key === 'firstResult') {
    return [key, parseInt(value, 10)];
  }

  if (key === 'numberOfResults') {
    return [key, parseInt(value, 10)];
  }

  if (keyHasObjectValue(key)) {
    return [key, castUnknownObject(value)];
  }

  return [key, decode ? decodeURIComponent(value) : value];
}

export function castUnknownObject(value: string): UnknownObject {
  const jsonParsed: UnknownObject = JSON.parse(value);
  return Object.fromEntries(
    Object.entries(jsonParsed).map(([id, values]) => [
      id,
      values.map((v) => (isString(v) ? decodeURIComponent(v) : v)),
    ])
  );
}

function splitRangeValueAsStringByDelimiter(str: string) {
  const isEndInclusive = str.indexOf(rangeDelimiterInclusive) !== -1;
  const [startAsString, endAsString] = str.split(
    isEndInclusive ? rangeDelimiterInclusive : rangeDelimiterExclusive
  );
  return {
    isEndInclusive,
    startAsString,
    endAsString,
  };
}
