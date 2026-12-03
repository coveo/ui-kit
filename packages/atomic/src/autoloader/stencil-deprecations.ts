// The loader and the autoloader import this module only when a deprecated path runs, so that the deprecation helper
// stays out of the loader's initial bundle. They ignore a failure to load it: a warning must not stop the components from
// loading.
import {warnDeprecatedOnce} from '@/src/utils/deprecation-utils';

export function warnOnStencilLoaderArguments() {
  warnDeprecatedOnce(
    console,
    'Calling `defineCustomElements` with the Stencil loader arguments (window, options, root)',
    'Pass the root as the only argument instead.'
  );
}

export function warnOnHydratedShadowRoot(host: Element) {
  warnDeprecatedOnce(
    console,
    `Loading the Atomic components in the shadow root of \`${host.tagName.toLowerCase()}\` when it gets the \`hydrated\` class`,
    "Register the element's shadow root with `defineCustomElements(shadowRoot)` in its `componentWillLoad()` or `componentDidLoad()` instead."
  );
}
