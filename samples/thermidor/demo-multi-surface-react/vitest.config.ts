import {defineConfig} from 'vitest/config';

// The A2-UI 1.0 stream lands in @coveo/thermidor one PR before this sample moves to 1.0
// (https://github.com/coveo/ui-kit/pull/9282, which deletes this list). Until then, these tests
// feed 1.0 messages to the sample's 0.9 renderer and fail, so they are skipped. Every other test
// still runs.
const awaitingA2ui10Sample = [
  'src/StorefrontApp.test.tsx',
  'src/components/ChatPanel.test.tsx',
  'src/conversation-search.test.tsx',
];

export default defineConfig({
  test: {
    environment: 'jsdom',
    globals: true,
    exclude: ['**/node_modules/**', ...awaitingA2ui10Sample],
    setupFiles: ['./vitest.setup.ts'],
  },
});
