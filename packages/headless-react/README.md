# @coveo/headless-react

React utilities for building server-side rendered (SSR) search and commerce interfaces with [Coveo Headless](https://docs.coveo.com/en/headless/latest/).

[![npm version](https://img.shields.io/npm/v/@coveo/headless-react)](https://www.npmjs.com/package/@coveo/headless-react)

## Install

```sh
npm install @coveo/headless-react react react-dom
```

`@coveo/headless-react` ships ES modules only, requires Node.js 24.11 or a later 24.x release and React 19.

## Usage

Define the engine and its controllers once, in a file shared by the server and the client:

```ts
import {
  defineSearchBox,
  defineSearchEngine,
  getSampleSearchEngineConfiguration,
} from '@coveo/headless-react/ssr';

export const engineDefinition = defineSearchEngine({
  configuration: getSampleSearchEngineConfiguration(),
  controllers: {searchBox: defineSearchBox()},
});

export const {useSearchBox} = engineDefinition.controllers;
```

Fetch the static state on the server, then hydrate it in the browser; the [getting started guide](https://github.com/coveo/ui-kit/blob/main/packages/headless-react/source_docs/getting-started-with-search-ssr.md) walks through both.

## Entry points

| Entry point                          | For                  |
| ------------------------------------ | -------------------- |
| `@coveo/headless-react/ssr`          | Search pages         |
| `@coveo/headless-react/ssr-commerce` | Commerce storefronts |

## Documentation

- [Headless documentation](https://docs.coveo.com/en/headless/latest/)
- [Headless commerce with server-side rendering](https://docs.coveo.com/en/obif0156)
- [Upgrade from v3 to v4](https://github.com/coveo/ui-kit/blob/main/packages/headless-react/source_docs/upgrade-from-v3-to-v4.md)
- [Samples](https://github.com/coveo/ui-kit/tree/main/samples/headless-ssr)

## Contributing

See the [Headless React contributing guide](https://github.com/coveo/ui-kit/blob/main/packages/headless-react/CONTRIBUTING.md).

## License

Apache-2.0
