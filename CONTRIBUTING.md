# Contributing to ui-kit

Thank you for contributing to coveo/ui-kit. This guide describes the conventions we use in this monorepo. The goal is a clean, consistent commit history — you're welcome to achieve that however works for you, as long as the end result meets the quality bar described below.

## Where does my PR go?

`v3` was cut from `main` on November 25, 2026. Until the v4 GA, `v3` releases every package except the Converse SDK: the 3.x versions of Headless, Atomic, Quantic and the packages built on them, and Auth, Bueno, coveo.analytics, create-ui and Relay. `main` takes the v4 breaking changes and publishes only the Converse SDK.

| Your change                                                                                     | Base branch | What happens next                                                                                                                            |
| ----------------------------------------------------------------------------------------------- | ----------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| A fix, a feature, a deprecation or a warning in a published package other than the Converse SDK | `v3`        | Ships in the next release from `v3` and reaches `main` with the next merge of `v3` into `main`.                                              |
| A fix that v3 customers need, found while working on `main`                                     | `v3`        | The same: make it on `v3`, and the next merge brings it to `main`.                                                                           |
| A breaking change: a removal, a rename, a new default, a raised Node.js or peer floor           | `main`      | Needs a `major` changeset, the upgrade guide entry and `!` in the title. Its v3 deprecation must be released from `v3` and be on `main` too. |
| Converse SDK                                                                                    | `main`      | Nothing changes.                                                                                                                             |
| The experimental SSR entry points                                                               | `main`      | Ships with v4. Their v3 version stays as released; a fix goes to `v3` only when a customer is blocked.                                       |
| Docs, tooling or CI that ships nothing                                                          | `main`      | When `v3` needs it too, open a second PR there with the same change.                                                                         |

`v3` is merged into `main` before the first v4 prerelease and again just before GA. Each merge brings the 3.x fixes, versions and changelog entries to `main`, so a change made on `v3` needs no second PR. When your `v3` fix touches code that changed on `main` since the cut, add the `forwardport` label, so whoever runs the merge knows where to look.

A removal or rename on `main` needs its v3 replacement on `main` first, or `main` holds neither name until the next merge. When that merge has not happened yet, cherry-pick the v3 commit onto a branch from `main`, delete its changeset (the merges bring the 3.x changelog), and merge that PR before the breaking one. That cherry-pick is the only source change that takes no changeset.

## PR title

We follow [Conventional Commits 1.0.0](https://www.conventionalcommits.org/en/v1.0.0/). Because we use **squash merge**, the PR title becomes the final commit message on the base branch.

Your PR title **should** follow this pattern:

```
<type>(<scope>): <short lowercase imperative summary>
```

Imperative mood, lowercase start, no trailing period. Append `!` after the scope for breaking changes.

### Scope Selection

Use the package directory name under `packages/` as the scope.
For infrastructure changes use `ci`, `deps`, `agents`, or `changesets`.
Comma-separate when multiple scopes apply.

### Examples

```
feat(atomic): add new facet breadcrumb component
fix(headless, quantic): correct subscription cleanup on unmount
chore(deps): bump vitest to v3
feat(relay)!: change event payload structure
```

## PR description

Your PR description **should** follow one of the templates in [`.github/PULL_REQUEST_TEMPLATE/`](.github/PULL_REQUEST_TEMPLATE/). Pick the one that matches your change type:

| Type                                                | Jira work item | Use when                                           |
| --------------------------------------------------- | -------------- | -------------------------------------------------- |
| [`feat`](.github/PULL_REQUEST_TEMPLATE/feature.md)  | Story / Task   | Adding new functionality or enhancements           |
| [`fix`](.github/PULL_REQUEST_TEMPLATE/bugfix.md)    | Bug            | Fixing a defect                                    |
| [`chore`](.github/PULL_REQUEST_TEMPLATE/chore.md)   | Task           | Maintenance, dependency updates, tooling, refactor |
| [`style`](.github/PULL_REQUEST_TEMPLATE/style.md)   | Task           | Formatting/whitespace with no logic change         |
| [`docs`](.github/PULL_REQUEST_TEMPLATE/docs.md)     | Task           | Documentation-only changes                         |
| [`test`](.github/PULL_REQUEST_TEMPLATE/test.md)     | Task           | Adding or updating tests only                      |
| [`revert`](.github/PULL_REQUEST_TEMPLATE/revert.md) | —              | Reverting a previous commit                        |

If a template doesn't fit your situation, feel free to structure the description differently — the point is giving reviewers enough context to understand the what, why, and how.

## Commit messages

Individual commit messages within a PR are **optional** to format — they get squashed away. That said, you **could** follow the same Conventional Commits pattern for your commits so that the PR title and description pre-fill automatically when you open the PR.

## Changeset

This repository uses [Changesets](https://changesets.dev/guide/getting-started).

Required whenever you modify source code of a public package under `packages/`.
However, do not create changesets for trivial or internal changes. See the PR templates for each corresponding change type for guidance.

If you determine that a changeset is required, run `pnpm changeset` and follow the instructions as prompted.

## Circular imports

CI fails when a pull request adds a runtime circular import to the source of a published package (except Quantic). Imports TypeScript erases don't count, such as `import type`, and neither do dynamic `import()` calls. Run the check locally with `pnpm run circular-imports:check`.

The cycles that already existed are listed in each package's `circular-imports.baseline.json`, as groups of files that import each other in a loop. Baselines only shrink:

- When you add a cycle, break it, for example by moving the code both modules need to a module of its own. Never add it to the baseline. A new import between files of the same group passes; one that pulls another file into a group fails.
- When you fix a cycle, or remove a file from a group, run `pnpm run circular-imports:prune` and commit the updated baseline. The check fails until you do.
- When you rename or move a file of a group, or revert a fix, the group no longer matches the baseline, and CI won't accept the baseline entry. Break the cycle in the same pull request.

## Package READMEs

The README of a published package is what npm shows, so it stays short: what the package is, how to install it, one usage example, and links to [docs.coveo.com](https://docs.coveo.com/), the upgrade guide and the samples. Start a new package's README from [README.template.md](./README.template.md), and keep its sections in the same order. Use absolute links, because npm doesn't resolve relative ones. Keep reference documentation on docs.coveo.com, and build, test or release notes in the package's `CONTRIBUTING.md`.

## Public API reports

Every published library (except Quantic, the Stencil `create-atomic*` scaffolders and the `@coveo/create-ui` command line) commits an API report for each of its typed entry points, in its `api-report/` folder. A report is the public type surface that [api-extractor](https://api-extractor.com/) reads from the built `.d.ts` of that entry point, so a pull request that changes the public API shows the change as a diff of the report. The entry points come from the `exports` field of the published `package.json`, so a new entry point needs no configuration, only its new report. `api-report/entry-points.json` lists every subpath of `exports`, typed or not, and the report it maps to, so renaming or removing a subpath also changes a committed file, even when two subpaths share the same types.

CI's "Validate DTS API surface" job runs `pnpm run check:api` in every affected package and fails when a report differs from the build. When you change a public API on purpose:

1. From the repository root, run `pnpm exec turbo run update:api --filter=...<package name>`, for example `--filter=...@coveo/atomic`. Turbo builds first, and the `...` prefix also updates every package that depends on yours, since a change often shows in their reports too: a new Atomic component prop changes `atomic.api.md`, `atomic-components.api.md` and Atomic Angular's report. To update one package only, build it and run `pnpm run update:api` in its folder (`packages/atomic-angular/projects/atomic-angular` for Atomic Angular).
2. Review the diff of every `api-report/` folder and commit it with your change.

The job also runs in the merge queue, against everything already merged and queued ahead. When it fails there, or on a pull request that passed before, after another pull request that changes an API merged, rebase on the base branch, rerun step 1 and commit the updated reports.

The report also flags what review should question, next to the declaration concerned:

- `(undocumented)`: an export or member with no TSDoc comment.
- `Warning: (ae-forgotten-export)`: a public signature references a type that the entry point doesn't export, such as an internal type.
- `Warning: (ae-incompatible-release-tags)`: a public signature references a type marked `@internal` or `@alpha`.

The reports cover the TypeScript surface only. For Atomic, that means the component classes and their properties (`numberOfQueries`), not the HTML attributes (`number-of-queries`), CSS parts, slots or events that the custom elements manifest describes, so review those changes by hand.

The shared script and configuration live in `scripts/ci/api-report/`.

## Contribution Workflow

1. **Create a branch** from the base branch of your change (see [Where does my PR go?](#where-does-my-pr-go)) — no naming convention enforced.
2. **Make your changes** in the relevant package(s).
3. **Add a changeset** when applicable (see [above](#changeset)).
4. **Commit** A [Husky](https://typicode.github.io/husky/) pre-commit hook runs `pnpm run pre-commit` to catch lint and formatting issues.
5. **Open a pull request** against that base branch — pick a [PR template](#pr-description) and write a title that follows [Conventional Commits](#pr-title).
6. **Address review feedback** — push additional commits; they'll be squashed on merge.

## Additional References

- [AGENTS.md](./AGENTS.md) — Instructions for AI agents.
