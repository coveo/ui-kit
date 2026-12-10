#!/usr/bin/env node
import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {join, relative} from 'node:path';
import {ignores} from './package-check/ignores.mjs';

const EXCLUDED_PACKAGES = new Set([
  '@coveo/quantic',
  '@coveo/create-atomic',
  '@coveo/create-atomic-component',
  '@coveo/create-atomic-component-project',
  '@coveo/create-atomic-result-component',
  '@coveo/create-atomic-rollup-plugin',
]);
const CHECKER = /^node (\.\.\/)+scripts\/ci\/package-check\/check-package\.mjs$/;

const workspacePackages = JSON.parse(
  execFileSync('pnpm', ['list', '--recursive', '--json', '--depth=-1', '--long'], {
    encoding: 'utf8',
  })
);
const packages = workspacePackages.filter(
  ({name, private: isPrivate}) => name && !isPrivate && !EXCLUDED_PACKAGES.has(name)
);
const missingTasks = packages.filter(({path}) => {
  const pkg = JSON.parse(readFileSync(join(path, 'package.json'), 'utf8'));
  return !CHECKER.test(pkg.scripts?.['check:package'] ?? '');
});
const workspaceNames = new Set(workspacePackages.map(({name}) => name));
const unknownIgnoreKeys = Object.keys(ignores).filter(
  (key) => key !== '*' && !workspaceNames.has(key)
);

if (missingTasks.length > 0) {
  console.error(
    'The following eligible public packages are missing a "check:package" script that runs `node <path to>/scripts/ci/package-check/check-package.mjs`:'
  );
  for (const {name, path} of missingTasks) {
    console.error(`- ${name} (${relative(process.cwd(), join(path, 'package.json'))})`);
  }
  process.exitCode = 1;
}
if (unknownIgnoreKeys.length > 0) {
  console.error(
    'scripts/ci/package-check/ignores.mjs has ignores for packages outside the workspace:'
  );
  for (const key of unknownIgnoreKeys) {
    console.error(`- ${key}`);
  }
  process.exitCode = 1;
}
if (!process.exitCode) {
  console.info(
    `All ${packages.length} eligible public packages run publint and attw through check:package.`
  );
}
