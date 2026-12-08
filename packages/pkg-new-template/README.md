# @coveo/pkg-new-template

Preview app used by [pkg.pr.new](https://pkg.pr.new) to let reviewers try the Atomic and Headless builds of a pull request.

> Private package: not published to npm.

## Usage

```sh
pnpm --filter @coveo/pkg-new-template run dev
```

`dev` copies Atomic's `lang` and `assets` folders to `public/` and starts Vite. The app has a search, a commerce and an insight page (`search.html`, `commerce.html`, `insight.html`). CI runs its smoke tests with `pnpm exec turbo run '@coveo/pkg-new-template#e2e'`.

## Contributing

See the [contributing guide](../../CONTRIBUTING.md).
