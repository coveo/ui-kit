# Upgrade from v3 to v4: other packages

These are the v4 breaking changes of the UI-Kit packages that have no upgrade guide of their own: `@coveo/atomic-hosted-page`, `@coveo/auth`, `@coveo/bueno`, `coveo.analytics`, `@coveo/create-atomic`, `@coveo/create-atomic-component`, `@coveo/create-atomic-component-project`, `@coveo/create-atomic-result-component`, `@coveo/create-atomic-rollup-plugin`, `@coveo/create-ui`, `@coveo/quantic`, `@coveo/relay` and `@coveo/shopify`. This page also covers `@coveo/atomic-legacy`, which has no v4 version.

Headless, Headless React and Atomic (with Atomic React and Atomic Angular) have their own guides:

- [Headless](../packages/headless/source_docs/upgrade-from-v3-to-v4.md)
- [Headless React](../packages/headless-react/source_docs/upgrade-from-v3-to-v4.md)
- [Atomic](../packages/atomic/upgrade-from-v3-to-v4.md)

> [!IMPORTANT]
>
> The following are breaking changes from the versions released with UI-Kit v3 to the versions released with UI-Kit v4.

## Requirements

### Node.js 24 <!-- KIT-6387 -->

The packages above require Node.js 24 and no longer support earlier Node.js versions. Node.js 20 reached its end of life in April 2026, and Node.js 22 reaches it in April 2027, shortly after v4 ships.

**Version released with UI-Kit 3**

Node.js 20 (20.9.0 or later), 22 (22.11.0 or later) or 24 (24.11.0 or later), except:

- `coveo.analytics`: Node.js 22 (22.11.0 or later) or 24 (24.11.0 or later).
- `@coveo/create-ui`: Node.js 22 (22.12.0 or later) or 24 (24.11.0 or later).

**Version released with UI-Kit 4**

Node.js 24 (24.11.0 or later).

Run the build, the tests and any server-side code that uses these packages on Node.js 24.11.0 or later.

## Modified behaviors

None yet.

## Removals

### `@coveo/bueno`

#### CommonJS builds of `@coveo/bueno` <!-- KIT-3980 -->

`@coveo/bueno` ships only ES modules.

| Removed                                                                       | Replacement                                                                                                   |
| ----------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| The `require` export of `@coveo/bueno` and its CommonJS build                 | `import {Schema} from '@coveo/bueno'`, or `require('@coveo/bueno')` on Node.js 24, which loads the ES module  |
| The CommonJS and AMD branches of the CDN's `bueno.js`, which was a UMD bundle | The same file as a plain `<script>` that sets the `Bueno` global, or the CDN's `bueno.esm.js` as an ES module |

When your code imports `@coveo/bueno` itself, a test runner that cannot load ES modules through `require`, such as Jest without its ESM support, must transform it or map it to a mock. The CommonJS build of `@coveo/headless` bundles Bueno, so Headless users who do not import Bueno need no change for it.

### `@coveo/quantic`

#### Quantic property renames <!-- SFINT-7078 -->

| Removed                                                                                    | Replacement                                   |
| ------------------------------------------------------------------------------------------ | --------------------------------------------- |
| `displayed-field` (`displayedField`) on `c-quantic-result-link`                            | `field`                                       |
| `title` on `c-quantic-refine-toggle`                                                       | `tooltip`                                     |
| `maximum-snippet-height` (`maximumSnippetHeight`) on `c-quantic-smart-snippet`             | `max-collapsed-height` (`maxCollapsedHeight`) |
| The `c/searchBoxStyle` CSS module                                                          | `c/quanticSearchBoxStyles`                    |
| The `quantic__citationhover` event fired by the internal `c-quantic-generated-answer-body` | `quantic__generatedanswercitationhover`       |

A `title` left on `c-quantic-refine-toggle` doesn't raise an error. It becomes the host element's global HTML `title` attribute, so the browser shows it as a tooltip over the whole component, filter modal included, while the toggle button falls back to the default "Sort & Filters" tooltip. Remove it, or rename it to `tooltip`.

### `@coveo/atomic-legacy`

| Removed                                              | Replacement                                                                                                                                                                                                                             |
| ---------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| The `@coveo/atomic-legacy` package <!-- KIT-4468 --> | None: it served only `@coveo/atomic`, which no longer depends on it. Instead of `resultContext` and `productContext` from its `item-decorators` entry point, import `fetchResultContext` and `fetchProductContext` from `@coveo/atomic` |

### `@coveo/auth`

#### CommonJS build of `@coveo/auth` <!-- KIT-6876 -->

`@coveo/auth` ships only ES modules, and its `exports` field now lists the only path you can import: `@coveo/auth`.

| Removed                                                                                                       | Replacement                                                                                                         |
| ------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| The CommonJS build, which was the `main` entry                                                                | `import {buildSamlClient} from '@coveo/auth'`, or `require('@coveo/auth')` on Node.js 24, which loads the ES module |
| Deep imports such as `@coveo/auth/dist/auth.js`, `@coveo/auth/dist/auth.esm.js` or `@coveo/auth/package.json` | `import {buildSamlClient} from '@coveo/auth'`                                                                       |
| The `module` and `browser` fields of its `package.json`                                                       | None: bundlers read the `exports` field                                                                             |

A test runner that cannot load ES modules through `require`, such as Jest without its ESM support, must transform `@coveo/auth` or map it to a mock. With `"module": "node16"` or `"node18"`, or `"nodenext"` before TypeScript 5.8, a static import of `@coveo/auth` in a CommonJS file fails type-checking with TS1479: use `"nodenext"` (TypeScript 5.8 or later), `"node20"` (TypeScript 5.9 or later) or a dynamic `import()`. `"module": "commonjs"` needs no change.
