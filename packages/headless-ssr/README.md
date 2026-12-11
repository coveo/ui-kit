# @coveo/headless-ssr

Server-side rendering (SSR) for [Coveo Headless](https://docs.coveo.com/en/headless/latest/): fetch the state of a page on the server, then hydrate it in the browser.

[![npm version](https://img.shields.io/npm/v/@coveo/headless-ssr)](https://www.npmjs.com/package/@coveo/headless-ssr)

## Install

```sh
npm install @coveo/headless-ssr @coveo/headless
```

`@coveo/headless-ssr` ships ES modules only and requires Node.js 24.11 or a later 24.x release. It depends on the exact version of `@coveo/headless` it's released with: if your app also imports `@coveo/headless`, install the same version of both packages.

## Usage

```ts
import {
  buildNavigatorContext,
  defineSearchBox,
  defineSearchEngine,
  getSampleSearchEngineConfiguration,
  type InferStaticState,
} from '@coveo/headless-ssr';

export const {searchEngineDefinition} = defineSearchEngine({
  configuration: getSampleSearchEngineConfiguration(),
  controllers: {searchBox: defineSearchBox()},
});

// On the server, once per request. `request` is the incoming request (a WHATWG `Request` here).
export async function fetchSearchPageState(request: Request) {
  return searchEngineDefinition.fetchStaticState({
    navigatorContext: buildNavigatorContext({
      headers: request.headers,
      location: request.url,
    }),
    searchParams: {q: 'running shoes'},
  });
}

// In the browser, from the static state the server serialized into the page
export async function hydrateSearchPage(
  staticState: InferStaticState<typeof searchEngineDefinition>
) {
  return searchEngineDefinition.hydrateStaticState(staticState);
}
```

Pass the visitor's client ID (the `coveo_visitorId` cookie) to `buildNavigatorContext` as `clientId` to send analytics; without one, the request and the hydrated page send none.

## Entry points

| Entry point                          | For                             |
| ------------------------------------ | ------------------------------- |
| `@coveo/headless-ssr`                | Search pages                    |
| `@coveo/headless-ssr/commerce`       | Commerce storefronts            |
| `@coveo/headless-ssr/react`          | Search pages with React         |
| `@coveo/headless-ssr/react/commerce` | Commerce storefronts with React |

## Documentation

- [Headless documentation](https://docs.coveo.com/en/headless/latest/)
- [Samples](https://github.com/coveo/ui-kit/tree/main/samples/headless-ssr): the `-v4` samples cover search with Next.js and commerce with Express, Next.js and React Router

## Contributing

See the [contributing guide](https://github.com/coveo/ui-kit/blob/main/CONTRIBUTING.md).

## License

Apache-2.0
