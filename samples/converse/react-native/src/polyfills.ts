import {getRandomValues, randomUUID} from 'expo-crypto';
import {installCrypto, missingConverseGlobals} from './runtime';

installCrypto({getRandomValues, randomUUID});

const missing = missingConverseGlobals();
if (missing.length > 0) {
  throw new Error(
    `@coveo/converse needs these globals, which this runtime lacks: ${missing.join(', ')}.`
  );
}
