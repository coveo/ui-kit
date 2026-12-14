import {fileURLToPath} from 'node:url';
import {defineConfig} from 'vitest/config';

// Runs scripts/record-scenario.ts, which records a conformance scenario (conformance/README.md).
export default defineConfig({
  resolve: {alias: {'@': fileURLToPath(new URL('..', import.meta.url))}},
  test: {include: ['scripts/record-scenario.ts']},
});
