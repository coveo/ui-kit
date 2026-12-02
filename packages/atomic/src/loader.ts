import {warnDeprecatedOnce} from '@/src/utils/deprecation-utils';
import {registerAutoloader} from './autoloader/index.js';

type AutoloaderRoot = Element | ShadowRoot | DocumentFragment;

const isAutoloaderRoot = (value: unknown): value is AutoloaderRoot =>
  typeof window !== 'undefined' && (value instanceof Element || value instanceof DocumentFragment);

/**
 * Registers the Atomic components in the root, and those added to it later.
 *
 * @param root - The element, shadow root or fragment to watch. Defaults to the whole document.
 */
export function defineCustomElements(root?: AutoloaderRoot): Promise<void>;
/**
 * @deprecated Will be removed in Atomic v4. Pass the root as the only argument instead.
 */
export function defineCustomElements(...args: unknown[]): Promise<void>;
export async function defineCustomElements(...args: unknown[]) {
  const [root] = args;
  if (args.length <= 1 && (root === undefined || isAutoloaderRoot(root))) {
    registerAutoloader(root);
    return;
  }

  warnDeprecatedOnce(
    console,
    'Calling `defineCustomElements` with the Stencil loader arguments (window, options, root)',
    'Pass the root as the only argument instead.'
  );
  const rootElementAutoloader = args.length > 2 ? args.pop() : undefined;
  registerAutoloader(rootElementAutoloader as AutoloaderRoot | undefined);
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
