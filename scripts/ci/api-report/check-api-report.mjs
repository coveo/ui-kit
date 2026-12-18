#!/usr/bin/env node
/**
 * Runs api-extractor on the built `.d.ts` of every public entry point of the package in the current
 * directory, and compares each result with the API report committed under `api-report/`.
 *
 * - `node <path to>/scripts/ci/api-report/check-api-report.mjs` fails when a report is missing or
 *   differs from the public surface the build produces (CI).
 * - `node <path to>/scripts/ci/api-report/check-api-report.mjs --update` writes the reports instead.
 *
 * Entry points come from the `exports` field of the published `package.json` (the one in
 * `publishConfig.directory` when the package publishes a subfolder), so a new entry point gets a
 * report without any configuration. `api-report/entry-points.json` records every subpath of
 * `exports` and the report it maps to, so renaming or removing a subpath also fails the check. See "Public API reports" in CONTRIBUTING.md.
 */
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import {tmpdir} from 'node:os';
import {join, resolve} from 'node:path';
import {parseArgs} from 'node:util';
import {Extractor, ExtractorConfig, ExtractorLogLevel} from '@microsoft/api-extractor';
import {
  duplicateReportFileNames,
  entryPointManifest,
  isManifestUpToDate,
  reportFileName,
  serializeManifest,
  typedEntryPoints,
} from './entry-points.mjs';
import {normalizeReport} from './report.mjs';
import {extractorConfig} from './extractor-config.mjs';

const MANIFEST_FILE_NAME = 'entry-points.json';

const {values} = parseArgs({options: {update: {type: 'boolean', default: false}}});
const update = values.update;

const projectFolder = process.cwd();
const sourcePackageJson = JSON.parse(readFileSync(join(projectFolder, 'package.json'), 'utf8'));
const publishFolder = resolve(projectFolder, sourcePackageJson.publishConfig?.directory ?? '.');
const publishedPackageJsonPath = join(publishFolder, 'package.json');
if (!existsSync(publishedPackageJsonPath)) {
  console.error(`${publishedPackageJsonPath} is missing: build the package first.`);
  process.exit(1);
}
const packageJson = JSON.parse(readFileSync(publishedPackageJsonPath, 'utf8'));
const entryPoints = typedEntryPoints(packageJson);
if (entryPoints.length === 0) {
  console.error(
    `${packageJson.name}: no entry point in "exports" declares a .d.ts "types" condition, so there is no public API to report.`
  );
  process.exit(1);
}

const manifest = entryPointManifest(packageJson);
const duplicates = duplicateReportFileNames(manifest);
if (duplicates.length > 0) {
  console.error(
    `${packageJson.name}: several subpaths of "exports" map to the same report: ${duplicates.join(', ')}.`
  );
  process.exit(1);
}

const reportFolder = join(projectFolder, 'api-report');
mkdirSync(reportFolder, {recursive: true});
const reportTempFolder = mkdtempSync(join(tmpdir(), 'api-report-'));

const failures = [];
for (const {subpath, types} of entryPoints) {
  const typesPath = join(publishFolder, types);
  const fileName = reportFileName(packageJson.name, subpath);
  if (!existsSync(typesPath)) {
    failures.push(`${subpath}: ${typesPath} is missing, build the package first.`);
    continue;
  }
  const config = ExtractorConfig.prepare({
    configObject: extractorConfig({
      projectFolder,
      typesPath,
      reportFolder: reportTempFolder,
      reportTempFolder,
      fileName,
    }),
    configObjectFullPath: undefined,
    packageJsonFullPath: join(projectFolder, 'package.json'),
  });
  const result = Extractor.invoke(config, {
    localBuild: true,
    showVerboseMessages: false,
    messageCallback(message) {
      if (message.logLevel === ExtractorLogLevel.Info && !message.text.includes('Warning:')) {
        message.logLevel = ExtractorLogLevel.None;
      }
    },
  });
  const label = `${subpath} (api-report/${fileName})`;
  if (!result.succeeded || result.warningCount > 0) {
    failures.push(
      `${label}: ${result.errorCount} error(s) and ${result.warningCount} warning(s), see above.`
    );
    continue;
  }
  const report = normalizeReport(readFileSync(join(reportTempFolder, fileName), 'utf8'));
  const committedPath = join(reportFolder, fileName);
  const committed = existsSync(committedPath) ? readFileSync(committedPath, 'utf8') : undefined;
  const upToDate = update
    ? committed === report
    : committed !== undefined && normalizeReport(committed) === report;
  if (upToDate) {
    console.info(`ok       ${label}`);
  } else if (update) {
    writeFileSync(committedPath, report);
    console.info(`updated  ${label}`);
  } else {
    failures.push(`${label}: ${committed === undefined ? 'missing' : 'out of date'}.`);
  }
}

rmSync(reportTempFolder, {recursive: true, force: true});

const expectedReports = new Set(
  entryPoints.map(({subpath}) => reportFileName(packageJson.name, subpath))
);
for (const file of readdirSync(reportFolder)) {
  if (!file.endsWith('.api.md') || expectedReports.has(file)) {
    continue;
  }
  if (update) {
    rmSync(join(reportFolder, file));
    console.info(`removed  api-report/${file}: no entry point in "exports" produces it anymore.`);
  } else {
    failures.push(
      `api-report/${file}: no entry point in "exports" produces this report anymore, delete it.`
    );
  }
}

const manifestPath = join(reportFolder, MANIFEST_FILE_NAME);
const committedManifest = existsSync(manifestPath) ? readFileSync(manifestPath, 'utf8') : undefined;
if (!isManifestUpToDate(committedManifest, manifest)) {
  if (update) {
    writeFileSync(manifestPath, serializeManifest(manifest));
    console.info(`updated  api-report/${MANIFEST_FILE_NAME}`);
  } else {
    failures.push(
      `api-report/${MANIFEST_FILE_NAME}: ${
        committedManifest === undefined ? 'missing' : 'out of date'
      }, the subpaths of "exports" changed.`
    );
  }
}

if (failures.length > 0) {
  for (const failure of failures) {
    console.error(`FAILED   ${failure}`);
  }
  console.error(
    `\n${packageJson.name}: api-extractor failed or the public API differs from the committed reports.${
      update
        ? ''
        : ' Run `pnpm run update:api` in the package folder after building it, review the diff and commit the reports.'
    }`
  );
  process.exitCode = 1;
} else {
  console.info(
    `${packageJson.name}: ${entryPoints.length} entry point(s) match their API reports.`
  );
}
