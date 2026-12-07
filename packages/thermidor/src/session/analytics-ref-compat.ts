/**
 * TEMPORARY: tolerates `analyticsRef` on an inbound `updateDataModel` op whose
 * contract does not declare it.
 *
 * `@coveo/thermidor-schema` 1.0.0-beta.63 adds an optional `analyticsRef` on
 * products, product children and related documents. An app whose injected
 * contract predates it validates against strict `*State` objects, so every op
 * that carries the field would be dropped whole. This module removes each
 * undeclared `analyticsRef` and validates the value again, so such an app still
 * gets its state updates. Any other issue, including any other undeclared field,
 * still drops the op.
 *
 * Remove this module and its call in `in-transit-validation.ts` once every known
 * app is on a contract that declares `analyticsRef` (KIT-6910).
 */

import type {ParsableSchema, ParseIssue} from './contracts.js';

const ANALYTICS_REF = 'analyticsRef';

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
  if (issues.length === 0 || !issues.every(isUndeclaredAnalyticsRefIssue)) {
    return undefined;
  }

  const stripped: unknown = structuredClone(value);
  for (const issue of issues) {
    const owner = valueAt(stripped, issue.path);
    if (!isRecord(owner)) {
      return undefined;
    }
    delete owner[ANALYTICS_REF];
  }

  const result = schema.safeParse(stripped);
  return result.success ? {data: result.data} : undefined;
}

/**
 * Whether `issue` reports `analyticsRef`, and only it, as a key its schema does
 * not declare. `code` and `keys` are public on Zod 3 and Zod 4 issues but not
 * part of {@link ParseIssue}, so they are checked at runtime.
 */
function isUndeclaredAnalyticsRefIssue(issue: ParseIssue): boolean {
  const {code, keys} = issue as {readonly code?: unknown; readonly keys?: unknown};
  return (
    code === 'unrecognized_keys' &&
    Array.isArray(keys) &&
    keys.length === 1 &&
    keys[0] === ANALYTICS_REF
  );
}

function valueAt(value: unknown, path: ParseIssue['path']): unknown {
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
