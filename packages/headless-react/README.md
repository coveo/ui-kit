# @coveo/headless-react

React utilities for server-side rendering with [Coveo Headless](https://docs.coveo.com/en/headless/latest/). In v4, they move to `@coveo/headless-ssr`.

[![npm version](https://img.shields.io/npm/v/@coveo/headless-react)](https://www.npmjs.com/package/@coveo/headless-react)

> [!IMPORTANT]
> The React bindings of server-side rendering moved to [`@coveo/headless-ssr`](https://www.npmjs.com/package/@coveo/headless-ssr): import them from `@coveo/headless-ssr/react` for search and `@coveo/headless-ssr/react/commerce` for commerce. `@coveo/headless-react/ssr` and `@coveo/headless-react/ssr-commerce` only ship the v3 API, and are removed before v4's general availability.

## Install

For a new app, install `@coveo/headless-ssr` instead of this package:

```sh
npm install @coveo/headless-ssr @coveo/headless react react-dom
```

`@coveo/headless-ssr` ships ES modules only, requires Node.js 24.11 or a later 24.x release and React 19.

## Usage

```ts
import {
  defineSearchBox,
  defineSearchEngine,
  getSampleSearchEngineConfiguration,
} from '@coveo/headless-ssr/react';

export const {
  searchEngineDefinition,
  controllers: {useSearchBox},
} = defineSearchEngine({
  configuration: getSampleSearchEngineConfiguration(),
  controllers: {searchBox: defineSearchBox()},
});
```

To move an app from `@coveo/headless-react`, follow the [upgrade guide](https://github.com/coveo/ui-kit/blob/main/packages/headless-react/source_docs/upgrade-from-v3-to-v4.md).

## Documentation

- [`@coveo/headless-ssr` README](https://github.com/coveo/ui-kit/blob/main/packages/headless-ssr/README.md)
- [Headless documentation](https://docs.coveo.com/en/headless/latest/)
- [Upgrade from v3 to v4](https://github.com/coveo/ui-kit/blob/main/packages/headless-react/source_docs/upgrade-from-v3-to-v4.md)
- [Samples](https://github.com/coveo/ui-kit/tree/main/samples/headless-ssr): the `-v4` samples

## Contributing

See the [Headless React contributing guide](https://github.com/coveo/ui-kit/blob/main/packages/headless-react/CONTRIBUTING.md).

## License

Apache-2.0
