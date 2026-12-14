import type {Json} from './scenario.js';

/**
 * Matches a value against a request pattern (README, "Matching"): an object pattern lists the keys
 * it checks and ignores the others, `{"$absent": true}` requires the key to be missing,
 * `{"$any": true}` accepts any present value, an array matches element by element with the same
 * length, and anything else must be equal. Returns the path of the first mismatch, or `undefined`.
 */
export function matchPattern(pattern: Json, actual: unknown, path = '$'): string | undefined {
  if (isObject(pattern)) {
    if (pattern.$any === true) {
      return actual === undefined ? `${path} is missing` : undefined;
    }
    if (!isObject(actual)) {
      return `${path}: expected an object, got ${describe(actual)}`;
    }
    for (const [key, expected] of Object.entries(pattern)) {
      const keyPath = `${path}.${key}`;
      if (isObject(expected) && expected.$absent === true) {
        if (key in actual && actual[key] !== undefined) {
          return `${keyPath}: expected no key, got ${describe(actual[key])}`;
        }
        continue;
      }
      if (!(key in actual) || actual[key] === undefined) {
        return `${keyPath} is missing`;
      }
      const mismatch = matchPattern(expected, actual[key], keyPath);
      if (mismatch) {
        return mismatch;
      }
    }
    return undefined;
  }
  if (Array.isArray(pattern)) {
    if (!Array.isArray(actual) || actual.length !== pattern.length) {
      return `${path}: expected an array of ${pattern.length}, got ${describe(actual)}`;
    }
    for (const [index, expected] of pattern.entries()) {
      const mismatch = matchPattern(expected, actual[index], `${path}[${index}]`);
      if (mismatch) {
        return mismatch;
      }
    }
    return undefined;
  }
  return pattern === actual
    ? undefined
    : `${path}: expected ${describe(pattern)}, got ${describe(actual)}`;
}

function isObject(value: unknown): value is Record<string, Json> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function describe(value: unknown): string {
  return value === undefined ? 'nothing' : JSON.stringify(value);
}
