import {registerAutoloader} from './autoloader/index.js';

/**
 * Registers the Atomic components in the root, and those added to it later.
 *
 * @param root - The element, shadow root or fragment to watch. Defaults to the whole document.
 */
export const defineCustomElements = async (root?: Element | ShadowRoot | DocumentFragment) => {
  registerAutoloader(root);
};
/**
 * @deprecated The applyPolyfills function has been removed. It has always been a no-op, and should not be used.
 */
export const applyPolyfills = () => {
  throw new Error(
    'The applyPolyfills function has been removed. It has always been a no-op, and should not be used.'
  );
};
/**
 * @deprecated Since v3.52.0, `@coveo/atomic` no longer adds script or style tags. The setNonce function is now a no-op and can be safely removed from your codebase.
 */
export const setNonce = () => {
  console.warn(
    'Since v3.52.0, `@coveo/atomic` no longer adds script or style tags. The setNonce function is now a no-op and can be safely removed from your codebase.'
  );
};

export * from './versions.js';
