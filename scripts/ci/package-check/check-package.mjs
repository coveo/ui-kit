#!/usr/bin/env node
/**
 * Packs the package in the current directory the way `pnpm publish` would, then fails on every
 * publint message (suggestions included), every Are The Types Wrong problem in every resolution
 * mode and every departure from the v4 file naming and entry-field convention (ADR 0009), unless
 * `ignores.mjs` records a reason for it. Samples, which are app templates, only run publint.
 */
import {execFileSync} from 'node:child_process';
import {mkdtempSync, readdirSync, readFileSync, rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {checkPackage, createPackageFromTarballData} from '@arethetypeswrong/core';
import {publint} from 'publint';
import {formatMessage, formatMessagePath} from 'publint/utils';
import {conventionFindings} from './convention.mjs';
import {
  applyIgnores,
  attwFindings,
  ignoresFor,
  publintFindings,
  validateIgnores,
} from './findings.mjs';
import {ignores} from './ignores.mjs';

const invalidIgnores = validateIgnores(ignores);
if (invalidIgnores.length > 0) {
  console.error(
    `Invalid entries in scripts/ci/package-check/ignores.mjs:\n${invalidIgnores.join('\n')}`
  );
  process.exit(1);
}

const packageJson = JSON.parse(readFileSync('package.json', 'utf8'));
const tarball = pack();

const {messages, pkg} = await publint({
  pack: {
    tarball: tarball.buffer.slice(tarball.byteOffset, tarball.byteOffset + tarball.byteLength),
  },
  level: 'suggestion',
});
const findings = publintFindings(messages, {
  format: (message) => formatMessage(message, pkg, {color: false}),
  formatPath: formatMessagePath,
});

if (packageJson.name.startsWith('@coveo/ui-kit-sample-')) {
  console.info(
    'attw and the ADR 0009 convention: skipped, samples are app templates that @coveo/create-ui copies, not libraries.'
  );
} else {
  const packed = createPackageFromTarballData(tarball);
  const root = `/node_modules/${packed.packageName}/`;
  findings.push(
    ...conventionFindings(
      pkg,
      packed.listFiles().map((file) => file.slice(root.length)),
      (file) => packed.readFile(`${root}${file}`)
    )
  );
  if (pkg.exports === undefined) {
    console.info(
      'attw: skipped, the package has no `exports` field, so there is nothing to import.'
    );
  } else {
    findings.push(...attwFindings(await checkPackage(packed)));
  }
}

const {failures, ignored, unused} = applyIgnores(findings, ignoresFor(ignores, packageJson.name));

for (const {finding, ignore} of ignored) {
  console.info(`ignored  ${describe(finding)}\n         reason: ${ignore.reason}`);
}
for (const finding of failures) {
  console.error(`FAILED   ${describe(finding)}\n         ${finding.message}`);
}
for (const ignore of unused) {
  console.error(
    `UNUSED   ignore ${JSON.stringify(ignore)}: it matches no finding, remove it from scripts/ci/package-check/ignores.mjs.`
  );
}

if (failures.length > 0 || unused.length > 0) {
  console.error(
    `\n${packageJson.name}: ${failures.length} finding(s) and ${unused.length} unused ignore(s). Fix the package, or record an ignore with its reason in scripts/ci/package-check/ignores.mjs.`
  );
  process.exitCode = 1;
} else {
  console.info(
    `${packageJson.name}: publint, attw and the ADR 0009 convention report no unignored findings (${ignored.length} ignored).`
  );
}

function pack() {
  const destination = mkdtempSync(join(tmpdir(), 'package-check-'));
  try {
    execFileSync('pnpm', ['pack', '--pack-destination', destination], {
      stdio: ['ignore', 'ignore', 'inherit'],
    });
    const [file] = readdirSync(destination).filter((name) => name.endsWith('.tgz'));
    return new Uint8Array(readFileSync(join(destination, file)));
  } finally {
    rmSync(destination, {recursive: true, force: true});
  }
}

function describe(finding) {
  switch (finding.tool) {
    case 'attw':
      return `attw        ${finding.rule}  mode=${finding.mode}  entrypoint=${finding.entrypoint}`;
    case 'convention':
      return `convention  ${finding.rule}  at ${finding.path}`;
    default:
      return `publint     ${finding.level} ${finding.rule}  at ${finding.path}`;
  }
}
