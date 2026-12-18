# Converse SDK Package AGENTS.md

`@coveo/converse` is in public beta and published as `0.x`. Every repository-wide instruction applies here, including asking before a potentially breaking change and following Conventional Commits.

[`contributors/architecture.md`](contributors/architecture.md) describes how the package works, and [`contributors/public-api-governance.md`](contributors/public-api-governance.md) how its public surface is guarded.

## Commands

Run from `packages/converse`:

- `pnpm run test`: Vitest unit and property tests, the `*.test-d.ts` typechecks, then the TypeDoc checks of both entry points (`check:typedoc` and `check:typedoc:private`)
- `pnpm run build && pnpm run update:api`: builds `dist/`, then validates the `.d.ts` of both entry points with api-extractor and updates their reports in `api-report/`
- `pnpm run build:typedoc`: writes the API reference to `docs/`
- `pnpm run build && pnpm run size`: builds `dist/`, then checks `dist/index.js` and `dist/private.js` against the limits in `.size-limit.json`

## Boundaries

**Always**:

- Open PRs against `main`: Converse is outside v4, and the `working-on-ui-kit-v4` skill doesn't apply (see [Where does my PR go?](../../CONTRIBUTING.md#where-does-my-pr-go)).
- Add a changeset when modifying source code. While the package is `0.x`, a breaking change ships as a `minor` bump, never `major`.
- Ensure that any architectural change you suggest or make satisfies the charter, [ADR-009](contributors/adr/0009-architecture-decision-charter-v2.md).
- Put a new Converse ADR in `contributors/adr/`, never in `docs/adr/` (ADR 0002's rule for a package whose `docs/` is generated): `docs/` holds the TypeDoc output, and every `build:typedoc` empties it (restore the tracked template with `git checkout -- docs/adr`).
- Document with TSDoc every symbol exported from `src/index.ts` or `src/private.ts`, including those declared under `src/internal/` (such as `NavigatorContext` and `CommerceContext`), and their members. `pnpm run test` fails on an undocumented one.
- Give each export of `src/index.ts` a `@group` tag naming one of the groups in `typedoc.json`; `src/public-groups.test.ts` checks it.
- Copy each ` ```ts ` block of a public `@example` tag verbatim into `src/tsdoc-examples.test-d.ts`; `src/tsdoc-examples.test.ts` fails when they differ.
- Commit the updated `api-report/*.api.md` with any change to the public surface; CI's `check:api` fails on a stale report.
- Treat the `.size-limit.json` limits as a guardrail, not a ceiling. Keep the package as small as the change allows, but never at the expense of developer experience. When a change that improves it goes over, raise the limit in that PR, only by what the change needs, and say why in the PR description.

**Never**:

- Export `createPrivateSession` or another internal-only API from `src/index.ts`: it belongs to `@coveo/converse/private` (`src/private.ts`), and `src/index.test-d.ts` fails if it reaches the root entry.
