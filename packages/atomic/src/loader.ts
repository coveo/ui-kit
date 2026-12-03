import {registerAutoloader} from './autoloader/index.js';

type AutoloaderRoot = Element | ShadowRoot | DocumentFragment;
type RootArgument = AutoloaderRoot | Document | null | undefined;

const ELEMENT_NODE = 1;
const DOCUMENT_NODE = 9;
const DOCUMENT_FRAGMENT_NODE = 11;

// `nodeType` also recognizes the nodes of another frame, which fail `instanceof`, and needs no DOM global during SSR.
const isRootArgument = (value: unknown): value is RootArgument => {
  if (value === undefined || value === null) {
    return true;
  }
  if (typeof value !== 'object') {
    return false;
  }
  const {nodeType} = value as {nodeType?: unknown};
  return (
    nodeType === ELEMENT_NODE || nodeType === DOCUMENT_NODE || nodeType === DOCUMENT_FRAGMENT_NODE
  );
};

const isDocument = (root: AutoloaderRoot | Document): root is Document =>
  root.nodeType === DOCUMENT_NODE;

/**
 * Registers the Atomic components in the root, and those added to it later.
 *
 * @param root - The element, shadow root, fragment or document to watch. Without it, or with `null`, watches the whole document.
 */
export function defineCustomElements(root?: AutoloaderRoot | Document | null): Promise<void>;
/**
 * @deprecated Will be removed in Atomic v4. Pass the root as the only argument instead.
 */
export function defineCustomElements(...args: unknown[]): Promise<void>;
export async function defineCustomElements(...args: unknown[]) {
  const [root] = args;
  if (args.length <= 1 && isRootArgument(root)) {
    registerAutoloader(root && isDocument(root) ? root.documentElement : (root ?? undefined));
    return;
  }

  const rootElementAutoloader = args.length > 2 ? args.pop() : undefined;
  registerAutoloader(rootElementAutoloader as AutoloaderRoot | undefined);
  await import('./autoloader/stencil-deprecations.js')
    .then(({warnOnStencilLoaderArguments}) => warnOnStencilLoaderArguments())
    .catch(() => {});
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
