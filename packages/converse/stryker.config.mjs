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
  // Every mutant is killed or marked equivalent with its reason in the source, so any survivor
  // fails the run: a new survivor is either a missing rule (a law or a test) or a mutant to explain.
  thresholds: {high: 100, low: 99, break: 100},
  // Stryker's default, one runner per CPU but one: 8 overloads a 4-CPU CI runner.
  reporters: ['clear-text', 'progress', 'html', 'json'],
  htmlReporter: {fileName: 'reports/mutation/mutation.html'},
  jsonReporter: {fileName: 'reports/mutation/mutation.json'},
  tempDirName: '.stryker-tmp',
};
