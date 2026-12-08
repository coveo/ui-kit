import {filterProblems, problemKindInfo} from '@arethetypeswrong/core/problems';
import {allResolutionKinds} from '@arethetypeswrong/core/utils';

export const ATTW_RULES = {
  NoResolution: 'no-resolution',
  UntypedResolution: 'untyped-resolution',
  FalseCJS: 'false-cjs',
  FalseESM: 'false-esm',
  CJSResolvesToESM: 'cjs-resolves-to-esm',
  FallbackCondition: 'fallback-condition',
  CJSOnlyExportsDefault: 'cjs-only-exports-default',
  NamedExports: 'named-exports',
  FalseExportDefault: 'false-export-default',
  MissingExportEquals: 'missing-export-equals',
  UnexpectedModuleSyntax: 'unexpected-module-syntax',
  InternalResolutionError: 'internal-resolution-error',
};

/**
 * Flattens an Are The Types Wrong result into one finding per rule, entry point and resolution mode,
 * the same cells the attw CLI prints in its table.
 * @param {import('@arethetypeswrong/core').CheckResult} result
 */
export function attwFindings(result) {
  if (result.types === false) {
    return [
      {
        tool: 'attw',
        rule: 'no-types',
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
    rule: ATTW_RULES[problem.kind] ?? problem.kind,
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
    path: message.path.join('.'),
    message: format(message) ?? message.code,
  }));
}

const MATCH_FIELDS = ['tool', 'rule', 'mode', 'entrypoint', 'path'];

/**
 * @typedef {{tool: 'publint' | 'attw', rule?: string, mode?: string, entrypoint?: string, path?: string, reason: string}} Ignore
 * @param {Ignore} ignore
 */
export function matches(ignore, finding) {
  return MATCH_FIELDS.every(
    (field) => ignore[field] === undefined || ignore[field] === finding[field]
  );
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
 * @param {Record<string, Ignore[]>} ignoresByPackage
 * @returns {string[]} one line per invalid ignore
 */
export function validateIgnores(ignoresByPackage) {
  const errors = [];
  for (const [packageName, ignores] of Object.entries(ignoresByPackage)) {
    for (const ignore of ignores) {
      const label = `${packageName}: ${JSON.stringify(ignore)}`;
      if (ignore.tool !== 'attw' && ignore.tool !== 'publint') {
        errors.push(`${label} has no valid "tool" ("attw" or "publint").`);
      }
      if (typeof ignore.reason !== 'string' || ignore.reason.trim() === '') {
        errors.push(`${label} has no "reason".`);
      }
      if (
        ignore.tool === 'attw' &&
        ignore.rule &&
        !Object.values(ATTW_RULES).includes(ignore.rule) &&
        ignore.rule !== 'no-types'
      ) {
        errors.push(`${label} names an unknown attw rule.`);
      }
      if (ignore.mode && !allResolutionKinds.includes(ignore.mode)) {
        errors.push(
          `${label} names an unknown resolution mode (${allResolutionKinds.join(', ')}).`
        );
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
