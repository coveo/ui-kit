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

| Entry point              | Exports                                           |
| ------------------------ | ------------------------------------------------- |
| `@coveo/atomic`          | Types and utilities, such as `initializeBindings` |
| `@coveo/atomic/loader`   | `defineCustomElements` and the version constants  |
| `@coveo/atomic/themes/*` | The sample Coveo themes                           |
| `@coveo/atomic/assets/*` | The SVG icons                                     |
| `@coveo/atomic/lang/*`   | The localization files                            |

## Bundlers

Build apps that use Atomic with [Vite](https://vite.dev/) or [Rsbuild](https://rsbuild.rs/), and Atomic Angular apps with [Nx's Angular Rspack builder](https://www.npmjs.com/package/@nx/angular-rspack) (see the [Atomic Angular README](https://github.com/coveo/ui-kit/blob/main/packages/atomic-angular/projects/atomic-angular/README.md#bundlers)). We don't recommend [esbuild](https://esbuild.github.io/) or tools built on it, such as Angular CLI's default builder: `@coveo/atomic` exports `defineCustomElements`, which holds one dynamic `import()` per component, and esbuild keeps the file behind every `import()`, even when the code holding it never runs ([esbuild issue 3252](https://github.com/evanw/esbuild/issues/3252)). In an app built with esbuild that imports a value from `@coveo/atomic`, such as `initializeBindings`, the build then holds a file for every component. With Atomic React or Atomic Angular, which import those same files, the page also loads and registers components it doesn't use: about 0.7 MB more JavaScript on a small page. Type-only imports and Atomic loaded from the CDN aren't affected.

## Documentation

- [Atomic documentation](https://docs.coveo.com/en/atomic/latest/)
- [Upgrade from v3 to v4](https://github.com/coveo/ui-kit/blob/main/packages/atomic/upgrade-from-v3-to-v4.md)
- [Samples](https://github.com/coveo/ui-kit/tree/main/samples/atomic)

## Contributing

See the [Atomic contributing guide](https://github.com/coveo/ui-kit/blob/main/packages/atomic/CONTRIBUTING.md).

## License

Apache-2.0
