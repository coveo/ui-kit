import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {existsSync, mkdtempSync, rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {dirname, join} from 'node:path';
import {afterEach, beforeEach, describe, it} from 'node:test';
import {fileURLToPath} from 'node:url';

const script = join(dirname(fileURLToPath(import.meta.url)), 'if-not-cdn.mjs');
const writeMarker = 'echo ran > marker.txt';

describe('if-not-cdn', () => {
  let packageDir;

  beforeEach(() => {
    packageDir = mkdtempSync(join(tmpdir(), 'if-not-cdn-'));
  });

  afterEach(() => {
    rmSync(packageDir, {recursive: true, force: true});
  });

  function run(args, deploymentEnvironment) {
    const {DEPLOYMENT_ENVIRONMENT: _, ...env} = process.env;
    return spawnSync(process.execPath, [script, ...args], {
      env: {
        ...env,
        INIT_CWD: packageDir,
        ...(deploymentEnvironment && {DEPLOYMENT_ENVIRONMENT: deploymentEnvironment}),
      },
      encoding: 'utf8',
    });
  }

  const markerWritten = () => existsSync(join(packageDir, 'marker.txt'));

  it('runs the command in the folder of the package that called it', () => {
    const {status} = run([writeMarker]);

    assert.equal(status, 0);
    assert.ok(markerWritten());
  });

  it('skips the command when building for the CDN', () => {
    const {status} = run([writeMarker], 'CDN');

    assert.equal(status, 0);
    assert.ok(!markerWritten());
  });

  it('exits with an error when the command fails', () => {
    const {status} = run(['exit 3']);

    assert.notEqual(status, 0);
  });

  it('exits with an error instead of skipping when it gets more than the command', () => {
    const {status, stderr} = run(['--', writeMarker]);

    assert.notEqual(status, 0);
    assert.match(stderr, /one quoted command/);
    assert.ok(!markerWritten());
  });
});
