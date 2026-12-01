import {defineConfig, devices} from '@playwright/test';

// CI keeps the default ports. To run the suite next to another app, set PORT and MOCK_API_PORT.
const PORT = process.env.PORT ?? '3000';
const MOCK_API_PORT = process.env.MOCK_API_PORT ?? '9090';
const BASE_URL = `http://localhost:${PORT}`;
const MOCK_API_URL = `http://localhost:${MOCK_API_PORT}`;

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: [['html'], ['../../../utils/ci/playwright-record-reporter.mjs']],
  use: {
    baseURL: BASE_URL,
    trace: 'on-first-retry',
  },
  projects: [
    {
      name: 'chromium',
      use: {...devices['Desktop Chrome']},
    },
  ],
  webServer: [
    {
      // Standalone Express server powered by @mswjs/http-middleware.
      command: 'node mocks/mock-server.mjs',
      url: `${MOCK_API_URL}/health`,
      // Never test a server that another app left on the port.
      reuseExistingServer: false,
      timeout: 30 * 1000,
      env: {MOCK_API_PORT},
    },
    {
      // Run the production build so tests exercise the same output users ship.
      // MOCK_API_URL is read at runtime, both by the server and — through the
      // global published by the root layout — by the browser.
      command: 'pnpm start',
      url: BASE_URL,
      reuseExistingServer: false,
      timeout: 120 * 1000,
      env: {MOCK_API_URL, PORT},
    },
  ],
});
