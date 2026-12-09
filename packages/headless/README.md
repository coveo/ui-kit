# @coveo/headless

A headless library for building search experiences on the Coveo platform.

[![npm version](https://img.shields.io/npm/v/@coveo/headless)](https://www.npmjs.com/package/@coveo/headless)

## Install

```sh
npm install @coveo/headless
```

`@coveo/headless` ships ES modules only and requires Node.js 24.11 or a later 24.x release.

## Usage

```ts
import {
  buildSearchBox,
  buildSearchEngine,
  getSampleSearchEngineConfiguration,
} from '@coveo/headless';

const engine = buildSearchEngine({
  configuration: getSampleSearchEngineConfiguration(),
});

const searchBox = buildSearchBox(engine);
searchBox.subscribe(() => console.log(searchBox.state.value));
searchBox.updateText('coveo');
searchBox.submit();
```

## Entry points

Import from the entry point that matches your engine:

| Engine                          | Entry point                      |
| ------------------------------- | -------------------------------- |
| Search                          | `@coveo/headless`                |
| Search, server-side rendering   | `@coveo/headless/ssr`            |
| Commerce                        | `@coveo/headless/commerce`       |
| Commerce, server-side rendering | `@coveo/headless/ssr-commerce`   |
| Case Assist                     | `@coveo/headless/case-assist`    |
| Insight                         | `@coveo/headless/insight`        |
| Recommendation                  | `@coveo/headless/recommendation` |

## Documentation

- [Headless documentation](https://docs.coveo.com/en/headless/latest/)
- [Upgrade from v3 to v4](https://github.com/coveo/ui-kit/blob/main/packages/headless/source_docs/upgrade-from-v3-to-v4.md)
- [Samples](https://github.com/coveo/ui-kit/tree/main/samples/headless)

## Contributing

See the [Headless contributing guide](https://github.com/coveo/ui-kit/blob/main/packages/headless/CONTRIBUTING.md).

## License

Apache-2.0
