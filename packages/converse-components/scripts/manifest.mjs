// dist/custom-elements.json, with the `dataParts` plugin (see custom-elements-manifest.config.mjs).
import {execFileSync} from 'node:child_process';
import {dirname, join} from 'node:path';
import {fileURLToPath} from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
execFileSync(
  'pnpm',
  ['exec', 'cem', 'analyze', '--config', 'custom-elements-manifest.config.mjs', '--quiet'],
  {
    cwd: root,
    stdio: 'inherit',
  }
);
