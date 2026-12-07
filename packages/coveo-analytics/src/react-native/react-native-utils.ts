import {v4 as uuidv4} from 'uuid';

export const ReactNativeRuntimeWarning = `
        We've detected you're using React Native but have not provided the corresponding runtime.
        For an optimal experience, import the client from "coveo.analytics/react-native", pass it a ReactNativeRuntime with a storage, and import a crypto.getRandomValues polyfill first.
        Follow the Readme on how to set it up: https://github.com/coveo/ui-kit/tree/main/packages/coveo-analytics#using-react-native
    `;

export function isReactNative() {
  return typeof navigator != 'undefined' && navigator.product == 'ReactNative';
}

export const missingGetRandomValuesMessage =
  'coveo.analytics needs `crypto.getRandomValues` to create a visitor ID, and this runtime does not provide it. ' +
  "In React Native, import a polyfill before importing coveo.analytics/react-native: `import 'react-native-get-random-values';`, " +
  'or set `globalThis.crypto.getRandomValues` from `expo-crypto`.';

/**
 * Hermes, the React Native engine, has no `crypto.getRandomValues`, which `uuid` needs. Fail with
 * the fix instead of `uuid`'s generic error.
 */
export function generateVisitorId() {
  if (typeof globalThis.crypto?.getRandomValues !== 'function') {
    throw new Error(missingGetRandomValuesMessage);
  }
  return uuidv4();
}
