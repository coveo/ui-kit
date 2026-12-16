/**
 * Mutation testing for Converse (KIT-6743).
 * Run it with `pnpm run test:mutation` from packages/converse.
 */
// Pins the inputs of the fast-check laws for every test run Stryker starts (see vitest.setup.js).
process.env.FC_SEED ??= '20261216';

export default {
  testRunner: 'vitest',
  // pnpm hides the runner from Stryker's automatic plugin discovery.
  plugins: ['@stryker-mutator/vitest-runner'],
  vitest: {configFile: 'vitest.config.js', related: true},
  coverageAnalysis: 'perTest',
  ignoreStatic: true,
  mutate: [
    'src/**/*.ts',
    '!src/**/*.test.ts',
    '!src/**/*.test-d.ts',
    '!src/**/types.ts',
    '!src/**/*-types.ts',
    '!src/**/index.ts',
    '!src/private.ts',
  ],
  incremental: true,
  incrementalFile: 'reports/mutation/stryker-incremental.json',
  thresholds: {high: 80, low: 60, break: null},
  concurrency: 8,
  reporters: ['clear-text', 'progress', 'html', 'json'],
  htmlReporter: {fileName: 'reports/mutation/mutation.html'},
  jsonReporter: {fileName: 'reports/mutation/mutation.json'},
  tempDirName: '.stryker-tmp',
};
