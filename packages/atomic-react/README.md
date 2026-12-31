# @coveo/atomic-react

React components that wrap the [Atomic](https://docs.coveo.com/en/atomic/latest/) web components, for building modern UIs interfacing with the Coveo platform.

[![npm version](https://img.shields.io/npm/v/@coveo/atomic-react)](https://www.npmjs.com/package/@coveo/atomic-react)

## Install

```sh
npm install @coveo/atomic-react @coveo/atomic @coveo/headless
```

`@coveo/atomic-react` ships ES modules only and requires Node.js 24.11 or a later 24.x release. React and React DOM are peer dependencies. Install `@coveo/atomic` and `@coveo/headless` at the versions `@coveo/atomic-react` depends on: you import the theme from Atomic and the engine from Headless.

## Usage

```tsx
import {
  AtomicResultLink,
  AtomicResultList,
  AtomicSearchBox,
  AtomicSearchInterface,
} from '@coveo/atomic-react';
import '@coveo/atomic/themes/coveo.css';
import {buildSearchEngine, getSampleSearchEngineConfiguration} from '@coveo/headless';

const engine = buildSearchEngine({
  configuration: getSampleSearchEngineConfiguration(),
});

export const App = () => (
  <AtomicSearchInterface engine={engine}>
    <AtomicSearchBox />
    <AtomicResultList template={() => <AtomicResultLink />} />
  </AtomicSearchInterface>
);
```

Atomic React loads its languages and icons at runtime, so serve them from your app's public directory, keeping the `assets` and `lang` folder names:

```sh
cp -r node_modules/@coveo/atomic-react/dist/assets public/assets
cp -r node_modules/@coveo/atomic-react/dist/lang public/lang
```

## Entry points

| Entry point                          | For                       |
| ------------------------------------ | ------------------------- |
| `@coveo/atomic-react`                | Search interfaces         |
| `@coveo/atomic-react/recommendation` | Recommendation interfaces |
| `@coveo/atomic-react/commerce`       | Commerce interfaces       |

## Bundlers

Build Atomic React apps with [Vite](https://vite.dev/) or [Rsbuild](https://rsbuild.rs/). We don't recommend [esbuild](https://esbuild.github.io/) or tools built on it: when your app imports a value from `@coveo/atomic`, such as `initializeBindings`, a small page loads about 0.1 MB more JavaScript, split into many more files.

## Documentation

- [Atomic documentation](https://docs.coveo.com/en/atomic/latest/)
- [Atomic React usage notes](https://github.com/coveo/ui-kit/blob/main/packages/atomic-react/docs/usage.md): result templates, styling, Atomic tags written as HTML and localization
- [Upgrade from v3 to v4](https://github.com/coveo/ui-kit/blob/main/packages/atomic/upgrade-from-v3-to-v4.md)
- [Samples](https://github.com/coveo/ui-kit/tree/main/samples/atomic)

## Contributing

See the [contributing guide](https://github.com/coveo/ui-kit/blob/main/CONTRIBUTING.md).

## License

Apache-2.0
