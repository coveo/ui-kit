# Public API Governance

This document describes how `@coveo/converse` keeps its public type surface clean — no internal seams, no transport DTOs, and no third-party library types leaking into what consumers see — documented, and versioned.

## Why it matters

Consumers see only what `src/index.ts` exports: `createSession` and types, each in a [reference group](#typedoc-reference-groups) (see [architecture.md](./architecture.md#public-surface)). Every action goes through `session.dispatchAction`; there is no controller type to vend.

If an internal seam (like the session store or the request builder) or a raw transport DTO (the AG-UI SSE event shapes, the converse request/response bodies) leaks into the public `.d.ts`, consumers become coupled to implementation details they cannot control, and a refactor of that seam becomes a breaking change. The charter ([ADR-009](adr/0009-architecture-decision-charter-v2.md)) makes public-API independence a MUST, and dropping the engine/interface/Redux layers ([ADR-010](adr/0010-unified-endpoint-session-client.md)) makes most of that independence structural — there is no state library or facade type left to leak. The checks below guard against reintroducing leakage as the package evolves.

## Versioning and changesets

`@coveo/converse` is a public beta, published from `main` as `0.x`.

- Add a changeset (`pnpm changeset`) to every PR that changes the package's source code under `src/`, as for any public package ([`CONTRIBUTING.md`](../../../CONTRIBUTING.md#changeset)). That includes a TSDoc-only change: it changes the generated reference (the `docs` PR template asks for a changeset when one does). A change outside the published code, such as this file or the ADRs, needs none.
- While the package is `0.x`, a breaking change is a `minor` bump. Its changeset summary starts with `**Breaking:**` and says what consumers do instead, and the PR title takes `!` after the scope, as in `feat(converse)!: …` ([`CONTRIBUTING.md`](../../../CONTRIBUTING.md#pr-title)).
- Ask before introducing a potentially breaking change, as anywhere in the repository (root `AGENTS.md`).
- Bump `SERIALIZED_SESSION_VERSION` in `src/session/serialize.ts` when a snapshot of the previous version would restore wrongly or not at all: a field removed, renamed, retyped, newly required, or whose meaning changes. The bump is a breaking change: a restore rejects every other version (see [Serialization and restoration](./architecture.md#serialization-and-restoration)). A new optional field keeps the version.

## DTS validation: api-extractor

[api-extractor](https://api-extractor.com/) analyzes the compiled entry points, `dist/index.d.ts` and `dist/private.d.ts`, through the repository's shared `check:api` script (see [Public API reports](../../../CONTRIBUTING.md#public-api-reports)), which every published library uses. It runs once per entry point of the `exports` field, resolves every type reachable from it and writes the result to an API report.

### API report

The reports are committed under `api-report/`: `converse.api.md` for the root entry and `converse-private.api.md` for `@coveo/converse/private`. A run compares the current surface against the committed report, so every public API change (new export, changed signature, removed type) shows up as a reviewable diff, and `check:api` fails until the regenerated report is committed.

The report is the leak check. Neither leak below fails a run on its own: each changes the report, and the reviewer rejects that change.

| Leak                                                                            | How the report shows it                                                                                                 |
| ------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| A public signature references a type the entry point doesn't export             | A `// Warning: (ae-forgotten-export) The symbol "…" needs to be exported by the entry point` comment on the declaration |
| A public signature references a third-party type, such as a `zod` or AG-UI type | An `import` line at the top of the report. Today's reports have none                                                    |

### Key configuration choices

| Setting                  | Value                                               | Reason                                                                                                                                  |
| ------------------------ | --------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| `mainEntryPointFilePath` | The `types` of each entry point in `exports`        | Validates the compiled entry point, the exact surface consumers resolve.                                                                |
| `bundledPackages`        | `[]` (empty)                                        | No third-party type is treated as the package's own: one in a public signature stays an import from its package, visible in the report. |
| `ae-forgotten-export`    | `"logLevel": "error"`, `"addToApiReportFile": true` | The message is written into the report instead of the console, so it doesn't fail the run: the report diff carries it.                  |
| `apiReport.enabled`      | `true`                                              | Commits the snapshot described above.                                                                                                   |

### Why this catches what lint cannot

There is no lint rule policing the public surface for state-library or transport imports — the collapse to the session client removed the layers that made such a rule meaningful, and non-leakage is now largely structural. What remains worth guarding is the _transitive_ case: exporting a domain type that happens to reference an internal or third-party type in its definition. A direct-import lint rule would never catch that; api-extractor does, because it walks every type reachable from the entry point rather than inspecting import statements. (The one structural import rule the package still keeps is the `zod` peer-only, type-only ban in `.oxlintrc.json`, per [ADR-014](adr/0014-consumer-supplied-endpoint-and-schema.md) — that guards the runtime dependency boundary, not the `.d.ts` surface.)

### Commands

- `pnpm run update:api` — rewrites the reports instead of failing when they differ. It reads `dist/` without building, so run `pnpm run build && pnpm run update:api`.
- `pnpm run check:api` — fails while a report differs from the committed one. CI runs it through Turbo, which builds first, when the package is affected.

## TSDoc

Every public declaration has TSDoc, since the reference on docs.coveo.com is generated from these comments. The API report marks a declaration without it as `(undocumented)`, and the public report must have none. `typedoc.json` turns on `validation.notDocumented`, which reports each undocumented member as a TypeDoc warning, and `pnpm run test` (the CI unit-test job) fails on those warnings with two TypeDoc passes that write no output: `check:typedoc` over `src/index.ts`, and `check:typedoc:private` over `src/private.ts` (`typedoc.private.json`), which holds `@coveo/converse/private` to the same rule while the published reference stays public-only. Both pass `--treatWarningsAsErrors` on the command line instead of setting it in `typedoc.json`: the docs federation builds the reference from `typedoc.json`, and a TypeDoc warning must not block a release's publish. So `pnpm run build:typedoc` only warns about an undocumented member; run `pnpm run check:typedoc` to see it fail.

TypeDoc never compiles the `ts` code blocks of `@example` tags, so `src/tsdoc-examples.test-d.ts` holds a type-checked copy of each one, and `src/tsdoc-examples.test.ts` fails when an example in the public modules no longer matches its copy. Update both together.

## Keeping internal seams out of the surface

The internal-only `createPrivateSession` factory is the one deliberate exception to the narrow surface, and it lives in its own entry point, `@coveo/converse/private`, never in `src/index.ts`. Its own api-extractor run validates that entry against its own report, and `src/private.test-d.ts` type-checks it. The root entry stays free of it because the root report (`converse.api.md`) would show any leak, and because the negative `@ts-expect-error` imports in `src/index.test-d.ts` fail `pnpm run test` if `createPrivateSession`, `PrivateSessionConfig` or `PrivateTurn` becomes reachable from the root. Vitest type-checks the `*.test-d.ts` files with `tsconfig.typecheck.json`, which turns off `noUnusedLocals`: otherwise the unused-import error alone would satisfy every `@ts-expect-error`, leak or not. The same file asserts that the retired names (`Engine`, the facades, `RemoteController` and its helpers, and the Redux store, slice, reducer, selector and thunk) stay unreachable. When adding a new public type, thread only domain-level concepts through the entry point and run `pnpm run build && pnpm run update:api` to confirm nothing internal came along for the ride: read the report diff for the two signs above.

## TypeDoc reference groups

Every public export in `src/index.ts` must belong to exactly one of the reference groups declared there: `Session`, `Turns`, `Actions`, `Surfaces`, `Requests and initialization`, `Context`, `Contracts`, or `Serialization`. Add the matching `@group` tag to each exported declaration. Keep the group descriptions in `src/index.ts` and the order in `typedoc.json` in sync. The TypeDoc conversion test in `src/public-groups.test.ts` guards against exports silently falling back into a TypeScript-kind group.
