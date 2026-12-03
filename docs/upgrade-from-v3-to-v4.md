# Upgrade from v3 to v4: other packages

These are the v4 breaking changes of the UI-Kit packages that have no upgrade guide of their own: `@coveo/atomic-hosted-page`, `@coveo/atomic-legacy`, `@coveo/auth`, `@coveo/bueno`, `coveo.analytics`, `@coveo/create-atomic`, `@coveo/create-atomic-component`, `@coveo/create-atomic-component-project`, `@coveo/create-atomic-result-component`, `@coveo/create-atomic-rollup-plugin`, `@coveo/create-ui`, `@coveo/quantic`, `@coveo/relay` and `@coveo/shopify`.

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

- `coveo.analytics` and `@coveo/atomic-legacy`: Node.js 22 (22.11.0 or later) or 24 (24.11.0 or later).
- `@coveo/create-ui`: Node.js 22 (22.12.0 or later) or 24 (24.11.0 or later).

**Version released with UI-Kit 4**

Node.js 24 (24.11.0 or later).

Run the build, the tests and any server-side code that uses these packages on Node.js 24.11.0 or later.

## Modified behaviors

None yet.

## Removals

### Quantic generated answer <!-- SFINT-5538 -->

| Removed                                                                                                                                          | Replacement                                                                                                                                                                                                                                                                                                         |
| ------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `with-toggle` on `c-quantic-generated-answer`                                                                                                    | None. The answer is always shown. To save space, set `collapsible`, which has no effect when the component has an `agent-id` and follow-up questions are enabled.                                                                                                                                                   |
| The `quantic_ShowGeneratedAnswer`, `quantic_GeneratedAnswerIsHidden`, `quantic_GeneratedAnswerOn` and `quantic_GeneratedAnswerOff` custom labels | None. Delete any override or translation of them in your org.                                                                                                                                                                                                                                                       |
| The internal `quanticGeneratedAnswerToggle` bundle                                                                                               | None. If you install Quantic with npm, delete the `quantic/lwc/quanticGeneratedAnswerToggle` folder from your project's package directory before you deploy. The installer adds and replaces files but doesn't delete removed bundles, and the leftover bundle imports the removed labels, so the deployment fails. |
