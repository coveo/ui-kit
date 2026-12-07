import {readFileSync} from 'node:fs';
import {dirname, join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {defineConfig} from '@rslib/core';
import {npmTarget} from '../../scripts/build-targets.mjs';
import {litCssPlugin} from './scripts/lit-css-plugin.mjs';

const __dirname = dirname(fileURLToPath(import.meta.url));
const {version} = JSON.parse(readFileSync(join(__dirname, 'package.json'), 'utf8'));
const {version: headlessVersion} = JSON.parse(
  readFileSync(join(__dirname, '../headless/package.json'), 'utf8')
);

const shared = {
  bundle: false,
  syntax: npmTarget,
  redirect: {
    style: {
      path: true,
      extension: true,
    },
  },
};

export default defineConfig({
  lib: [
    {
      ...shared,
      format: 'esm',
      dts: {
        distPath: './dist/types',
      },
      output: {
        distPath: {
          root: './dist/esm',
        },
      },
    },
  ],
  source: {
    entry: {
      index: ['./src/**/*.ts', '!./src/**/*.spec.ts', '!./src/**/*.d.ts', '!./src/**/e2e/**'],
    },
    define: {
      'process.env.VERSION': JSON.stringify(version),
      'process.env.HEADLESS_VERSION': JSON.stringify(headlessVersion),
    },
    decorators: {
      version: 'legacy',
    },
    tsconfigPath: './tsconfig.lit.json',
  },
  output: {
    target: 'web',
    cleanDistPath: true,
  },
  plugins: [litCssPlugin()],
});
