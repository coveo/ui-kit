#!/usr/bin/env node
/**
 * Fails when a published package or a CDN bundle isn't covered by `scripts/ci/es-check.mjs`.
 */
import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {join, relative, resolve, sep} from 'node:path';
import {cdnPackages} from '../../utils/cdn/cdn-packages.mjs';
import {cdnTargets} from '../build-targets.mjs';

const repoRoot = resolve(import.meta.dirname, '../..');

/**
 * Published packages that don't publish build output.
 */
const excludedPackages = [
  {
    matches: (name) => name === '@coveo/quantic',
    reason: 'Quantic ships Salesforce static resources, which have their own targets',
  },
  {
    matches: (name) => name.startsWith('@coveo/ui-kit-sample-'),
    reason: 'samples ship their source as @coveo/create-ui templates',
  },
];

const workspacePackages = JSON.parse(
  execFileSync('pnpm', ['list', '--recursive', '--json', '--depth=-1', '--long'], {
    cwd: repoRoot,
    encoding: 'utf8',
  })
);
const publishedPackages = workspacePackages.filter(
  ({name, private: isPrivate}) => name && !isPrivate
);
const checkedPackages = publishedPackages.filter(
  ({name}) => !excludedPackages.some(({matches}) => matches(name))
);
const hasEsCheckTask = ({path}) => {
  const pkg = JSON.parse(readFileSync(join(path, 'package.json'), 'utf8'));
  return Boolean(pkg.scripts?.['es-check']);
};

const errors = [];

for (const pkg of checkedPackages.filter((pkg) => !hasEsCheckTask(pkg))) {
  errors.push(
    `${pkg.name} is published but has no "es-check" script (${relative(repoRoot, join(pkg.path, 'package.json'))}).`
  );
}

for (const {name, source} of cdnPackages) {
  if (!cdnTargets[name]) {
    errors.push(
      `The CDN bundle "${name}" has no target: add it to cdnTargets in scripts/build-targets.mjs.`
    );
  }
  const sourceDir = resolve(repoRoot, source);
  const owner = workspacePackages
    .filter(({path}) => sourceDir === path || sourceDir.startsWith(path + sep))
    .sort((a, b) => b.path.length - a.path.length)[0];
  if (!owner || !hasEsCheckTask(owner)) {
    errors.push(
      `The CDN bundle "${name}" (${source}) isn't inside a package with an "es-check" script.`
    );
  }
}

const cdnNames = new Set(cdnPackages.map(({name}) => name));
for (const name of Object.keys(cdnTargets).filter((name) => !cdnNames.has(name))) {
  errors.push(
    `cdnTargets in scripts/build-targets.mjs has a target for "${name}", which isn't in utils/cdn/cdn-packages.mjs.`
  );
}

if (errors.length > 0) {
  for (const error of errors) {
    console.error(error);
  }
  process.exitCode = 1;
} else {
  console.info(
    `All ${checkedPackages.length} published packages and ${cdnPackages.length} CDN bundles are checked by es-check.`
  );
  for (const {reason, matches} of excludedPackages) {
    const names = publishedPackages.filter(({name}) => matches(name)).map(({name}) => name);
    if (names.length > 0) {
      console.info(`Not checked (${reason}): ${names.join(', ')}.`);
    }
  }
}
