import {defineConfig, devices} from '@playwright/test';

// Related-documents prototype: runs `perf/*.perf.ts` against a production build of the sample (in the
// `perf` mode, with React's profiling build) and the mock Converse API, one test at a time.
const MOCK_PORT = 3457;
const PREVIEW_PORT = 4174;

export default defineConfig({
  testDir: './perf',
  testMatch: /.*\.perf\.ts$/,
  fullyParallel: false,
  workers: 1,
  reporter: [['list']],
  use: {
    baseURL: `http://127.0.0.1:${PREVIEW_PORT}`,
    ...devices['Desktop Chrome'],
    // The installed Google Chrome, so the run needs no Playwright browser download.
    channel: 'chrome',
  },
  webServer: [
    {
      command: `PORT=${MOCK_PORT} node --experimental-strip-types ../../../packages/mock-converse-api/src/server.ts`,
      port: MOCK_PORT,
      reuseExistingServer: false,
      timeout: 60_000,
    },
    {
      command: `VITE_COVEO_ENDPOINT=http://localhost:${MOCK_PORT}/schema VITE_COVEO_USE_VITE_PROXY=false pnpm exec vite build --mode perf --outDir dist-perf && pnpm exec vite preview --mode perf --outDir dist-perf --host 127.0.0.1 --port ${PREVIEW_PORT} --strictPort`,
      url: `http://127.0.0.1:${PREVIEW_PORT}`,
      reuseExistingServer: false,
      timeout: 180_000,
    },
  ],
});
