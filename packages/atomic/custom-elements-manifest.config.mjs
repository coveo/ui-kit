import {
  cemPlugin,
  hideBaseInitializableComponentFieldsPlugin,
  hideBindStateToControllerFieldsPlugin,
  mapPropertyPlugin,
  removeUndefinedTypePlugin,
} from './scripts/cem-plugin.mjs';

export default {
  /** Globs to analyze */
  globs: ['src/**/*.tsx', 'src/**/*.ts'],
  /** Globs to exclude */
  exclude: [
    'src/entry-points/**',
    'src/barrel/**',
    '**/*.stories.tsx',
    '**/*.stories.ts',
    '**/*.stories.js',
    '**/*.spec.ts',
  ],
  litelement: true,
  plugins: [
    cemPlugin(),
    mapPropertyPlugin(),
    removeUndefinedTypePlugin(),
    hideBaseInitializableComponentFieldsPlugin(),
    hideBindStateToControllerFieldsPlugin(),
  ],
};
