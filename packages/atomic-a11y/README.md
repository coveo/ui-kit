# @coveo/atomic-a11y

Accessibility auditing and reporting for Coveo Atomic components. It captures axe-core results from Storybook and Vitest tests, maps them to WCAG 2.2 AA criteria, and produces JSON reports and [OpenACR](https://github.com/GSA/openacr) YAML (VPAT 2.5).

> Private package: not published to npm.

## Usage

```ts
// vitest.config.ts — capture axe results during Storybook tests
import {VitestA11yReporter} from '@coveo/atomic-a11y';
import {defineConfig} from 'vitest/config';

export default defineConfig({
  test: {
    reporters: [new VitestA11yReporter({outputDir: 'reports'})],
  },
});
```

```ts
// After test run — merge shards (if using --shard)
import {mergeA11yShardReports} from '@coveo/atomic-a11y';

await mergeA11yShardReports({inputDir: 'reports'});
```

```ts
// Generate OpenACR YAML for VPAT
import {transformJsonToOpenAcr} from '@coveo/atomic-a11y';

await transformJsonToOpenAcr({
  inputFile: 'reports/a11y-report.json',
  outputFile: 'reports/openacr.yaml',
});
```

## Scripts

```bash
pnpm build                # Compile TypeScript (dist/)
pnpm test                 # Run unit tests
```

The `a11y:*` tasks are run through turbo so their `build` dependency runs first
(and is cached — no redundant rebuilds):

```bash
pnpm exec turbo run a11y:merge-shards   --filter=@coveo/atomic-a11y -- ../atomic/reports/a11y-report.json   # Merge shard reports from parallel CI runs
pnpm exec turbo run a11y:vpat           --filter=@coveo/atomic-a11y   # Generate OpenACR YAML + VPAT markdown
pnpm exec turbo run a11y:vpat-pdf       --filter=@coveo/atomic-a11y   # Generate VPAT PDF for CDN (reads committed openacr.yaml)
pnpm exec turbo run a11y:update-openacr --filter=@coveo/atomic-a11y   # Download a11y report from CI and regenerate openacr.yaml
pnpm exec turbo run a11y:sync-version    --filter=@coveo/atomic-a11y   # Set openacr.yaml product.version to the current @coveo/atomic version
```

## Pipeline

```
Storybook tests (axe-core)
  → VitestA11yReporter        → a11y-report.json (per shard)
  → mergeA11yShardReports()   → a11y-report.json (merged)
  → transformJsonToOpenAcr()  → openacr.yaml → VPAT markdown
```

## Conformance baseline

`reports/openacr.yaml` is the committed WCAG conformance baseline, and CI fails when the latest test results would change it. To update it, see [Updating openacr.yaml](./docs/updating-openacr.md). For the criteria that automated tests can't cover, record manual audits as described in the [Manual Audit Guide](./docs/manual-audit-guide.md).

## Structure

```
src/
├── data/           WCAG criteria definitions (auto-generated)
├── reporter/       Vitest reporter + shard merging
├── openacr/        JSON → OpenACR YAML converter
├── shared/         Types, constants, guards, sorting
├── __tests__/      Unit tests
└── index.ts        Public API
```

## Contributing

See the [contributing guide](../../CONTRIBUTING.md).
