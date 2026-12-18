# @coveo/create-ui

Scaffold a Coveo UI project (Atomic or Headless) from the official [ui-kit samples](https://github.com/coveo/ui-kit/tree/main/samples). Every template runs with no configuration against a sample organization: no credentials, API keys or search tokens needed.

[![npm version](https://img.shields.io/npm/v/@coveo/create-ui)](https://www.npmjs.com/package/@coveo/create-ui)

## Install

There's nothing to install: run it with `npm create`, `pnpm create` or `npx`. It requires Node.js 24.11 or a later 24.x release.

## Usage

```sh
npm create @coveo/ui@latest my-app -- --template headless-search-react
```

With npm, put `--` before the options so that npm passes them to the CLI; `pnpm create` doesn't need it. Run it without arguments for an interactive prompt, and with `--help` for the list of templates. Template names give the library, use case and framework, for example `headless-search-react`.

| Option                         | Description                                                                     |
| ------------------------------ | ------------------------------------------------------------------------------- |
| `<project-name>`               | Directory to create the project in.                                             |
| `--template <id>`              | Template to scaffold (skips the interactive prompt).                            |
| `--template-version <version>` | Headless or Atomic version (or npm dist-tag) to scaffold. Defaults to `latest`. |
| `-h`, `--help`                 | Show usage and the list of available templates.                                 |

Samples are versioned in lockstep with the library they build on, so `--template-version 4.1.0` scaffolds the sample built against that Headless or Atomic version. Atomic React and Atomic Angular samples follow their wrapper package instead, so pass the `@coveo/atomic-react` or `@coveo/atomic-angular` version for those templates.

## Project metadata

The CLI writes a `.coveo/create-ui.json` file in the new project. It records the template and its version, the `create-ui` and Node.js versions, the package manager, the `@coveo/*` dependency versions and the creation date. It records no file paths, credentials or project contents.

## Documentation

- [Samples](https://github.com/coveo/ui-kit/tree/main/samples)
- [Headless documentation](https://docs.coveo.com/en/headless/latest/)
- [Atomic documentation](https://docs.coveo.com/en/atomic/latest/)
- [Upgrade from v3 to v4](https://github.com/coveo/ui-kit/blob/main/docs/upgrade-from-v3-to-v4.md)

## Contributing

See the [contributing guide](https://github.com/coveo/ui-kit/blob/main/CONTRIBUTING.md).

## License

Apache-2.0
