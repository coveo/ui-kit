# @coveo/create-atomic-rollup-plugin

A Rollup plugin that resolves `@coveo/atomic` and `@coveo/headless` imports to the Coveo CDN (v3) or to npm. Projects made with `@coveo/create-atomic-component-project` use it in their Stencil configuration.

[![npm version](https://img.shields.io/npm/v/@coveo/create-atomic-rollup-plugin)](https://www.npmjs.com/package/@coveo/create-atomic-rollup-plugin)

> [!IMPORTANT]
> This package builds on Atomic v3 and Stencil, and stays on Atomic v3. For new projects, use [`@coveo/create-ui`](https://www.npmjs.com/package/@coveo/create-ui), which scaffolds Atomic v4 and Headless v4 projects from the official samples.

## Install

```sh
npm install --save-dev @coveo/create-atomic-rollup-plugin
```

`@coveo/create-atomic-rollup-plugin` ships ES modules only and requires Node.js 24.11 or a later 24.x release.

## Usage

```ts
import {coveoCdnResolve} from '@coveo/create-atomic-rollup-plugin';

export const config = {
  rollupPlugins: {before: [coveoCdnResolve()]},
};
```

Use `coveoNpmResolve()` instead to resolve the packages from `node_modules`.

## Documentation

- [Atomic documentation](https://docs.coveo.com/en/atomic/latest/)
- [Upgrade from v3 to v4](https://github.com/coveo/ui-kit/blob/main/docs/upgrade-from-v3-to-v4.md)

## Contributing

See the [contributing guide](https://github.com/coveo/ui-kit/blob/main/CONTRIBUTING.md).

## License

Apache-2.0
