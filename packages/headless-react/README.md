# @coveo/headless-react

The React utilities for server-side rendering with Headless moved to `@coveo/headless-ssr`: `@coveo/headless-react` no longer ships any code.

[![npm version](https://img.shields.io/npm/v/@coveo/headless-react)](https://www.npmjs.com/package/@coveo/headless-react)

## Install

Install [`@coveo/headless-ssr`](https://www.npmjs.com/package/@coveo/headless-ssr) instead, at the version of `@coveo/headless`:

```sh
npm install @coveo/headless-ssr
```

`@coveo/headless-ssr` ships ES modules only and requires Node.js 24.11 or a later 24.x release.

## Usage

The `@coveo/headless-react/ssr` and `@coveo/headless-react/ssr-commerce` entry points are removed. Import the React bindings from `@coveo/headless-ssr`:

| Import from                          | For                             |
| ------------------------------------ | ------------------------------- |
| `@coveo/headless-ssr/react`          | Search pages with React         |
| `@coveo/headless-ssr/react/commerce` | Commerce storefronts with React |

```ts
import {defineSearchEngine} from '@coveo/headless-ssr/react';
```

## Documentation

- [Headless documentation](https://docs.coveo.com/en/headless/latest/)
- [Upgrade from v3 to v4](https://github.com/coveo/ui-kit/blob/main/packages/headless-react/source_docs/upgrade-from-v3-to-v4.md)
- [Samples](https://github.com/coveo/ui-kit/tree/main/samples/headless-ssr)

## Contributing

See the [contributing guide](https://github.com/coveo/ui-kit/blob/main/CONTRIBUTING.md).

## License

Apache-2.0
