import {readdirSync, readFileSync, writeFileSync} from 'node:fs';
import {join, relative} from 'node:path';
import {fileURLToPath} from 'node:url';
import {Ajv2020} from 'ajv/dist/2020.js';
import {describe, expect, it} from 'vitest';
import {formatJson} from './format-json.js';
import {runScenario} from './runner.js';
import type {Contracts, Scenario, ScenarioConfig} from './scenario.js';

/**
 * Runs the language-neutral conformance suite (`conformance/`) against the TypeScript SDK. Each
 * scenario file is checked against `scenario.schema.json`, then run; the Swift and Kotlin SDKs run
 * the same files with their own runners.
 */

const root = fileURLToPath(new URL('../../conformance/', import.meta.url));

function readJson<T>(path: string): T {
  return JSON.parse(readFileSync(path, 'utf8')) as T;
}

function scenarioFiles(directory: string): string[] {
  return readdirSync(directory, {withFileTypes: true})
    .flatMap((entry) => {
      const path = join(directory, entry.name);
      if (entry.isDirectory()) {
        return scenarioFiles(path);
      }
      return entry.name.endsWith('.json') ? [path] : [];
    })
    .sort();
}

const ajv = new Ajv2020({allErrors: true, strict: true, strictRequired: false});
const validateScenario = ajv.compile(readJson(join(root, 'scenario.schema.json')));
const defaults = readJson<ScenarioConfig>(join(root, 'defaults.json'));
const loadContracts = (name: string) =>
  readJson<Contracts>(join(root, 'contracts', `${name}.json`));
const files = scenarioFiles(join(root, 'scenarios'));

describe('conformance scenarios', () => {
  it('finds the scenarios', () => {
    expect(files.length).toBeGreaterThan(0);
  });

  for (const file of files) {
    const name = relative(join(root, 'scenarios'), file).replace(/\.json$/, '');
    it(name, async () => {
      const scenario = readJson<Scenario>(file);
      if (!validateScenario(scenario)) {
        throw new Error(`Not a valid scenario: ${ajv.errorsText(validateScenario.errors)}`);
      }
      const update = process.env.CONFORMANCE_UPDATE === '1';
      await runScenario(scenario, {defaults, loadContracts, update});
      if (update) {
        writeFileSync(file, formatJson(scenario));
      }
    });
  }
});
