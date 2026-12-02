[![npm version](https://badge.fury.io/js/@coveo%2Fatomic.svg)](https://badge.fury.io/js/@coveo%2Fatomic)

# Atomic

A web-component library for building modern UIs interfacing with the Coveo platform. Atomic web-components are built with [Lit](https://lit.dev/). They are self-encapsulated, composable, and light-weight.

Using the library: [Coveo Atomic Library Official Documentation](https://docs.coveo.com/en/atomic/latest/).

**Contributing**: See [CONTRIBUTING.md](CONTRIBUTING.md) for guidelines on developing Atomic components, running tests, and using development tools.

## Entry points

The `@coveo/atomic` package exposes the following entry points:

- `@coveo/atomic`: exports the `defineCustomElements` loader, as well as various types and utilities used by Coveo Atomic.
- `@coveo/atomic/loader`: exports the `defineCustomElements` loader, which `@coveo/atomic` also exports.
- `@coveo/atomic/themes`: exports the sample Coveo Atomic themes.
- `@coveo/atomic/assets`: exports the SVG icons used by Coveo Atomic.
- `@coveo/atomic/lang`: exports the localization files used by Coveo Atomic.
- `@coveo/atomic/components`: exports every Coveo Atomic component class.
- `@coveo/atomic/components/<tag-name>`: registers a single Coveo Atomic component and exports its class (e.g., `@coveo/atomic/components/atomic-facet`).

### Per-component entry points

Import `@coveo/atomic/components/<tag-name>` to register one component, along with the components it renders internally:

```ts
import '@coveo/atomic/components/atomic-facet';
import '@coveo/atomic/components/atomic-search-box';
```

The components of `@coveo/atomic-react` and `@coveo/atomic-angular` register the tag they wrap. Register every other tag this way: raw tags in JSX, in an Angular template or in HTML (set through `innerHTML`, or made with `document.createElement`), and tags inside a `<template>`, such as the content of a result template. The search, commerce, insight and recommendation interfaces wait for every Atomic tag inside them to be defined before `initialize()` resolves, so an unregistered tag stops the first search. That wait skips the content of `<template>` elements: an unregistered tag there blocks nothing, but stays an inert element in each rendered result.

`@coveo/atomic-react` and `@coveo/atomic-angular` depend on an exact version of `@coveo/atomic`. To import these entry points from an app that uses one of them, add `@coveo/atomic` to the app's dependencies at that same version, so that only one copy gets installed: a second copy would define the same tags again, which throws.

Each entry point also exports its component class, for example `import {AtomicFacet} from '@coveo/atomic/components/atomic-facet';`.

If you build with esbuild, as Angular CLI's default `application` builder does, register the components you use this way rather than importing their classes from `@coveo/atomic/components`: through that barrel, esbuild also bundles components your app doesn't use, which Rollup, Rolldown (Vite), webpack and Rspack leave out. This only shrinks apps that register Atomic components themselves, since `@coveo/atomic-react` and `@coveo/atomic-angular` import every class from the barrel.

With `@coveo/atomic-react`, use its ES module build, which an `import` loads: it shares the component modules with these entry points. Its CommonJS build, which `require` loads, bundles its own copy of the components, so the same tags get defined twice, which throws.

## Bundlers

When you install Atomic from npm, your bundler decides which components end up in your app. We no longer recommend [esbuild](https://esbuild.github.io/), or tools built on it such as Angular CLI's default builder (`@angular/build:application`). With Atomic Angular or Atomic React, an app built with esbuild loads and registers Atomic components that it doesn't use: about 0.7 MB more JavaScript on a small page.

| Your app                 | Recommended bundler                                                                                                                                                                                                                |
| ------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Atomic without a wrapper | [Vite](https://vite.dev/) or [Rsbuild](https://rsbuild.rs/)                                                                                                                                                                        |
| Atomic React             | Vite or Rsbuild                                                                                                                                                                                                                    |
| Atomic Angular           | [Nx's Angular Rspack builder](https://www.npmjs.com/package/@nx/angular-rspack) (`@nx/angular-rspack`), with Angular 20 or later and Atomic 3.67.0 or later. See the [Atomic Angular README](../atomic-angular/README.md#bundlers) |

Starting with Atomic v4, `@coveo/atomic` also exports `defineCustomElements`, which holds one dynamic `import()` per component. When esbuild splits code into several files, it keeps the file behind every `import()`, even when the code holding that `import()` never runs ([esbuild issue 3252](https://github.com/evanw/esbuild/issues/3252)). In an app built with esbuild that imports a value from `@coveo/atomic`, such as `initializeBindings`, the build then holds a file for every component. With Atomic Angular or Atomic React, which import those same files, the page also loads and registers components it doesn't use. Type-only imports aren't affected, and neither is Atomic loaded from the CDN.

## Getting Started

Once you have cloned the repo, follow the instructions in the top-level [README.md](../../README.md) to install dependencies and link packages.

### Running package scripts

While there are package specific scripts for this package, its best to rely on running command with `turbo` from the root of the monorepo.

For example, to run the package in the development you would run

```sh
# ✅ Preferred method
pnpm turbo run dev --filter=@coveo/atomic
```

from the root of the monorepo, as opposed to

```sh
# ❌ Deprecated method
cd package/atomic
pnpm run dev
```

While running scripts from the package folder does work, using the `turbo` scripts is generally a smoother experience.

All the subsequent examples assume you are operating from the monorepo root.

### Available scripts

Atomic uses Storybook for component development, documentation, and testing. To start Storybook in development mode:

```sh
pnpm turbo run dev --filter=@coveo/atomic
```

Storybook will be available at `http://localhost:4400`.

> [!NOTE]
> It is important you build `@coveo/atomic` at least once before running the Storybook server.
> This ensures all components can be properly rendered by Storybook, otherwise you not see components rendered.

To build the library for production, run:

```sh
pnpm turbo run build --filter=@coveo/atomic
```

To run the unit tests for the components, run:

```sh
pnpm turbo run test --filter=@coveo/atomic
```

### Storybook MCP (Model Context Protocol)

This Storybook instance is configured with the MCP addon, which enables AI agents to programmatically interact with component stories. When Storybook is running, the MCP server is accessible at `http://localhost:4400/mcp`.

## Generate Component Command

To generate a new component, use the following command:

```sh
pnpm turbo generate-component --filter=@coveo/atomic -- --name=<component-name> --output=<path-to-output-directory>
```

The `output` argument is optional. If not provided, it will default to `src/components/commerce`.

For example, to generate a component named `atomic-ball`, run:

```sh
pnpm turbo generate-component --filter=@coveo/atomic -- --name=ball
```

This will create the necessary component files under the default path `src/components/commerce/atomic-ball`.

If you'd like to specify a different path, you can use the `--output` flag. For example, to generate the component under `src/components/search`, run:

```sh
pnpm turbo generate-component --filter=@coveo/atomic -- --name=ball --output=src/components/search
```

You can also use `--name=atomic-ball` if you'd like, but the script will automatically add the "atomic" prefix if necessary.

This will create the component in the specified directory (`src/components/search/atomic-ball` in this case), or use the default `src/components/commerce/atomic-ball` if no `output` is provided.
