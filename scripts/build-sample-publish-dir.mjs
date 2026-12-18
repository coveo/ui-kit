#!/usr/bin/env node
// Builds the ./publish directory that pnpm publishes for this sample (referenced
// by `publishConfig.directory`). Samples ship as `@coveo/create-ui` scaffolding
// templates: the published copy must stay buildable after scaffolding (so it
// keeps build tooling like vite) but must NOT carry internal, unpublished
// workspace packages such as `@coveo/platform-mock-api` — those are only needed
// for the in-repo Playwright smoke test and would break `install` for a
// scaffolded project.
import {
  cpSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';

const OUT_DIR = 'publish';

// Files that make up the runnable, scaffoldable app. Every top-level `*.html`
// entry point is shipped as well (multi-page samples have several), so this
// list only names non-HTML paths.
const SHIPPED_PATHS = [
  'actions',
  'app',
  'components',
  'hooks',
  'lib',
  'proxy.ts',
  'src',
  'utils',
  'public',
  '.gitignore',
  'angular.json',
  'next.config.mjs',
  'vite.config.js',
  'tsconfig.app.json',
  'tsconfig.build.json',
  'tsconfig.json',
  'README.md',
];

// Test-only tooling that must not reach a scaffolded project. Build tooling
// (vite, @vitejs/plugin-react, vite-plugin-static-copy) is intentionally kept.
const TEST_ONLY_DEV_DEPENDENCIES = [
  '@coveo/platform-mock-api',
  '@msw/playwright',
  '@mswjs/http-middleware',
  '@playwright/test',
  'express',
  'msw',
];
const TEST_ONLY_SCRIPTS = ['build:e2e', 'build:mocks', 'check:package', 'e2e'];

const isTestFile = (path) => /\.(test|spec)\.[jt]sx?$/.test(path);

rmSync(OUT_DIR, {recursive: true, force: true});
mkdirSync(OUT_DIR, {recursive: true});
for (const path of SHIPPED_PATHS) {
  if (!existsSync(path)) {
    continue;
  }
  cpSync(path, `${OUT_DIR}/${path}`, {
    recursive: true,
    filter: (source) => !isTestFile(source),
  });
}

// A sample can't keep a real `pnpm-workspace.yaml` in the monorepo (pnpm would
// treat the sample as its own workspace root), so pnpm settings the scaffolded
// project needs, such as `allowBuilds`, live in `pnpm-workspace.sample.yaml`.
if (existsSync('pnpm-workspace.sample.yaml')) {
  cpSync('pnpm-workspace.sample.yaml', `${OUT_DIR}/pnpm-workspace.yaml`);
}

// Ship every top-level HTML entry point (single- and multi-page samples).
for (const entry of readdirSync('.', {withFileTypes: true})) {
  if (entry.isFile() && entry.name.endsWith('.html')) {
    cpSync(entry.name, `${OUT_DIR}/${entry.name}`);
  }
}

const pkg = JSON.parse(readFileSync('package.json', 'utf8'));
for (const dependency of TEST_ONLY_DEV_DEPENDENCIES) {
  delete pkg.devDependencies?.[dependency];
}
for (const script of TEST_ONLY_SCRIPTS) {
  delete pkg.scripts?.[script];
}
// The published copy is the final artifact: it should not re-run the builder or
// point at a nested publish directory.
delete pkg.scripts?.prepack;
delete pkg.publishConfig?.directory;
delete pkg.publishConfig?.linkDirectory;

writeFileSync(`${OUT_DIR}/package.json`, `${JSON.stringify(pkg, null, 2)}\n`);
