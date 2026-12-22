#!/usr/bin/env node
import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {join, relative} from 'node:path';
import {typedEntryPoints} from './api-report/entry-points.mjs';
import {ignores} from './package-check/ignores.mjs';

const EXCLUDED_PACKAGES = new Set(['@coveo/quantic']);
const SAMPLE_PREFIX = '@coveo/ui-kit-sample-';
const CHECKER = /^node (\.\.\/)+scripts\/ci\/package-check\/check-package\.mjs$/;
const API_CHECKER = /^node (\.\.\/)+scripts\/ci\/api-report\/check-api-report\.mjs$/;
const API_UPDATER = /^node (\.\.\/)+scripts\/ci\/api-report\/check-api-report\.mjs --update$/;

const workspacePackages = JSON.parse(
  execFileSync('pnpm', ['list', '--recursive', '--json', '--depth=-1', '--long'], {
    encoding: 'utf8',
  })
);
const packages = workspacePackages.filter(
  ({name, private: isPrivate}) => name && !isPrivate && !EXCLUDED_PACKAGES.has(name)
);
const packageJsonOf = ({path}) => JSON.parse(readFileSync(join(path, 'package.json'), 'utf8'));
const scriptsOf = (pkg) => packageJsonOf(pkg).scripts ?? {};
const missingTasks = packages.filter((pkg) => !CHECKER.test(scriptsOf(pkg)['check:package'] ?? ''));
// A package has a public API to report when its exports declare types, or when it publishes a
// built folder whose package.json does (Atomic Angular). Command-line packages, which declare only
// `bin`, packages that no longer ship code, and samples, which are app templates, have none.
const hasTypedEntryPoints = (pkg) => {
  const packageJson = packageJsonOf(pkg);
  return (
    packageJson.publishConfig?.directory !== undefined || typedEntryPoints(packageJson).length > 0
  );
};
const apiPackages = packages.filter(
  (pkg) => !pkg.name.startsWith(SAMPLE_PREFIX) && hasTypedEntryPoints(pkg)
);
const missingApiTasks = apiPackages.filter((pkg) => {
  const scripts = scriptsOf(pkg);
  return (
    !API_CHECKER.test(scripts['check:api'] ?? '') || !API_UPDATER.test(scripts['update:api'] ?? '')
  );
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
if (missingApiTasks.length > 0) {
  console.error(
    'The following eligible public packages are missing a "check:api" script that runs `node <path to>/scripts/ci/api-report/check-api-report.mjs`, or an "update:api" script that runs it with `--update`:'
  );
  for (const {name, path} of missingApiTasks) {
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
    `All ${packages.length} eligible public packages run publint and attw through check:package, and the ${apiPackages.length} libraries check their API reports through check:api.`
  );
}
