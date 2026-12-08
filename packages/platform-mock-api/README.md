# @coveo/platform-mock-api

A mock of the Coveo Platform APIs (search, commerce, insight, recommendations and more), built on [MSW](https://mswjs.io/), for tests and Storybook.

> Private package: not published to npm.

## Usage

```ts
import {MockSearchApi} from '@coveo/platform-mock-api/search';

const searchApi = new MockSearchApi();

// Give the MSW handlers to Storybook, Playwright or a mock server.
const handlers = [...searchApi.handlers];
```

Each entry point (`search`, `commerce`, `insight`, `recommendation`, `caseassist`, `answer`, `agent`, `converse`, `hostedpage`, `machinelearning`) exports the mock of one API, and the root entry point exports them all. Build the package with `pnpm --filter @coveo/platform-mock-api run build`.

## Contributing

See the [contributing guide](../../CONTRIBUTING.md).
