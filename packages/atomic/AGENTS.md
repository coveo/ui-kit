# Atomic Package AGENTS.md

## Atomic Package Commands

- **Build the Atomic package**: `pnpm turbo build --filter=@coveo/atomic`
- **Run all Atomic unit tests**: `pnpm turbo test --filter=@coveo/atomic`
- **Run a specific unit test suite**: `npx vitest run <relative/path/to/test-suite.spec.ts>`
- **Run the Storybook dev server**: `pnpm turbo dev --filter=@coveo/atomic`
- **Run the Atomic dev page (`dev/`)**: `pnpm turbo web:dev --filter=@coveo/atomic`
- **Run all Atomic end-to-end tests**: `npx playwright test`
- **Run a specific end-to-end test suite**: `npx playwright test -g <test-suite.e2e.ts>`

**Notes**:

- By default, Storybook runs on port 4400 and the Atomic dev page on port 3333
- End-to-end testing commands must be executed from `packages/atomic/` while the Storybook server is running

## Atomic Package Structure

- `src/components/commerce/` - Components exclusive to the commerce use-case
- `src/components/common/` - Shared components across all interfaces
- `src/components/insight/` - Components exclusive to the Insight use-case
- `src/components/ipx/` - Components exclusive to the In-Product Experience use case
- `src/components/recommendations/` - Components exclusive to the Recommendations use case
- `src/components/search/` - Components exclusive to the search use-case

## Atomic Package Technology

In addition to the technology listed in the root `AGENTS.md` file, the following technology is used in the Atomic package:

- **Visual regression testing**: Chromatic
- **Datetime formatting**: DayJS
- **Localization**: i18n
- **Framework**: Lit
- **Network call mocking**: MSW
- **Interactive documentation**: Storybook
- **Styling**: TailwindCSS

## Atomic Package Boundaries

In addition to the boundaries listed in the root `AGENTS.md` file, the following boundaries apply when working in the Atomic package:

**Always**:

- Add unit tests in the corresponding test suite (`.spec.ts`) when:
  - Adding a new feature or behavior
  - Fixing a bug in an existing feature or behavior
- Use relative paths (e.g., `./local-helper`) for same-directory imports
- Use path aliases (e.g., `@/src/components/common/button`) for imports outside of the current file's directory
- Treat esbuild, Angular CLI's default builder included, as a broken toolchain for apps that use Atomic until an esbuild release fixes [issue 3252](https://github.com/evanw/esbuild/issues/3252): recommend and measure their builds with Vite, Rsbuild or Nx's Angular Rspack builder, and propose no change aimed at their esbuild builds
