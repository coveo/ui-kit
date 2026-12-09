/**
 * TEMPORARY: tolerates `analyticsRef` on an inbound `updateDataModel` op, or in
 * the inline `dataModel` of a `createSurface`, whose contract does not declare it.
 *
 * `@coveo/thermidor-schema` 1.0.0-beta.63 adds an optional `analyticsRef` on
 * products, product children and related documents. An app whose injected
 * contract predates it validates against strict `*State` objects, so every op
 * that carries the field would be dropped whole. This module removes each
 * undeclared `analyticsRef` and validates the value again, so such an app still
 * gets its state updates. Any other issue, including any other undeclared field,
 * still drops the op.
 *
 * Remove this module and its two calls in `in-transit-validation.ts` once every known
 * app is on a contract that declares `analyticsRef` (KIT-6910).
 */

import type {ParsableSchema, ParseIssue} from './contracts.js';

const ANALYTICS_REF = 'analyticsRef';

type IssuePath = ParseIssue['path'];

/**
 * Validates `value` again without its undeclared `analyticsRef` fields, when
 * those are the only `issues`. Returns the parsed data, or `undefined` when any
 * issue is of another kind, names another key, cannot be located in `value`, or
 * when the value still fails. Never mutates `value`.
 */
export function parseWithoutUndeclaredAnalyticsRefs(
  schema: ParsableSchema,
  value: unknown,
  issues: readonly ParseIssue[]
): {readonly data: unknown} | undefined {
  const owners = undeclaredAnalyticsRefOwners(issues, []);
  if (!owners) {
    return undefined;
  }

  const stripped: unknown = structuredClone(value);
  for (const path of owners) {
    const owner = valueAt(stripped, path);
    if (!isRecord(owner)) {
      return undefined;
    }
    delete owner[ANALYTICS_REF];
  }

  const result = schema.safeParse(stripped);
  return result.success ? {data: result.data} : undefined;
}

/**
 * The paths, from the validated value, of the objects whose undeclared
 * `analyticsRef` makes up every one of `issues`, or `undefined` when any issue
 * is about something else. An `invalid_union` qualifies when one of its options
 * failed only on such fields: before 4.5, Zod 4 reports an option that fails on
 * an undeclared key this way, with paths relative to the union. `code`, `keys`
 * and `errors` are public on Zod issues but not part of {@link ParseIssue}, so
 * they are checked at runtime.
 */
function undeclaredAnalyticsRefOwners(
  issues: readonly ParseIssue[],
  base: IssuePath
): IssuePath[] | undefined {
  if (issues.length === 0) {
    return undefined;
  }
  const owners: IssuePath[] = [];
  for (const issue of issues) {
    const {code, keys, errors} = issue as {
      readonly code?: unknown;
      readonly keys?: unknown;
      readonly errors?: unknown;
    };
    const path = [...base, ...issue.path];
    if (
      code === 'unrecognized_keys' &&
      Array.isArray(keys) &&
      keys.length === 1 &&
      keys[0] === ANALYTICS_REF
    ) {
      owners.push(path);
      continue;
    }
    const option =
      code === 'invalid_union' && Array.isArray(errors)
        ? errors
            .map((optionIssues: unknown) =>
              Array.isArray(optionIssues)
                ? undeclaredAnalyticsRefOwners(optionIssues as ParseIssue[], path)
                : undefined
            )
            .find((optionOwners) => optionOwners !== undefined)
        : undefined;
    if (!option) {
      return undefined;
    }
    owners.push(...option);
  }
  return owners;
}

function valueAt(value: unknown, path: IssuePath): unknown {
  let current = value;
  for (const segment of path) {
    if (typeof segment === 'symbol' || current === null || typeof current !== 'object') {
      return undefined;
    }
    current = (current as Record<string | number, unknown>)[segment];
  }
  return current;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}
