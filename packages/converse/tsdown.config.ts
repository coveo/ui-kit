import {defineConfig} from 'tsdown';

export default defineConfig({
  entry: ['src/index.ts', 'src/private.ts'],
  outDir: 'dist',
  format: 'esm',
  target: 'es2024',
  unbundle: true,
  dts: true,
  fixedExtension: false,
  treeshake: false,
});
