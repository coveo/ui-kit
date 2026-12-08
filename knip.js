// Knip's built-in Tailwind compiler only follows @import/@config/@plugin, so
// @reference (Tailwind v4) is added here to avoid false "unused" reports.
const CSS_IMPORT_AT_RULE = /@(?:import|config|plugin|reference)\s+['"]([^'"]+)['"]/g;
const CSS_COMMENT = /\/\*[\s\S]*?(?:\*\/|$)/g;
const LIT_STYLE_BLOCK = /css\s?`([\s\S]*?)`/g;
// Protocol-relative or scheme-prefixed targets are fetched at runtime, not bundled.
const EXTERNAL_TARGET = /^(?:\/\/|[a-z][a-z\d+.-]*:)/i;

const cssImportsIn = (css) =>
  [...css.replace(CSS_COMMENT, '').matchAll(CSS_IMPORT_AT_RULE)]
    .map(([, target]) => target)
    .filter((target) => !EXTERNAL_TARGET.test(target));

const asImportStatements = (targets) => targets.map((target) => `import '${target}';`).join('\n');

const containsImportAtRule = (text) => /@(?:import|config|plugin|reference)/.test(text);

// Run `pnpm knip` locally when editing either compiler: the Knip CI job only
// runs when a package is rebuilt, so a change to this file alone isn't
// exercised by affected-based CI.
const cssCompiler = (text) =>
  containsImportAtRule(text) ? asImportStatements(cssImportsIn(text)) : '';

// Lit `css` template literals can also contain these at-rules (resolved at
// build time by packages/atomic/scripts/lit-css-plugin.mjs), so their imports
// are extracted and appended, leaving existing line numbers untouched.
const litStyleCompiler = (text) => {
  if (!/css\s?`/.test(text) || !containsImportAtRule(text)) {
    return text;
  }

  const targets = [...text.matchAll(LIT_STYLE_BLOCK)].flatMap(([, block]) => cssImportsIn(block));

  return targets.length > 0 ? `${text}\n${asImportStatements(targets)}\n` : text;
};

export default {
  $schema: 'https://unpkg.com/knip@6/schema.json',
  // Quantic is linted with its own ESLint and Prettier toolchain, and its Lightning Web Components
  // layout (platform modules such as `lwc`, `c/*` and `@salesforce/*`) is out of Knip's reach.
  // Excluding it takes both this line and the `packages/quantic/**` ignore below.
  ignoreWorkspaces: ['packages/quantic'],
  ignoreDependencies: ['semver'],
  ignore: [
    '.agents/skills/**',
    '.github/actions/run-affected/test-resolve-tasks.mjs',
    'packages/quantic/**',
    'samples/headless/rga-react/src/components/Quickstart.tsx',
    'samples/headless/rga-react/src/components/Citation.tsx',
    'samples/headless/rga-react/src/components/CitationsList.tsx',
    'packages/pkg-new-template/**',
    // Registering a CSS compiler makes .css a project extension in every
    // workspace. These samples reference their stylesheets in ways Knip cannot
    // follow — an absolute `<link href="/src/style.css">`, an `@import` inside
    // a Vue `<style>` block, and Angular `styleUrls` — so they would all be
    // reported as unused.
    'samples/atomic/**/*.css',
  ],
  compilers: {
    mdx: true, // Traces imports inside .mdx Storybook docs pages.
    css: cssCompiler,
    ts: litStyleCompiler,
  },
  workspaces: {
    '.': {
      entry: ['scripts/**/*.{js,mjs}', 'knip.production.js'],
      ignoreBinaries: ['ts-node'],
      // scripts/size-limit.mjs runs from each package's `size` script, which provides size-limit.
      ignoreDependencies: ['size-limit'],
    },
    'packages/headless': {
      entry: ['src/*index.ts!', 'ponyfills/*.js!'],
      ignoreDependencies: ['node-fetch'],
    },
    'packages/atomic-hosted-page': {
      entry: ['src/atomic-hosted-page.ts!', 'dev/vite.config.ts'],
    },
    'packages/atomic-theming-e2e': {
      entry: ['tests/**/*.spec.ts', 'fixtures/*.js'],
    },
    'packages/tree-shaking': {
      // The scenarios import these packages from entry files written at run time, and the
      // devDependencies make Turbo build them first.
      ignoreDependencies: [/^@coveo\//, 'coveo.analytics'],
    },
    'packages/atomic-playground': {
      entry: ['*.js'],
    },
    'packages/atomic-angular': {
      ignoreDependencies: [
        // Can be removed once we bump our package to use more recent Angular versions that support Vite 7+.
        'vite',
      ],
    },
    'packages/atomic-angular/projects/atomic-angular': {
      entry: ['src/public-api.ts!'],
      ignore: [
        'src/utils.ts', // Only used by generated files, so it 'seems' to have unused exports, but it's actually used.
      ],
    },
    'packages/atomic-react': {
      entry: ['src/*index.ts!'],
    },
    'packages/headless-ssr': {
      // Type tests run through Vitest's typecheck, which Knip's Vitest plugin does not follow.
      entry: ['src/**/*.test-d.ts'],
    },
    'packages/headless-react': {
      // @types/react is an optional peer dep but referenced in source — consumers
      // provide it, so we suppress the knip warning.
      ignoreDependencies: ['@types/react'],
    },
    'packages/coveo-analytics': {
      // The package publishes `src/**/*.ts` and supports deep imports, so every
      // source module is part of its public surface, not just the bundle entries.
      entry: ['src/**/*.ts!', '!src/**/*.spec.ts!'],
      // These modules intentionally expose two public bindings for the same
      // value: a named export plus a `default`, or a short plugin alias such as
      // `EC = ECPlugin`. Both spellings are part of the published API and are
      // reachable through deep imports, so neither can be dropped. Scoped to the
      // known files so new duplicate exports elsewhere in the package still fail.
      ignoreIssues: {
        'src/client/analytics.ts': ['duplicates'],
        'src/coveoua/simpleanalytics.ts': ['duplicates'],
        'src/donottrack.ts': ['duplicates'],
        'src/history.ts': ['duplicates'],
        'src/plugins/ec.ts': ['duplicates'],
        'src/plugins/link.ts': ['duplicates'],
        'src/plugins/svc.ts': ['duplicates'],
      },
    },
    'packages/create-ui': {
      // scripts/test-packed-bin.mjs runs the bin of the packed tarball it installs.
      ignoreBinaries: ['create-ui'],
    },
    'packages/documentation': {
      entry: [
        '**/assets/**/*.js',
        '**/lib/*.ts',
        '**/*.css', //TODO: Find a better solution
      ],
    },
    'samples/headless/rga-native': {
      // The e2e test serves Headless's CDN bundle from packages/headless/cdn by path, so
      // nothing imports the package. It stays a devDependency so Turbo builds it first.
      ignoreDependencies: ['@coveo/headless'],
    },
    'samples/headless-ssr/commerce-express': {
      entry: ['src/server.ts'],
    },
    'samples/headless-ssr/commerce-express-v4': {
      entry: ['src/server.ts'],
    },
    'samples/headless-ssr/commerce-nextjs': {},
    'samples/headless-ssr/commerce-nextjs-v4': {},
    'samples/headless-ssr/commerce-react-router': {
      // Generated by `react-router typegen` into .react-router/types/ via rootDirs.
      // Not present during static analysis in CI.
      ignoreUnresolved: [/^\.\/\+types\/.+/],
    },
    'samples/headless-ssr/commerce-react-router-v4': {
      // Generated by `react-router typegen` into .react-router/types/ via rootDirs.
      // Not present during static analysis in CI.
      ignoreUnresolved: [/^\.\/\+types\/.+/],
    },
    'samples/headless-ssr/search-nextjs-v4': {},
    'samples/atomic/commerce-vite': {
      // Knip cannot load vite.config.js because it throws when @coveo/atomic
      // build artifacts (dist/lang, dist/assets) are missing. Disable the Vite
      // plugin config loader.
      vite: {config: []},
      entry: ['vite.config.js', 'src/*-page.js'],
    },
    'samples/atomic/commerce-hybrid': {
      // Same as commerce-vite: vite.config.js throws without build artifacts.
      vite: {config: []},
      entry: ['vite.config.js', 'src/*-page.ts'],
    },
    'samples/atomic/search-vite': {
      // Same as commerce-vite: vite.config.js throws without build artifacts.
      vite: {config: []},
      entry: ['vite.config.js'],
    },
    'utils/ci': {
      // e2e-timings runs this binary from packages/atomic, which provides @flakiness/playwright.
      ignoreBinaries: ['flakiness-playwright-timings'],
    },
    'utils/cdn': {},

    // Projects to enable rule by rule.
    'packages/atomic': {
      // The `@/*` path alias is declared in packages/atomic/tsconfig.json, but
      // oxc-resolver >=11.21 only applies a tsconfig's `paths` to files that the
      // tsconfig "owns" (its `include` globs cover only .ts/.tsx). Imports from
      // .mdx Storybook docs pages are therefore not aliased, so we declare the
      // alias explicitly here for Knip's resolver.
      paths: {
        '@/*': ['./*'],
      },
      entry: [
        'src/loader.ts!',
        'src/cdn.ts!',
        'src/**/*.e2e.ts',
        'dev/**/*.{ts,js,mjs}',
        'scripts/**/*.{mjs,js,ts}',
        'csp/**/*.{mjs,js}',
        'custom-elements-manifest.config.mjs',
        // Build-generated barrel indexes (created by `pnpm build:lit`).
        // In CI the build step runs before knip, so these always exist.
        // Adding them as entry points lets knip trace the export chain
        // into section components and other web components naturally.
        'src/components/*/index.ts',
        // Test fixture utilities consumed by spec files via @/ path alias.
        'vitest-utils/**/*.ts',
        // Interactive a11y Storybook helpers — will be consumed by stories
        // in an upcoming PR. Knip cannot trace them yet.
        'storybook-utils/a11y/**/*.ts',
        // Published as `@coveo/atomic/themes/*` and copied to dist by
        // scripts/build-themes.mjs, so they are entry points rather than
        // stylesheets imported from source.
        'src/themes/*.css!',
      ],
      ignore: [
        // Static file loaded via HTML <script> tag in manager-head.html
        '.storybook/public/cookieManager.js',
      ],
      // A Playwright reporter in playwright.config.ts that only joins the list when TEST_SHARD is
      // set, so Knip, which loads the config without it, never sees it.
      ignoreDependencies: ['@flakiness/playwright'],
    },
    'packages/create-atomic': {
      // index.mjs hands `dist/plopfile.js`, compiled from this file, to Plop at runtime.
      entry: ['src/plopfile.ts!'],
    },
    // This package is the project that @coveo/create-atomic scaffolds: its build copies the files
    // and package.json into create-atomic's template folder, so they run in the generated project.
    'packages/create-atomic-template': {
      // Stencil builds src/index.ts as the page's global initialization script.
      entry: ['deployment.esbuild.mjs', 'scripts/*.js', 'src/index.ts'],
      // The `lint` script runs in the generated project, where gts provides ESLint.
      ignoreBinaries: ['eslint'],
    },
    // The scaffolding templates below are copied into a user's project, where the `!`-prefixed
    // scripts are enabled. Their test and bundling tools run through `stencil test` and the
    // Stencil config, which Knip does not load.
    'packages/create-atomic-component-project/template': {
      ignoreDependencies: ['@rollup/plugin-url', 'jest', 'jest-cli', 'puppeteer'],
    },
    'packages/create-atomic-component/template/src/components/sample-component': {
      ignoreDependencies: [
        '@coveo/atomic-component-health-check',
        '@rollup/plugin-url',
        'jest',
        'jest-cli',
        'puppeteer',
      ],
    },
    'packages/create-atomic-result-component/template/src/components/sample-result-component': {
      ignoreDependencies: [
        '@coveo/atomic-component-health-check',
        '@rollup/plugin-url',
        'jest',
        'jest-cli',
      ],
    },
    'packages/thermidor': {
      entry: ['src/**/*.test-d.ts'],
      ignoreExportsUsedInFile: false,
    },
  },
};
