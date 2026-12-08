# Updating openacr.yaml

The file `reports/openacr.yaml` is committed to the repo and represents the current WCAG conformance baseline. A CI check compares the committed version against what the latest test results would produce. If they differ, the CI fails.

**Why?** This ensures conformance changes are explicit and reviewed. If a PR introduces a new axe-core violation or fixes one, the openacr will drift and the check catches it.

**How to fix a failing check:**

You have two options:

## Option 1: Download from CI (recommended)

This avoids running the full Storybook test suite locally. The CI already ran the tests and produced the report — you just download it:

```bash
pnpm exec turbo run a11y:update-openacr --filter=@coveo/atomic-a11y -- --run-id=<RUN_ID>
```

Replace `<RUN_ID>` with the GitHub Actions run ID from the failing check (shown in the error message). The run must be for the current `@coveo/atomic` version: the script refuses a report generated for another version, so an older run cannot revert `product.version`. CI tests your branch merged with its target branch, so if your branch is behind (for example after a release), merge the target branch into it before running the command. This uses the `gh` CLI to download the `a11y-report.json` artifact and regenerates `openacr.yaml`.

> Requires the [GitHub CLI](https://cli.github.com/) (`gh`) to be installed and authenticated.

## Option 2: Run tests locally

If you prefer to regenerate from scratch:

```bash
cd packages/atomic
pnpm test:storybook          # generates a11y-report.json in packages/atomic/reports/
cd ../..
pnpm exec turbo run a11y:vpat --filter=@coveo/atomic-a11y   # regenerates openacr.yaml from the report
```

---

After either option, review the changes to `reports/openacr.yaml` and commit the updated file. The diff shows which WCAG criteria changed conformance level — make sure the changes are intentional.

## Atomic version and dates

`product.version` is the `@coveo/atomic` version the report applies to. The Changesets "version packages" PR keeps it current: the release workflow runs `pnpm exec turbo run create-version`, and this package's `create-version` task runs the sync after `changeset version`. `@coveo/atomic`'s `create-version` task depends on it.

The CI check also fails when `product.version` differs from `packages/atomic/package.json`. If your branch is behind its target branch, merge the target branch into it first: after a release, that alone brings the updated `openacr.yaml`. Otherwise, run:

```bash
pnpm exec turbo run a11y:sync-version --filter=@coveo/atomic-a11y
```

The two dates follow different rules:

- `report_date` is the evaluation date. It changes only when the evaluation changes: conformance results, or the tools listed in `evaluation_methods_used` (for example an axe-core upgrade).
- `last_modified_date` changes whenever the file changes, including when only the Atomic version changes.

Regenerating `openacr.yaml` applies these rules against the committed file, so a regeneration that changes nothing keeps both dates.
