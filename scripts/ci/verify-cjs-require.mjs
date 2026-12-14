#!/usr/bin/env node
// Loads the built package in the current directory through its "require"
// condition (the way a CommonJS consumer does) and checks that the given named
// exports are defined. Catches a CommonJS build that Node loads as ESM, which
// makes `require()` return an object without the expected exports.
//
// Usage, from a package directory, after its build:
//   node ../../scripts/ci/verify-cjs-require.mjs <export> [<export>...]
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {join} from 'node:path';

const packageJsonPath = join(process.cwd(), 'package.json');
const {name} = JSON.parse(readFileSync(packageJsonPath, 'utf8'));
const expectedExports = process.argv.slice(2);

if (expectedExports.length === 0) {
  console.error('Pass at least one export name to check.');
  process.exit(1);
}

// Resolving the package by its own name goes through its "exports" field,
// so this uses the "require" condition, exactly like an external consumer.
const require = createRequire(packageJsonPath);
const loaded = require(name);
const missing = expectedExports.filter((key) => loaded[key] === undefined);

if (missing.length > 0) {
  console.error(
    `require('${name}') is missing these exports: ${missing.join(', ')}.\n` +
      `Resolved file: ${require.resolve(name)}`
  );
  process.exit(1);
}

console.info(
  `require('${name}') exposes ${expectedExports.join(', ')} (${require.resolve(name)}).`
);
