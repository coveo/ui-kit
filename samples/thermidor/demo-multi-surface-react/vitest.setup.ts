import {vi} from 'vitest';
import {loadSampleConfiguration} from './src/env.js';

global.ResizeObserver = class {
  observe() {}
  unobserve() {}
  disconnect() {}
};

vi.stubGlobal('fetch', async () =>
  Response.json({organizationId: 'searchuisamples', accessToken: 'xx-test-access-token'})
);
await loadSampleConfiguration();
vi.unstubAllGlobals();
