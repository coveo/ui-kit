import {defineConfig, devices} from '@playwright/test';

// `PORT` lets the suite run next to another app; the server reads the same variable.
const port = Number(process.env.PORT ?? 3000);
const baseURL = `http://localhost:${port}`;

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: [['html'], ['../../../utils/ci/playwright-record-reporter.mjs']],
  use: {
    baseURL,
    trace: 'on-first-retry',
  },
  projects: [
    {
      name: 'chromium',
      use: {...devices['Desktop Chrome']},
    },
  ],
  expect: {
    timeout: 7 * 1000,
  },
  webServer: {
    // Run the production server so tests exercise the same output users ship.
    // `NODE_OPTIONS` preloads the MSW mock server into the Express process so
    // the server-side static-state fetch is deterministic and never hits a live
    // API. The mock is pre-bundled to plain JS by `build:mocks` (esbuild), which
    // resolves the mock package's TypeScript sources ahead of time — avoiding a
    // runtime TypeScript loader in the server process.
    command: 'pnpm start',
    url: baseURL,
    reuseExistingServer: !process.env.CI,
    timeout: 120 * 1000,
    env: {
      NODE_OPTIONS: '--import ./dist-mocks/register.mjs',
      PORT: String(port),
    },
  },
});
