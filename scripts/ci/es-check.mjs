#!/usr/bin/env node
/**
 * Checks that the built JavaScript of the package in the current directory parses as its target in
 * `scripts/build-targets.mjs`.
 *
 * - By default, it checks every JavaScript file that the package publishes to npm against `npmTarget`.
 *   Pass the publish directory when it isn't the package directory (e.g., `dist`).
 * - With `DEPLOYMENT_ENVIRONMENT=CDN`, it checks the package's CDN bundles listed in
 *   `utils/cdn/cdn-packages.mjs` against their `cdnTargets` entry instead.
 */
import {execFileSync} from 'node:child_process';
import {readdirSync, readFileSync} from 'node:fs';
import {extname, join, relative, resolve, sep} from 'node:path';
import {parse} from 'acorn';
import {cdnPackages} from '../../utils/cdn/cdn-packages.mjs';
import {cdnTargets, npmTarget} from '../build-targets.mjs';

const repoRoot = resolve(import.meta.dirname, '../..');
const latestVersion = 2026;
const javaScriptExtensions = new Set(['.js', '.mjs', '.cjs']);

/**
 * The syntax that each AST node type stands for, when it's newer than ES2015.
 */
const syntaxNames = {
  AwaitExpression: '`await`',
  ChainExpression: 'optional chaining (`?.`)',
  ImportExpression: 'dynamic `import()`',
  MetaProperty: '`import.meta` or `new.target`',
  PrivateIdentifier: 'private class member (`#name`)',
  PropertyDefinition: 'class field',
  StaticBlock: 'class static block',
};

/**
 * @param {string} target E.g., `es2024`.
 */
function toEcmaVersion(target) {
  const version = Number(/^es(\d{4})$/i.exec(target)?.[1]);
  if (!version) {
    throw new Error(`Unsupported target "${target}", expected "esYYYY".`);
  }
  return version;
}

function walk(dir) {
  return readdirSync(dir, {withFileTypes: true}).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) {
      return entry.name === 'node_modules' ? [] : walk(path);
    }
    return [path];
  });
}

function isJavaScript(path) {
  return javaScriptExtensions.has(extname(path));
}

function getPublishedFiles(publishDir) {
  const [{files}] = JSON.parse(
    execFileSync('npm', ['pack', '--dry-run', '--json', '--ignore-scripts'], {
      cwd: publishDir,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'inherit'],
    })
  );
  return files.map(({path}) => join(publishDir, path));
}

/**
 * @param {string} path
 * @param {boolean} isModulePackage Whether the closest `package.json` has `"type": "module"`.
 * @returns {Array<'module' | 'script'>} The ways the file can be loaded, in the order to try them.
 */
function getSourceTypes(path, isModulePackage) {
  switch (extname(path)) {
    case '.mjs':
      return ['module'];
    case '.cjs':
      return ['script'];
    default:
      return isModulePackage ? ['module'] : ['script', 'module'];
  }
}

/**
 * @param {string} source
 * @param {number} ecmaVersion
 * @param {Array<'module' | 'script'>} sourceTypes
 * @returns {{sourceType: 'module' | 'script', error?: SyntaxError & {pos: number, loc: {line: number, column: number}}}}
 */
function tryParse(source, ecmaVersion, sourceTypes) {
  let furthest;
  for (const sourceType of sourceTypes) {
    try {
      parse(source, {ecmaVersion, sourceType});
      return {sourceType};
    } catch (error) {
      if (!(error instanceof SyntaxError)) {
        throw error;
      }
      if (!furthest || error.pos > furthest.error.pos) {
        furthest = {sourceType, error};
      }
    }
  }
  return furthest;
}

/**
 * @returns {any[]} The nodes that contain `pos`, from the root to the deepest one.
 */
function findNodesAt(root, pos) {
  const path = [];
  const visit = (node) => {
    if (!node || typeof node.type !== 'string' || pos < node.start || pos >= node.end) {
      return;
    }
    path.push(node);
    for (const value of Object.values(node)) {
      for (const child of Array.isArray(value) ? value : [value]) {
        if (child && typeof child === 'object') {
          visit(child);
        }
      }
    }
  };
  visit(root);
  return path;
}

function nameSyntax(node) {
  if (node.type === 'Literal' && node.regex) {
    return `regular expression \`/${node.regex.pattern.slice(0, 40)}/${node.regex.flags}\``;
  }
  if (node.type === 'Literal' && typeof node.bigint === 'string') {
    return 'BigInt literal';
  }
  if (node.type === 'Literal' && typeof node.raw === 'string' && /^\d.*_/.test(node.raw)) {
    return 'numeric separator';
  }
  if (node.type === 'VariableDeclaration' && node.kind.includes('using')) {
    return `\`${node.kind}\` declaration`;
  }
  if (node.type === 'LogicalExpression' && node.operator === '??') {
    return 'nullish coalescing (`??`)';
  }
  if (node.type === 'AssignmentExpression' && ['??=', '||=', '&&='].includes(node.operator)) {
    return `logical assignment (\`${node.operator}\`)`;
  }
  if (node.type === 'BinaryExpression' && node.operator === '**') {
    return 'exponentiation (`**`)';
  }
  if (node.type === 'CatchClause' && !node.param) {
    return 'optional catch binding';
  }
  if (node.type === 'ObjectExpression' || node.type === 'ObjectPattern') {
    if (node.properties.some(({type}) => type === 'SpreadElement' || type === 'RestElement')) {
      return 'object spread or rest (`...`)';
    }
  }
  return syntaxNames[node.type];
}

function describeSyntax(source, sourceType, pos) {
  let ast;
  try {
    ast = parse(source, {ecmaVersion: 'latest', sourceType});
  } catch {
    return undefined;
  }
  const nodes = findNodesAt(ast, pos).reverse();
  for (const node of nodes) {
    const name = nameSyntax(node);
    if (name) {
      return name;
    }
  }
  return nodes[0] && `\`${nodes[0].type}\` node`;
}

function getExcerpt(source, {line, column}) {
  const text = source.split(/\r\n|\r|\n|\u2028|\u2029/)[line - 1] ?? '';
  const start = Math.max(0, column - 40);
  const end = Math.min(text.length, column + 40);
  const prefix = start > 0 ? '…' : '';
  const suffix = end < text.length ? '…' : '';
  const excerpt = `${prefix}${text.slice(start, end)}${suffix}`;
  const caret = `${' '.repeat(prefix.length + column - start)}^`;
  return `${excerpt}\n${caret}`;
}

function getOldestVersion(source, sourceTypes, from) {
  for (let version = from; version <= latestVersion; version++) {
    if (!tryParse(source, version, sourceTypes).error) {
      return version;
    }
  }
  return undefined;
}

/**
 * @param {string} path
 * @param {string} target
 * @param {boolean} isModulePackage
 */
function checkFile(path, target, isModulePackage) {
  const source = readFileSync(path, 'utf8');
  const ecmaVersion = toEcmaVersion(target);
  const sourceTypes = getSourceTypes(path, isModulePackage);
  const {error, sourceType} = tryParse(source, ecmaVersion, sourceTypes);
  if (!error) {
    return undefined;
  }
  const oldestVersion = getOldestVersion(source, sourceTypes, ecmaVersion + 1);
  const syntax = oldestVersion ? describeSyntax(source, sourceType, error.pos) : undefined;
  const location = `${relative(repoRoot, path)}:${error.loc.line}:${error.loc.column + 1}`;
  const needs = oldestVersion
    ? `uses ES${oldestVersion} syntax${syntax ? `: ${syntax}` : ''}`
    : 'does not parse with any ECMAScript version';
  return [
    `${location} ${needs} (target: ${target}, parsed as a ${sourceType})`,
    `  ${error.message}`,
    ...getExcerpt(source, error.loc)
      .split('\n')
      .map((line) => `    ${line}`),
  ].join('\n');
}

function getNpmChecks(publishDir) {
  const files = getPublishedFiles(publishDir).filter(isJavaScript);
  return [{label: `npm files of ${relative(repoRoot, publishDir)}`, files, target: npmTarget}];
}

function getCdnChecks(packageDir) {
  return cdnPackages
    .filter(({source}) => {
      const sourceDir = resolve(repoRoot, source);
      return sourceDir === packageDir || sourceDir.startsWith(packageDir + sep);
    })
    .map(({name, source}) => {
      const target = cdnTargets[name];
      if (!target) {
        throw new Error(
          `The CDN bundle "${name}" has no target. Add it to cdnTargets in scripts/build-targets.mjs.`
        );
      }
      const sourceDir = resolve(repoRoot, source);
      let files;
      try {
        files = walk(sourceDir).filter(isJavaScript);
      } catch (error) {
        if (error.code !== 'ENOENT') {
          throw error;
        }
        files = [];
      }
      return {label: `CDN bundle "${name}" (${source})`, files, target};
    });
}

function main() {
  const packageDir = process.cwd();
  const publishDir = resolve(packageDir, process.argv[2] ?? '.');
  const isCdn = process.env.DEPLOYMENT_ENVIRONMENT === 'CDN';
  const {type} = JSON.parse(readFileSync(join(publishDir, 'package.json'), 'utf8'));
  const isModulePackage = type === 'module';

  const checks = isCdn ? getCdnChecks(packageDir) : getNpmChecks(publishDir);
  if (isCdn && checks.length === 0) {
    console.info('No CDN bundles to check.');
    return;
  }

  let failed = false;
  for (const {label, files, target} of checks) {
    if (files.length === 0) {
      console.error(`${label}: no JavaScript files found. Build the package first.`);
      failed = true;
      continue;
    }
    const failures = files.map((file) => checkFile(file, target, isModulePackage)).filter(Boolean);
    if (failures.length > 0) {
      console.error(
        `${label}: ${failures.length} of ${files.length} files are newer than ${target}:`
      );
      for (const failure of failures) {
        console.error(failure);
      }
      failed = true;
    } else {
      console.info(`${label}: all ${files.length} files are within ${target}.`);
    }
  }
  if (failed) {
    process.exitCode = 1;
  }
}

main();
