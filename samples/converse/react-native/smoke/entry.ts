// Runs in the Hermes CLI, bundled by Metro with the app's Expo config. See scripts/hermes-smoke.mjs.
import './hermes-globals';
import {receive, toHost} from './bridge-fetch';
import {installCrypto, missingConverseGlobals} from '../src/runtime';
import {MOCK_ENDPOINT, runTurn} from '../src/run-turn';

// The app takes these from `expo-crypto`, a native module the CLI can't load.
installCrypto({
  getRandomValues: (array) => {
    for (let index = 0; index < array.length; index++) {
      array[index] = Math.floor(Math.random() * 256);
    }
    return array;
  },
  randomUUID: () =>
    'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (character) => {
      const random = Math.floor(Math.random() * 16);
      return (character === 'x' ? random : (random & 0x3) | 0x8).toString(16);
    }),
});

(globalThis as Record<string, unknown>).__bridge = {receive};

const missing = missingConverseGlobals();
if (missing.length > 0) {
  toHost({type: 'fail', message: `Missing globals: ${missing.join(', ')}`});
} else {
  let updates = 0;
  runTurn({
    endpoint: MOCK_ENDPOINT,
    prompt: 'water sports',
    onUpdate: (update) => {
      updates++;
      toHost({
        type: 'update',
        status: update.status,
        a2uiMessageCount: update.a2uiMessageCount,
        textLength: update.text.length,
      });
    },
  }).then(
    (result) => toHost({type: 'result', updates, ...result}),
    (error: unknown) => toHost({type: 'fail', message: String(error)})
  );
}
