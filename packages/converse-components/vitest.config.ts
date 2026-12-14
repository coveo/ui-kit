import {fileURLToPath} from 'node:url';
import {defineConfig} from 'vitest/config';

export default defineConfig({
  resolve: {
    alias: {'#dev-mode': fileURLToPath(new URL('./src/dev-mode/on.ts', import.meta.url))},
  },
  test: {
    environment: 'jsdom',
    include: ['src/**/*.test.ts'],
  },
});
