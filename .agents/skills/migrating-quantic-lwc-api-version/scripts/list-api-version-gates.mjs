#!/usr/bin/env node
// Lists the LWC compiler features that switch on or off between two apiVersions.
// Usage: node list-api-version-gates.mjs --to <version> [--from <version>]
// --from defaults to the sourceApiVersion in packages/quantic/sfdx-project.json.
import {existsSync, readdirSync, readFileSync} from 'node:fs';
import {join} from 'node:path';

const repoRoot = join(import.meta.dirname, '..', '..', '..', '..');

function argument(name) {
  const index = process.argv.indexOf(`--${name}`);
  return index === -1 ? undefined : process.argv[index + 1];
}

function compareVersions(a, b) {
  const [aParts, bParts] = [a, b].map((v) => v.split('.').map(Number));
  for (let i = 0; i < Math.max(aParts.length, bParts.length); i++) {
    const diff = (aParts[i] ?? 0) - (bParts[i] ?? 0);
    if (diff) return diff;
  }
  return 0;
}

function findLwcShared() {
  const store = join(repoRoot, 'node_modules', '.pnpm');
  const candidates = existsSync(store)
    ? readdirSync(store)
        .filter((name) => /^@lwc\+shared@\d/.test(name))
        .map((name) => ({
          version: name.slice('@lwc+shared@'.length).split('_')[0],
          file: join(store, name, 'node_modules', '@lwc', 'shared', 'dist', 'index.js'),
        }))
        .filter(({file}) => existsSync(file))
        .sort((a, b) => compareVersions(b.version, a.version))
    : [];
  if (!candidates.length) {
    console.error('Cannot find @lwc/shared in node_modules/.pnpm. Run `pnpm install` first.');
    process.exit(2);
  }
  return candidates[0];
}

function parseFeatureMap(source) {
  const allVersions = [...source.matchAll(/^\s*(\d+) \/\* APIVersion\.(\w+) \*\/,?$/gm)].map(
    ([, version, name]) => ({version: Number(version), name})
  );
  const body = source.match(/function minApiVersion\([^)]*\) \{([\s\S]*?)\n\}/)?.[1];
  if (!body || !allVersions.length) {
    console.error('Cannot parse the API version map in @lwc/shared. Its build format may have changed: read packages/shared/src/api-version.ts in salesforce/lwc instead.');
    process.exit(2);
  }
  const features = [];
  let pending = [];
  for (const line of body.split('\n')) {
    const feature = line.match(/case \d+ \/\* APIFeature\.(\w+) \*\//);
    if (feature) pending.push(feature[1]);
    const result = line.match(/return (\d+) \/\* APIVersion\.(\w+) \*\//);
    if (result) {
      for (const name of pending) features.push({name, version: Number(result[1]), release: result[2]});
      pending = [];
    }
  }
  return {allVersions, features};
}

function effectiveVersion(requested, allVersions) {
  const known = allVersions.map(({version}) => version);
  if (requested <= known[0]) return known[0];
  return known.filter((version) => version <= requested).at(-1);
}

const {sourceApiVersion} = JSON.parse(
  readFileSync(join(repoRoot, 'packages', 'quantic', 'sfdx-project.json'), 'utf8')
);
const from = argument('from') ?? sourceApiVersion;
const to = argument('to');
if (!to) {
  console.error('Usage: node list-api-version-gates.mjs --to <version> [--from <version>]');
  process.exit(1);
}

const lwcShared = findLwcShared();
const {allVersions, features} = parseFeatureMap(readFileSync(lwcShared.file, 'utf8'));
const effectiveFrom = effectiveVersion(Number(from), allVersions);
const effectiveTo = effectiveVersion(Number(to), allVersions);
const [low, high] = [Math.min(effectiveFrom, effectiveTo), Math.max(effectiveFrom, effectiveTo)];
const direction = effectiveTo >= effectiveFrom ? 'on' : 'off';
const crossed = features.filter(({version}) => version > low && version <= high);

console.log(`@lwc/shared ${lwcShared.version}: versions ${allVersions[0].version} to ${allVersions.at(-1).version} are known.`);
console.log(`From ${from} (behaves as ${effectiveFrom}) to ${to} (behaves as ${effectiveTo}).`);
if (Number(to) > allVersions.at(-1).version) {
  console.log(`Warning: ${to} is newer than this @lwc/shared knows. Update the LWC packages, or read the release notes for that version.`);
}
if (!crossed.length) {
  console.log('No compiler feature is gated between these versions.');
} else {
  console.log(`Compiler features that turn ${direction}:`);
  for (const {name, version, release} of crossed) {
    console.log(`  ${version}.0 (${release}): ${name}`);
  }
}
console.log('This only covers compiler-gated features. Also read the Salesforce release notes for each version crossed.');
