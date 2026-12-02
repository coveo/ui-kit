import {registerAutoloader} from './autoloader/index.js';

type AutoloaderRoot = Element | ShadowRoot | DocumentFragment;

const DOCUMENT_NODE = 9;

const isDocument = (root: AutoloaderRoot | Document): root is Document =>
  root.nodeType === DOCUMENT_NODE;

/**
 * Registers the Atomic components in the root, and those added to it later.
 *
 * @param root - The element, shadow root, fragment or document to watch. Without it, or with `null`, watches the whole document.
 */
export async function defineCustomElements(root?: AutoloaderRoot | Document | null) {
  registerAutoloader(root && isDocument(root) ? root.documentElement : (root ?? undefined));
}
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
