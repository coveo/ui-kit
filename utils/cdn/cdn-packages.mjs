// ⚠️  WARNING: If a package's build output directory or CDN path changes,
// update this list AND the corresponding deployment configs in ui-kit-cd
// (.deployment.config/{commit,dev,prd}.json). Each entry also needs a target in
// `cdnTargets` (scripts/build-targets.mjs), which `scripts/ci/es-check.mjs` checks it against.
export const cdnPackages = [
  {name: 'bueno', source: 'packages/bueno/cdn', cdnPath: 'bueno/v$VERSION'},
  {
    name: 'headless',
    source: 'packages/headless/cdn',
    cdnPath: 'headless/v$VERSION',
  },
  {
    name: 'relay',
    source: 'packages/relay/lib/cdn',
    cdnPath: 'relay/v$VERSION',
  },
  {name: 'atomic', source: 'packages/atomic/cdn', cdnPath: 'atomic/v$VERSION'},
  {
    name: 'atomic-storybook',
    source: 'packages/atomic/dist-storybook',
    cdnPath: 'atomic/v$VERSION/storybook',
  },
  {
    name: 'atomic-react',
    source: 'packages/atomic-react/dist',
    cdnPath: 'atomic-react/v$VERSION',
  },
  {
    name: 'atomic-hosted-page',
    source: 'packages/atomic-hosted-page/cdn',
    cdnPath: 'atomic-hosted-page/v$VERSION/atomic-hosted-page',
  },
  {
    name: 'shopify',
    source: 'packages/shopify/cdn',
    cdnPath: 'shopify/v$VERSION',
  },
];
