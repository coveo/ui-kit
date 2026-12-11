import {readdirSync, readFileSync} from 'node:fs';
import {dirname, join, relative, sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import ts from 'typescript';
import {describe, expect, it} from 'vitest';

/**
 * `@coveo/headless` declares `"sideEffects": false`, so bundlers drop any of its modules whose
 * exports nothing uses. Code that a module runs when it loads, such as `dayjs.extend(plugin)`,
 * would then silently stop running. Run it from the function that needs it instead.
 */

const packageRoot = dirname(dirname(fileURLToPath(import.meta.url)));
/** The files that `tsconfig.build-esm.json` leaves out of the npm build. */
const NOT_BUILT = /\.(test|test-d|spec)\.ts$|\.d\.ts$/;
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
 * instantiated.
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
    if (ts.isClassLike(child)) {
      classDefinitionParts(child).forEach(visit);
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
      if (
        ts.isPropertyAccessExpression(callee) &&
        callee.name.text === 'extend' &&
        rootIdentifier(callee.expression) === 'dayjs'
      ) {
        effects.push('dayjs.extend');
      }
    }
    if (
      ts.isBinaryExpression(child) &&
      child.operatorToken.kind >= ts.SyntaxKind.FirstAssignment &&
      child.operatorToken.kind <= ts.SyntaxKind.LastAssignment &&
      !ts.isIdentifier(child.left) &&
      GLOBALS.has(rootIdentifier(child.left) ?? '')
    ) {
      effects.push(`${rootIdentifier(child.left)} write`);
    }
    ts.forEachChild(child, visit);
  };
  visit(node);
  return effects;
}

/**
 * Lists the code a module runs when it loads that changes something outside the module.
 *
 * @param {string} code
 * @returns {string[]}
 */
function loadTimeEffects(code) {
  const source = ts.createSourceFile('module.ts', code, ts.ScriptTarget.Latest, true);
  /** @type {string[]} */
  const effects = [];
  for (const statement of source.statements) {
    if (ts.isImportDeclaration(statement)) {
      if (!statement.importClause) {
        effects.push(`import ${statement.moduleSpecifier.getText()}`);
      }
      continue;
    }
    if (
      ts.isExportDeclaration(statement) ||
      ts.isFunctionDeclaration(statement) ||
      ts.isInterfaceDeclaration(statement) ||
      ts.isTypeAliasDeclaration(statement) ||
      ts.isEnumDeclaration(statement) ||
      ts.isModuleDeclaration(statement)
    ) {
      continue;
    }
    if (
      ts.isVariableStatement(statement) ||
      ts.isClassDeclaration(statement) ||
      ts.isExportAssignment(statement)
    ) {
      effects.push(...effectsOf(statement));
      continue;
    }
    effects.push(`top-level ${ts.SyntaxKind[statement.kind]}`);
  }
  return [...new Set(effects)];
}

function findModulesWithLoadTimeEffects() {
  return readdirSync(join(packageRoot, 'src'), {withFileTypes: true, recursive: true})
    .filter((entry) => entry.isFile() && entry.name.endsWith('.ts') && !NOT_BUILT.test(entry.name))
    .map((entry) => join(entry.parentPath, entry.name))
    .map((file) => ({
      file: relative(packageRoot, file).split(sep).join('/'),
      effects: loadTimeEffects(readFileSync(file, 'utf8')),
    }))
    .filter(({effects}) => effects.length > 0);
}

describe('side-effects', () => {
  it('should build no module that runs code with effects when it loads', () => {
    expect(
      findModulesWithLoadTimeEffects(),
      'package.json declares "sideEffects": false, so bundlers drop these modules whenever nothing uses their exports, and their load-time code would not run. Move that code into the function that needs it'
    ).toEqual([]);
  }, 30_000);

  describe('#loadTimeEffects', () => {
    it('should detect dayjs.extend at the top level', () => {
      const code = "import dayjs from 'dayjs';\ndayjs.extend(utc);";

      expect(loadTimeEffects(code)).toEqual(['top-level ExpressionStatement']);
    });

    it('should detect dayjs.extend in a top-level initializer', () => {
      const code = 'export const extended = dayjs.extend(utc);';

      expect(loadTimeEffects(code)).toEqual(['dayjs.extend']);
    });

    it('should ignore dayjs.extend inside a function', () => {
      const code = 'export function guess() {\n  dayjs.extend(utc);\n  return dayjs.tz.guess();\n}';

      expect(loadTimeEffects(code)).toEqual([]);
    });

    it('should detect an import without bindings', () => {
      expect(loadTimeEffects("import './polyfill.js';")).toEqual(["import './polyfill.js'"]);
    });

    it('should detect a global write in an immediately invoked function', () => {
      const code = 'export const x = (() => {\n  window.CoveoHeadless = {};\n  return 1;\n})();';

      expect(loadTimeEffects(code)).toEqual(['window write']);
    });

    it('should detect a class static block', () => {
      const code = 'export class A {\n  static {\n    dayjs.extend(utc);\n  }\n}';

      expect(loadTimeEffects(code)).toEqual(['dayjs.extend']);
    });

    it('should ignore declarations and pure initializers', () => {
      const code = [
        "import {createAction} from '@reduxjs/toolkit';",
        "export const action = createAction('a');",
        'export class B {\n  static c = 1;\n}',
        "export * from './c.js';",
      ].join('\n');

      expect(loadTimeEffects(code)).toEqual([]);
    });
  });
});
