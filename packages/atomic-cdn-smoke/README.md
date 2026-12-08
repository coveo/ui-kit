# @coveo/atomic-cdn-smoke

CDN visual smoke tests for Atomic components, using Playwright and Chromatic.

> Private package: not published to npm.

## Usage

```sh
pnpm --filter @coveo/atomic-cdn-smoke run cdn-smoke
```

The tests load Atomic from the Coveo CDN (`atomic/v3`, or the build of a commit when `COMMIT_SHA` is set) into the pages in `pages/`, answer every Coveo API request with `@coveo/platform-mock-api`, and check the search, commerce, insight and IPX interfaces. `pnpm --filter @coveo/atomic-cdn-smoke run chromatic` uploads the snapshots to Chromatic.

## Contributing

See the [contributing guide](../../CONTRIBUTING.md).
