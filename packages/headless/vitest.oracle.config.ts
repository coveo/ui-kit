import {defineConfig} from 'vitest/config';

process.env.TZ = 'Australia/Eucla';

export default defineConfig({
  test: {
    globals: true,
    include: ['src/**/*.oracle.test.ts'],
  },
});
