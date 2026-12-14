# AGENTS.md

## Prerequisites

- **Node.js**: Version pinned in `.nvmrc` (use `nvm use` or the devcontainer)
- **pnpm**: Pinned in `package.json` `packageManager` field. Run `corepack enable` to activate it
- **Windows**: The repo tracks symlinks (e.g. `.claude/skills`, `.kiro/skills`, `docs/adr/ADR-template.md` in packages). Enable Developer Mode and clone with `git clone -c core.symlinks=true <REPOSITORY_URL>`. For an existing clone, run `git config core.symlinks true` then `git checkout -- .` (discards uncommitted changes)

## Commands

- **Build all packages**: `pnpm run build`
- **Run all unit tests in all packages**: `pnpm run test`
- **Check for linting errors across the monorepo**: `pnpm run lint:check`
- **Fix linting errors across the monorepo**: `pnpm run lint:fix`
- **Add a changeset**: `pnpm changeset`
- **Check for new runtime circular imports in published packages**: `pnpm run circular-imports:check` (after fixing one, `pnpm run circular-imports:prune`)
- **Check a published package's public API against its committed reports**: `pnpm run check:api` in the package folder, after building it. When the public API changes on purpose, run `pnpm run update:api` and commit the updated `api-report/*.api.md` (see [Public API reports](CONTRIBUTING.md#public-api-reports))

**Linting and formatting**:

- Always lint and format by running the `lint:check` / `lint:fix` package scripts (or the root scripts above) rather than invoking a linter or formatter binary directly. The scripts route each package to its correct tool.
- Everywhere except `packages/quantic`, linting uses **oxlint** and formatting uses **oxfmt**.
- In `packages/quantic`, linting uses **ESLint** and formatting uses **Prettier** (see `packages/quantic/AGENTS.md`).

## Packages

<!-- AUTO-GENERATED: run `pnpm run generate:agents-md-packages` to update this section. Do not edit by hand. -->

### Public

- [`@coveo/atomic`](packages/atomic/): A web-component library for building modern UIs interfacing with the Coveo platform
- [`@coveo/atomic-angular`](packages/atomic-angular/projects/atomic-angular/): An Angular component library for building modern UIs interfacing with the Coveo platform, wrapping the core Atomic web components
- [`@coveo/atomic-hosted-page`](packages/atomic-hosted-page/): Web Component used to inject a Coveo Hosted Search Page in the DOM.
- [`@coveo/atomic-react`](packages/atomic-react/): React specific wrapper for the Atomic component library
- [`@coveo/auth`](packages/auth/): Functions to help authenticate with the Coveo platform.
- [`@coveo/bueno`](packages/bueno/): A simple validator
- [`@coveo/converse`](packages/converse/): Framework-agnostic client for the Coveo converse endpoint, with an observable session of conversation turns and A2-UI surfaces
- [`coveo.analytics`](packages/coveo-analytics/): 📈 Coveo analytics client (node and browser compatible) 
- [`@coveo/create-atomic`](packages/create-atomic/): Coveo Atomic Generator
- [`@coveo/create-atomic-component`](packages/create-atomic-component/): Initialize a Coveo Atomic Component
- [`@coveo/create-atomic-component-project`](packages/create-atomic-component-project/): Initialize a Coveo Atomic Library Project
- [`@coveo/create-atomic-result-component`](packages/create-atomic-result-component/): Initialize a Coveo Atomic Result Component
- [`@coveo/create-atomic-rollup-plugin`](packages/create-atomic-rollup-plugin/): Rollup plugin for resolving Coveo Atomic dependencies from CDN or npm
- [`@coveo/create-ui`](packages/create-ui/): Scaffold a Coveo UI project (Atomic or Headless) from the official samples.
- [`@coveo/headless`](packages/headless/): A headless library for building search experiences on the Coveo platform
- [`@coveo/headless-react`](packages/headless-react/): The React utilities for server-side rendering with Headless moved to @coveo/headless-ssr
- [`@coveo/headless-ssr`](packages/headless-ssr/): Server-side rendering (SSR) for Coveo Headless
- [`@coveo/quantic`](packages/quantic/): A Salesforce Lightning Web Component (LWC) library for building modern UIs interfacing with the Coveo platform
- [`@coveo/relay`](packages/relay/): A library for sending analytics events using Coveo's Event protocol.
- [`@coveo/shopify`](packages/shopify/): Utilities to integrate Shopify with Coveo's commerce engine

### Private

- [`@coveo/atomic-a11y`](packages/atomic-a11y/): Accessibility utilities and tools for Coveo Atomic components
- [`@coveo/atomic-angular-builder`](packages/atomic-angular/): Angular workspace used to build and publish the @coveo/atomic-angular package
- [`@coveo/atomic-cdn-smoke`](packages/atomic-cdn-smoke/): CDN visual smoke tests for Atomic components using Playwright + Chromatic
- [`@coveo/atomic-playground`](packages/atomic-playground/): Local playground for developing Atomic components against a real interface, with hot reload for Atomic and Headless changes
- [`@coveo/atomic-theming-e2e`](packages/atomic-theming-e2e/): End-to-end tests validating Atomic theme customization and shadow DOM style encapsulation
- [`@coveo/converse-components`](packages/converse-components/): Ready-made Converse A2-UI components as framework-agnostic custom elements (Lit, light DOM)
- [`@coveo/create-atomic-template`](packages/create-atomic-template/): Template project scaffolded by @coveo/create-atomic when generating a new Atomic search page
- [`@coveo/documentation`](packages/documentation/): Typedoc plugin enforcing Coveo's documentation styling and navigation conventions across the monorepo
- [`@coveo/mock-converse-api`](packages/mock-converse-api/): HTTP server exposing mock Converse API endpoints, built on @coveo/platform-mock-api, for local development and testing
- [`@coveo/pkg-new-template`](packages/pkg-new-template/): Preview app used by pkg.pr.new to let reviewers try out Atomic and Headless builds from a pull request
- [`@coveo/platform-mock-api`](packages/platform-mock-api/): Coveo Platform API mock layer for testing (search, commerce, insight, recommendations)
- [`@coveo/relay-playground`](packages/relay-playground/): Next.js playground app for manually testing and exploring the @coveo/relay analytics library
- [`@coveo/tree-shaking`](packages/tree-shaking/): Bundles a minimal import of each published package's entry points with Vite and fails when the output keeps modules that should have been dropped

## Technology

- **End-to-end testing**: Playwright
- **Monorepo management**: Turbo
- **Unit testing**: Vitest
- **Package management**: pnpm
- **Versioning and changelogs**: Changesets

## Boundaries

**Always**:

- Discover available Agent Skills under `.agents/skills` when beginning a new session
- Add a changeset file when modifying source code of any public package, except in a cherry-pick of a released `v3` commit onto `main` (see [Where does my PR go?](CONTRIBUTING.md#where-does-my-pr-go))
- Pick each PR's base branch from [Where does my PR go?](CONTRIBUTING.md#where-does-my-pr-go): until the v4 GA, a fix, feature or deprecation in any published package goes to `v3`, except in Converse and the experimental SSR entry points
- Run `pnpm run lint:fix` before committing work
- When a change alters what a published package exposes to its users (install command, entry points, peer dependencies, engine range, or the quick-start API), update that package's `README.md` in the same PR, following [README.template.md](README.template.md)

---

**Ask before**:

- Adding a new dependency in the monorepo
- Introducing a potentially breaking change

---

**Never**:

- Commit unencrypted API keys, secrets, or Personally Identifiable Information (PII)
- Write inline comments that restate what the code is doing
- Use Biome to lint or format anything in this repository. Biome was removed in favor of oxlint/oxfmt (and ESLint/Prettier in `packages/quantic`)
