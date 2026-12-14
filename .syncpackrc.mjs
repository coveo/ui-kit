import {readFileSync} from 'node:fs';

// The default catalog's entries, as listed under `catalog:` in pnpm-workspace.yaml.
const defaultCatalogEntries = [
  ...readFileSync(new URL('./pnpm-workspace.yaml', import.meta.url), 'utf8')
    .split(/\n(?=\S)/)
    .find((block) => block.startsWith('catalog:'))
    .matchAll(/^ {2}'?([^'\s:][^':]*)'?:/gm),
].map(([, name]) => name);

/** @type {import('syncpack').RcFile} */
export default {
  versionGroups: [
    {
      label:
        'An internal peer dependency publishes as a caret range on the version it was built with.',
      dependencies: ['$LOCAL'],
      dependencyTypes: ['peer'],
      pinVersion: 'workspace:^',
    },
    {
      label: 'Every other internal dependency uses the workspace protocol.',
      dependencies: ['$LOCAL'],
      dependencyTypes: ['dev', 'prod'],
      pinVersion: 'workspace:*',
    },
    {
      label:
        'The private mock API takes msw from its consumers, which install the msw catalog version.',
      packages: ['@coveo/platform-mock-api'],
      dependencies: ['msw'],
      dependencyTypes: ['peer'],
      pinVersion: 'catalog:',
    },
    {
      label: 'Peer ranges come from the peer-compatibility catalog.',
      dependencyTypes: ['peer'],
      pinVersion: 'catalog:peer-compatibility',
    },
    {
      label:
        "The React Native sample takes the React version of React Native's bundled renderer, which pnpm-workspace.yaml overrides for it.",
      packages: ['@samples/converse-react-native'],
      dependencies: ['react'],
      dependencyTypes: ['prod'],
      pinVersion: '19.3.0',
    },
    {
      label: 'A dependency in the default catalog uses it, even with a single consumer.',
      dependencies: defaultCatalogEntries,
      dependencyTypes: ['dev', 'prod'],
      pinVersion: 'catalog:',
    },
  ],
};
