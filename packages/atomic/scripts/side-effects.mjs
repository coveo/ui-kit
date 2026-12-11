import {readdirSync, readFileSync} from 'node:fs';
import {join, relative, sep} from 'node:path';
import ts from 'typescript';

/**
 * Checks that the `sideEffects` field of `package.json` covers every module of the npm build
 * that has a side effect when it loads.
 *
 * Bundlers drop a module that `sideEffects` doesn't list as soon as nothing uses its exports.
 * A component imported only to register its custom element, such as `import '../atomic-icon/atomic-icon.js'`,
 * would then silently stop rendering.
 */

const SOURCE_DIR = 'src';
const SKIPPED = /(\.spec\.ts|\.stories\.ts|\.mdx|\.d\.ts)$|\/(e2e|storybook-[a-z-]+)\//;

/**
 * The per-component entry points only re-export a component, but apps import them for the
 * component they register, as in `import '@coveo/atomic/components/atomic-facet'`.
 */
const ENTRY_POINT = /^src\/entry-points\/[^/]+\.ts$/;

/** Globals whose properties a module can write when it loads. */
const GLOBALS = new Set(['window', 'globalThis', 'self', 'document']);

/**
 * @param {ts.Node} node
 * @returns {string | undefined}
 */
function rootIdentifier(node) {
  let current = node;
  while (ts.isPropertyAccessExpression(current) || ts.isElementAccessExpression(current)) {
    current = current.expression;
  }
  return ts.isIdentifier(current) ? current.text : undefined;
}

/**
 * Lists the parts of a class that run when the class is defined rather than when it is
 * instantiated: decorators, the `extends` expression, computed member names, static field
 * initializers and static blocks.
 *
 * @param {ts.ClassLikeDeclaration} node
 * @returns {ts.Node[]}
 */
function classDefinitionParts(node) {
  /** @type {ts.Node[]} */
  const parts = [...(ts.getDecorators(node) ?? [])];
  for (const clause of node.heritageClauses ?? []) {
    parts.push(...clause.types);
  }
  for (const member of node.members) {
    if (ts.canHaveDecorators(member)) {
      parts.push(...(ts.getDecorators(member) ?? []));
    }
    if (member.name && ts.isComputedPropertyName(member.name)) {
      parts.push(member.name.expression);
    }
    if (ts.isClassStaticBlockDeclaration(member)) {
      parts.push(...member.body.statements);
    }
    const isStatic = ts
      .getModifiers(member)
      ?.some((modifier) => modifier.kind === ts.SyntaxKind.StaticKeyword);
    if (isStatic && ts.isPropertyDeclaration(member) && member.initializer) {
      parts.push(member.initializer);
    }
  }
  return parts;
}

/**
 * Lists what a call or an assignment does to the page, if anything.
 *
 * @param {ts.Node} node
 * @returns {string[]}
 */
function effectsOf(node) {
  /** @type {string[]} */
  const effects = [];
  const visit = (/** @type {ts.Node} */ child) => {
    if (ts.isFunctionLike(child)) {
      return;
    }
    if (ts.isCallExpression(child)) {
      let callee = child.expression;
      while (ts.isParenthesizedExpression(callee)) {
        callee = callee.expression;
      }
      // An immediately invoked function runs its body when the module loads.
      if ((ts.isArrowFunction(callee) || ts.isFunctionExpression(callee)) && callee.body) {
        visit(callee.body);
      }
    }
    if (ts.isClassLike(child)) {
      for (const part of classDefinitionParts(child)) {
        visit(part);
      }
      return;
    }
    if (ts.isCallExpression(child) && ts.isPropertyAccessExpression(child.expression)) {
      const {expression: target, name} = child.expression;
      if (name.text === 'define' && rootIdentifier(target) === 'customElements') {
        effects.push('customElements.define');
      }
      if (name.text === 'extend' && ts.isIdentifier(target) && target.text === 'dayjs') {
        effects.push('dayjs.extend');
      }
      if (name.text === 'attach') {
        effects.push('attach');
      }
    }
    if (
      ts.isBinaryExpression(child) &&
      child.operatorToken.kind >= ts.SyntaxKind.FirstAssignment &&
      child.operatorToken.kind <= ts.SyntaxKind.LastAssignment &&
      GLOBALS.has(rootIdentifier(child.left) ?? '') &&
      !ts.isIdentifier(child.left)
    ) {
      effects.push(`${rootIdentifier(child.left)} write`);
    }
    ts.forEachChild(child, visit);
  };
  visit(node);
  return effects;
}

/**
 * Lists the side effects a module runs when it loads: custom element registrations, plugins
 * added to a shared library, and writes to the page's globals. Code inside functions and
 * class bodies only runs when called, so it doesn't count.
 *
 * @param {string} fileName
 * @param {string} code
 * @returns {string[]}
 */
export function moduleSideEffects(fileName, code) {
  const source = ts.createSourceFile(
    fileName,
    code,
    ts.ScriptTarget.Latest,
    true,
    ts.ScriptKind.TS
  );
  /** @type {string[]} */
  const effects = [];
  for (const statement of source.statements) {
    if (ts.isClassDeclaration(statement)) {
      for (const decorator of ts.getDecorators(statement) ?? []) {
        const call = decorator.expression;
        if (
          ts.isCallExpression(call) &&
          ts.isIdentifier(call.expression) &&
          call.expression.text === 'customElement'
        ) {
          effects.push('@customElement');
        }
      }
      effects.push(...effectsOf(statement));
      continue;
    }
    if (ts.isImportDeclaration(statement) || ts.isFunctionDeclaration(statement)) {
      continue;
    }
    effects.push(...effectsOf(statement));
  }
  return [...new Set(effects)];
}

/**
 * Turns a `sideEffects` pattern into a regular expression over paths relative to the package,
 * the way webpack, Rspack and Rollup read it: `*` stays within a folder and `**` crosses them.
 *
 * @param {string} pattern
 */
export function sideEffectsPatternToRegExp(pattern) {
  const body = pattern
    .replace(/^\.\//, '')
    .split(/(\*\*\/|\*\*|\*)/)
    .map((part) => {
      if (part === '**/') {
        return '(?:.*/)?';
      }
      if (part === '**') {
        return '.*';
      }
      if (part === '*') {
        return '[^/]*';
      }
      return part.replace(/[.+?^${}()|[\]\\]/g, '\\$&');
    })
    .join('');
  return new RegExp(`^${body}$`);
}

/**
 * @param {string} dir
 * @returns {string[]}
 */
function listSourceFiles(dir) {
  return readdirSync(dir, {withFileTypes: true, recursive: true})
    .filter((entry) => entry.isFile() && /\.(ts|css)$/.test(entry.name))
    .map((entry) => join(entry.parentPath, entry.name));
}

/**
 * @param {string} packageRoot
 * @returns {string[]}
 */
function readSideEffectsPatterns(packageRoot) {
  const {sideEffects} = JSON.parse(readFileSync(join(packageRoot, 'package.json'), 'utf8'));
  return Array.isArray(sideEffects) ? sideEffects : [];
}

/**
 * Lists the npm build's modules, as paths relative to the package, with the side effects that
 * the source of each one runs when it loads.
 *
 * @param {string} packageRoot
 */
export function listBuiltModules(packageRoot) {
  return listSourceFiles(join(packageRoot, SOURCE_DIR)).flatMap((file) => {
    const sourcePath = relative(packageRoot, file).split(sep).join('/');
    if (SKIPPED.test(sourcePath)) {
      return [];
    }
    if (sourcePath.startsWith('src/themes/') && sourcePath.endsWith('.css')) {
      return [{builtPath: sourcePath.replace(/^src\//, 'dist/'), effects: ['stylesheet']}];
    }
    if (!sourcePath.endsWith('.ts')) {
      return [];
    }
    const builtPath = sourcePath.replace(/^src\//, 'dist/esm/').replace(/\.ts$/, '.js');
    if (ENTRY_POINT.test(sourcePath)) {
      return [{builtPath, effects: ['component entry point']}];
    }
    return [{builtPath, effects: moduleSideEffects(file, readFileSync(file, 'utf8'))}];
  });
}

/**
 * Finds the modules of the npm build that have a side effect but that no `sideEffects`
 * pattern matches.
 *
 * @param {string} packageRoot
 */
export function findUndeclaredSideEffects(packageRoot) {
  const patterns = readSideEffectsPatterns(packageRoot).map(sideEffectsPatternToRegExp);
  return listBuiltModules(packageRoot).filter(
    ({builtPath, effects}) =>
      effects.length > 0 && !patterns.some((pattern) => pattern.test(builtPath))
  );
}

/**
 * Finds the `sideEffects` patterns that match no module with a side effect, such as a pattern
 * left behind when a file moves.
 *
 * @param {string} packageRoot
 */
export function findUnusedSideEffectsPatterns(packageRoot) {
  const modules = listBuiltModules(packageRoot).filter(({effects}) => effects.length > 0);
  return readSideEffectsPatterns(packageRoot).filter((pattern) => {
    const regExp = sideEffectsPatternToRegExp(pattern);
    return !modules.some(({builtPath}) => regExp.test(builtPath));
  });
}
