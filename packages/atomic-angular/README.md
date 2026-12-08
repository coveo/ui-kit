# @coveo/atomic-angular-builder

Angular workspace used to build and publish the [`@coveo/atomic-angular`](./projects/atomic-angular/README.md) package.

> Private package: not published to npm.

## Usage

Build the library from the monorepo root:

```sh
pnpm turbo run build --filter=@coveo/atomic-angular-builder
```

The build generates the Angular wrappers from the Atomic components (`gen:lit`), runs `ng build`, and copies Atomic's `assets` and `lang` folders into `projects/atomic-angular/dist`, which is the folder that gets published.

## Package layout

- `projects/atomic-angular/`: the published library. Its `README.md` is the one npm shows.
- `scripts/build-lit.mjs`: generates the wrapper components.
- `docs/adr/`: architecture decision records.

## Contributing

See the [contributing guide](../../CONTRIBUTING.md).
