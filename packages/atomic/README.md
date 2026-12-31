# @coveo/atomic

A web-component library for building modern UIs interfacing with the Coveo platform.

[![npm version](https://img.shields.io/npm/v/@coveo/atomic)](https://www.npmjs.com/package/@coveo/atomic)

## Install

```sh
npm install @coveo/atomic @coveo/headless
```

`@coveo/atomic` ships ES modules only and requires Node.js 24.11 or a later 24.x release. You can also load it from the Coveo CDN; see the [Atomic documentation](https://docs.coveo.com/en/atomic/latest/).

## Usage

```html
<atomic-search-interface>
  <atomic-search-box></atomic-search-box>
  <atomic-result-list></atomic-result-list>
</atomic-search-interface>
```

```ts
// Types the Atomic elements, such as the one `querySelector` returns below.
import type {} from '@coveo/atomic/components';
import {defineCustomElements} from '@coveo/atomic/loader';
import '@coveo/atomic/themes/coveo.css';
import {buildSearchEngine, getSampleSearchEngineConfiguration} from '@coveo/headless';

defineCustomElements();

const engine = buildSearchEngine({
  configuration: getSampleSearchEngineConfiguration(),
});
const searchInterface = document.querySelector('atomic-search-interface')!;
await customElements.whenDefined('atomic-search-interface');
await searchInterface.initializeWithSearchEngine(engine);
searchInterface.executeFirstSearch();
```

Atomic loads its languages and icons at runtime, so serve them from your app's public directory, keeping the `lang` and `assets` folder names:

```sh
cp -r node_modules/@coveo/atomic/dist/lang public/lang
cp -r node_modules/@coveo/atomic/dist/assets public/assets
```

## Entry points

| Entry point                           | Exports                                                                                          |
| ------------------------------------- | ------------------------------------------------------------------------------------------------ |
| `@coveo/atomic`                       | `defineCustomElements`, the version constants, types and utilities, such as `initializeBindings` |
| `@coveo/atomic/loader`                | `defineCustomElements` and the version constants                                                 |
| `@coveo/atomic/components`            | Every component class                                                                            |
| `@coveo/atomic/components/<tag-name>` | Registers one component, with the components it renders, and exports its class                   |
| `@coveo/atomic/themes/*`              | The sample Coveo themes                                                                          |
| `@coveo/atomic/assets/*`              | The SVG icons                                                                                    |
| `@coveo/atomic/lang/*`                | The localization files                                                                           |

To register only the components you use, import their entry points instead of calling `defineCustomElements`, for example `import '@coveo/atomic/components/atomic-search-box';`. Import them before you call `initialize()`: while it initializes, an interface waits for every Atomic tag inside it, so one unregistered tag leaves the page without results. When the page's HTML already holds the facets of an `atomic-facet-manager`, they show grouped by type, in the order of these imports. The components of Atomic React and Atomic Angular register the tag they wrap; register raw tags yourself. An app that uses one of those wrappers and imports these entry points needs `@coveo/atomic` at the exact version the wrapper depends on, so that only one copy is installed.

## Bundlers

Build apps that use Atomic with [Vite](https://vite.dev/) or [Rsbuild](https://rsbuild.rs/), and Atomic Angular apps with [Nx's Angular Rspack builder](https://www.npmjs.com/package/@nx/angular-rspack) (see the [Atomic Angular README](https://github.com/coveo/ui-kit/blob/main/packages/atomic-angular/projects/atomic-angular/README.md#bundlers)). We don't recommend [esbuild](https://esbuild.github.io/) or tools built on it, such as Angular CLI's default builder: `defineCustomElements` holds one dynamic `import()` per component, and esbuild keeps the file behind every `import()`, even when the code holding it never runs ([esbuild issue 3252](https://github.com/evanw/esbuild/issues/3252)). In an app built with esbuild that imports a value from `@coveo/atomic`, such as `initializeBindings`, the build then holds a file for every component. When the app also imports classes from `@coveo/atomic/components`, as Atomic Angular does, the page also loads and registers components it doesn't use: about 1.3 MB more JavaScript on a small Atomic Angular page, and 0.7 MB on one without a wrapper. Type-only imports and Atomic loaded from the CDN aren't affected.

## Documentation

- [Atomic documentation](https://docs.coveo.com/en/atomic/latest/)
- [Upgrade from v3 to v4](https://github.com/coveo/ui-kit/blob/main/packages/atomic/upgrade-from-v3-to-v4.md)
- [Samples](https://github.com/coveo/ui-kit/tree/main/samples/atomic)

## Contributing

See the [Atomic contributing guide](https://github.com/coveo/ui-kit/blob/main/packages/atomic/CONTRIBUTING.md).

## License

Apache-2.0
