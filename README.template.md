<!--
README template for published packages (what npm and GitHub show).
Copy this file to packages/<package>/README.md, replace every <placeholder> and delete this comment.

Rules:
- Keep the sections below, in this order, with these exact headings. Add optional sections only between Usage and Documentation.
- Aim for 80 lines or fewer. Reference docs, guides and API tables belong on docs.coveo.com, not here.
- Describe the current major only. Don't document older majors or migration steps: link the upgrade guide instead.
- No front matter, no build, test or release instructions: those go in the package's CONTRIBUTING.md.
- Use absolute https:// links: npm doesn't resolve relative links.
-->

# <package name>

<One sentence: what the package is. Reuse the package.json description.>

[![npm version](https://img.shields.io/npm/v/<package name>)](https://www.npmjs.com/package/<package name>)

## Install

```sh
npm install <package name>
```

<package name> ships ES modules only and requires Node.js 24.11 or a later 24.x release (match the `engines.node` range in its package.json).

## Usage

<!-- One minimal, working example (about 20 lines of code at most). -->

```ts
import {<api>} from '<package name>';
```

<!--
Optional sections go here, for example:
## Entry points
A short table of the package's entry points.
-->

## Documentation

- [<Product> documentation](https://docs.coveo.com/en/<product>/latest/)
- [Upgrade from v3 to v4](<the package's upgrade guide, or https://github.com/coveo/ui-kit/blob/main/docs/upgrade-from-v3-to-v4.md for packages without one>)
- [Samples](https://github.com/coveo/ui-kit/tree/main/samples)

## Contributing

See the [contributing guide](https://github.com/coveo/ui-kit/blob/main/CONTRIBUTING.md).

## License

<License from package.json, for example Apache-2.0.>
