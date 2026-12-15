import {readFileSync} from 'node:fs';
import path, {dirname, resolve} from 'node:path';
import {VitestA11yReporter} from '@coveo/atomic-a11y';
import replacePlugin from '@rollup/plugin-replace';
import {storybookTest} from '@storybook/addon-vitest/vitest-plugin';
import tailwindcss from '@tailwindcss/vite';
import {playwright} from '@vitest/browser-playwright';
import {defineConfig, mergeConfig} from 'vitest/config';
import packageJsonHeadless from '../headless/package.json' with {type: 'json'};
import packageJson from './package.json' with {type: 'json'};
import {processInlineCssImports} from './scripts/vite-source-plugins.ts';

const port = 63315;
const isVitestVscodeExt = process.env.VITEST_VSCODE === 'true';

/**
 * Custom SVG transformer to handle .svg imports.
 * Resolves @/ alias to the package root directory.
 */
function svgTransform(code, id) {
  const packageRoot = import.meta.dirname;
  return code.replace(
    /import\s+([a-zA-Z]+)\s+from\s+['"]([^'"]+\.svg)['"]/g,
    (_, importName, importPath) => {
      // Resolve @/ alias to package root
      const resolvedPath = importPath.startsWith('@/')
        ? resolve(packageRoot, importPath.replace('@/', './'))
        : resolve(dirname(id), importPath);

      const svgContent = readFileSync(resolvedPath, 'utf8').replace(/'/g, "\\'").replace(/\n/g, '');
      return `const ${importName} = '${svgContent}'`;
    }
  );
}

function replace() {
  return replacePlugin({
    values: {
      'process.env.VERSION': `"0.0.0"`,
      __ATOMIC_VERSION__: `"${packageJson.version}"`,
      __HEADLESS_VERSION__: `"${packageJsonHeadless.version}"`,
    },
    preventAssignment: true,
  });
}
let storybook;
if (!isVitestVscodeExt) {
  // More info at: https://storybook.js.org/docs/next/writing-tests/integrations/vitest-addon
  storybook = defineConfig({
    name: 'storybook',
    plugins: [
      // The plugin will run tests for the stories defined in your Storybook config
      // See options at: https://storybook.js.org/docs/next/writing-tests/integrations/vitest-addon#storybooktest
      storybookTest({
        configDir: path.join(import.meta.dirname, '.storybook'),
        storybookUrl: 'http://localhost:4400',
        storybookScript: 'npx storybook dev -p 4400 --no-open',
      }),
    ],
    test: {
      name: 'storybook',
      fileParallelism: false,
      browser: {
        fileParallelism: false,
        enabled: true,
        headless: true,
        provider: playwright(),
        instances: [{browser: 'chromium'}],
        context: {
          actionTimeout: 3000,
        },
      },
      setupFiles: ['./vitest-utils/setup.ts', '.storybook/vitest.setup.ts'],
    },
  });
}
const atomicDefault = defineConfig({
  name: 'atomic-default',
  optimizeDeps: {
    include: [
      '@coveo/headless',
      '@coveo/headless/commerce',
      '@coveo/headless/insight',
      '@coveo/headless/recommendation',
      '@coveo/bueno',
      'lit',
      'lit/decorators.js',
      'lit/directives/if-defined.js',
      'lit/directives/unsafe-html.js',
      'lit/directives/when.js',
      'lit/directives/ref.js',
      'i18next',
    ],
  },
  server: {
    port: port,
  },
  resolve: {
    alias: [
      {
        find: '@/',
        replacement: `${path.resolve(import.meta.dirname, './')}/`,
      },
      {
        find: '../components/components/lazy-index.js',
        replacement: path.resolve(import.meta.dirname, 'src/components/lazy-index.js'),
      },
    ],
  },
  plugins: [
    replace(),
    processInlineCssImports(),
    {
      name: 'force-inline-css-imports',
      enforce: 'pre',
      transform(code, id) {
        if (id.endsWith('.ts')) {
          return {
            code: code.replace(
              /import\s+([^'"]+)\s+from\s+['"]([^'"]+\.css)['"]/g,
              (_, importName, cssPath) => `import ${importName} from '${cssPath}?inline'`
            ),
            map: null,
          };
        }
        return null;
      },
    },
    tailwindcss(),
    {
      name: 'svg-transform',
      enforce: 'pre',
      transform(code, id) {
        if (id.endsWith('.ts')) {
          const transformedCode = svgTransform(code, id);
          return {
            code: transformedCode,
            map: null,
          };
        }
        return null;
      },
    },
  ],
  test: {
    name: 'atomic-default',
    css: true,
    include: ['src/**/*.spec.ts', 'scripts/cdn-versions.spec.mjs'],
    setupFiles: ['./vitest-utils/setup.ts'],
    browser: {
      provider: playwright(),
      enabled: true,
      headless: true,
      instances: [
        {
          browser: 'chromium',
          context: {
            actionTimeout: 3000,
          },
        },
      ],
    },
  },
});

// Pure function tests for Storybook utilities (Node.js, no browser needed)
const storybookPure = defineConfig({
  name: 'storybookPure',
  test: {
    name: 'storybookPure',
    include: ['storybook-utils/**/*.spec.ts'],
    environment: 'node',
  },
});

// Static analysis of the package sources and of its build output (Node.js, no browser needed)
const atomicNode = defineConfig({
  name: 'atomic-node',
  test: {
    name: 'atomic-node',
    include: [
      'scripts/element-dependencies.spec.mjs',
      'scripts/cem-plugin.spec.mjs',
      'scripts/component-error-contract.spec.mjs',
      'scripts/fully-specified-imports.spec.mjs',
      'scripts/npm-build.spec.mjs',
      'scripts/package-entry-points.spec.mjs',
      'scripts/side-effects.spec.mjs',
    ],
    environment: 'node',
  },
});

export default mergeConfig(atomicDefault, {
  test: {
    shard: process.env.TEST_SHARD,
    reporters: [
      'default',
      new VitestA11yReporter({
        outputFile: path.resolve(import.meta.dirname, 'reports/a11y-report.json'),
        packageJsonPath: path.resolve(import.meta.dirname, 'package.json'),
      }),
    ],
    projects: [
      atomicDefault,
      atomicNode,
      storybookPure,
      ...(!isVitestVscodeExt ? [storybook] : []),
    ],
  },
});
