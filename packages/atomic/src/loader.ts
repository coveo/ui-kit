import {registerAutoloader} from './autoloader/index.js';

type AutoloaderRoot = Element | ShadowRoot | DocumentFragment;

const ELEMENT_NODE = 1;
const DOCUMENT_NODE = 9;
const DOCUMENT_FRAGMENT_NODE = 11;

// `nodeType` also recognizes the nodes of another frame, which fail `instanceof`, and needs no DOM global during SSR.
const isRoot = (value: unknown): value is AutoloaderRoot | Document =>
  typeof value === 'object' &&
  value !== null &&
  'nodeType' in value &&
  (value.nodeType === ELEMENT_NODE ||
    value.nodeType === DOCUMENT_NODE ||
    value.nodeType === DOCUMENT_FRAGMENT_NODE);

const isDocument = (root: AutoloaderRoot | Document): root is Document =>
  root.nodeType === DOCUMENT_NODE;

/**
 * Registers the Atomic components in the root, and those added to it later.
 *
 * @param root - The element, shadow root, fragment or document to watch. Without it, or with `null`, watches the whole document.
 * @throws TypeError, through the returned promise, when `root` is not a node, such as the `window` that the Stencil loader took.
 */
export async function defineCustomElements(root?: AutoloaderRoot | Document | null) {
  if (root !== undefined && root !== null && !isRoot(root)) {
    throw new TypeError(
      'defineCustomElements takes only the root to watch: call `defineCustomElements()` to watch the whole page, or pass an element, shadow root, fragment or document. Atomic v4 removed the Stencil loader arguments (window, options, root).'
    );
  }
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
