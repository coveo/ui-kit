# @coveo/atomic-theming-e2e

End-to-end tests that check Atomic theme customization and shadow DOM style encapsulation.

> Private package: not published to npm.

## Usage

From the monorepo root:

```sh
pnpm turbo run e2e --filter=@coveo/atomic-theming-e2e
```

Run `pnpm --filter @coveo/atomic-theming-e2e run e2e:watch` to open the Playwright UI. The tests are in `tests/`, and the pages they load in `fixtures/`.

## Contributing

See the [contributing guide](../../CONTRIBUTING.md).
