import {filterProblems, problemKindInfo} from '@arethetypeswrong/core/problems';
import {allResolutionKinds} from '@arethetypeswrong/core/utils';

/**
 * Flattens an Are The Types Wrong result into one finding per problem kind, entry point and
 * resolution mode, the same cells the attw CLI prints in its table. Rules are the problem kinds that
 * `@arethetypeswrong/core` reports, such as `FalseCJS`.
 * @param {import('@arethetypeswrong/core').CheckResult} result
 */
export function attwFindings(result) {
  if (result.types === false) {
    return [
      {
        tool: 'attw',
        rule: 'NoTypes',
        entrypoint: '*',
        mode: '*',
        message: 'The package has an `exports` field but ships no type declarations.',
      },
    ];
  }
  const findings = [];
  const seen = new Set();
  for (const entrypoint of Object.keys(result.entrypoints)) {
    for (const mode of allResolutionKinds) {
      for (const problem of filterProblems(result, {entrypoint, resolutionKind: mode})) {
        seen.add(problem);
        findings.push(toAttwFinding(problem, entrypoint, mode));
      }
    }
  }
  for (const problem of result.problems) {
    if (!seen.has(problem)) {
      findings.push(toAttwFinding(problem, '*', '*'));
    }
  }
  return dedupe(findings);
}

function toAttwFinding(problem, entrypoint, mode) {
  const info = problemKindInfo[problem.kind];
  return {
    tool: 'attw',
    rule: problem.kind,
    entrypoint,
    mode,
    message: info ? `${info.description} ${info.docsUrl}` : problem.kind,
  };
}

function dedupe(findings) {
  const byKey = new Map();
  for (const finding of findings) {
    byKey.set(`${finding.rule}|${finding.entrypoint}|${finding.mode}`, finding);
  }
  return [...byKey.values()];
}

/**
 * @param {import('publint').Message[]} messages
 * @param {{format: (message: import('publint').Message) => string | undefined, formatPath: (path: string[]) => string}} formatters
 */
export function publintFindings(messages, {format, formatPath}) {
  return messages.map((message) => ({
    tool: 'publint',
    rule: message.code,
    level: message.type,
    path: formatPath(message.path),
    message: format(message) ?? message.code,
  }));
}

const MATCH_FIELDS = ['tool', 'rule', 'mode', 'entrypoint', 'path'];

/**
 * A field set to `{not: value}` matches every value but that one.
 * @typedef {string | {not: string}} Matcher
 * @typedef {{tool: 'publint' | 'attw' | 'convention', rule?: Matcher, mode?: Matcher, entrypoint?: Matcher, path?: Matcher, reason: string}} Ignore
 * @param {Ignore} ignore
 */
export function matches(ignore, finding) {
  return MATCH_FIELDS.every((field) => {
    const expected = ignore[field];
    if (expected === undefined) {
      return true;
    }
    return typeof expected === 'object'
      ? finding[field] !== expected.not
      : finding[field] === expected;
  });
}

/**
 * Splits findings into the ones an ignore covers and the ones that fail the check. Package-scoped
 * ignores that cover nothing are reported as unused, so that a fixed finding also removes its ignore.
 * @param {object[]} findings
 * @param {{shared: Ignore[], scoped: Ignore[]}} ignores
 */
export function applyIgnores(findings, {shared, scoped}) {
  const all = [...scoped, ...shared];
  const used = new Set();
  const failures = [];
  const ignored = [];
  for (const finding of findings) {
    const ignore = all.find((candidate) => matches(candidate, finding));
    if (ignore) {
      used.add(ignore);
      ignored.push({finding, ignore});
    } else {
      failures.push(finding);
    }
  }
  const unused = scoped.filter((ignore) => !used.has(ignore));
  return {failures, ignored, unused};
}

/**
 * @param {Record<string, Ignore[]>} ignoresByPackage
 * @param {string} packageName
 */
export function ignoresFor(ignoresByPackage, packageName) {
  return {shared: ignoresByPackage['*'] ?? [], scoped: ignoresByPackage[packageName] ?? []};
}

/**
 * An ignore with a typo matches nothing, which the unused-ignore check already reports, so this
 * only checks what that can't: every ignore says why, and none matches every finding of its tool.
 * @param {Record<string, Ignore[]>} ignoresByPackage
 * @returns {string[]} one line per invalid ignore
 */
export function validateIgnores(ignoresByPackage) {
  const errors = [];
  for (const [packageName, ignores] of Object.entries(ignoresByPackage)) {
    for (const ignore of ignores) {
      const label = `${packageName}: ${JSON.stringify(ignore)}`;
      if (typeof ignore.reason !== 'string' || ignore.reason.trim() === '') {
        errors.push(`${label} has no "reason".`);
      }
      if (!ignore.rule && !ignore.entrypoint && !ignore.mode && !ignore.path) {
        errors.push(
          `${label} matches every finding of its tool: name a rule, mode, entry point or path.`
        );
      }
    }
  }
  return errors;
}
