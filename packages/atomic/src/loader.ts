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

export * from './versions.js';
