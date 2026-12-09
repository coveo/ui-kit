// Production check, run as `knip -c knip.production.js --production --strict --include unlisted
// --preprocessor ./knip.production.preprocessor.js`.
// It fails when the code a published package ships imports a package that the package does not
// list in `dependencies` or `peerDependencies`, such as a runtime import declared only as a
// devDependency. Private workspaces ship nothing, or are scaffolded into a project that installs
// their devDependencies, and samples are applications that customers copy with their
// devDependencies, so their files are left out.
import {existsSync, globSync, readFileSync} from 'node:fs';
import config from './knip.js';

const workspacePatterns = readFileSync('pnpm-workspace.yaml', 'utf8')
  .split(/\n(?=\S)/)
  .find((block) => block.startsWith('packages:'))
  .matchAll(/^\s+-\s+(\S+)$/gm);

const workspaceDirectories = [...workspacePatterns].flatMap(([, pattern]) => globSync(pattern));

const isLeftOut = (directory) => {
  const manifest = `${directory}/package.json`;
  return (
    directory.startsWith('samples/') ||
    (existsSync(manifest) && JSON.parse(readFileSync(manifest, 'utf8')).private === true)
  );
};

const leftOutWorkspaces = workspaceDirectories.filter(isLeftOut);

const productionOnly = {
  'packages/atomic-angular/projects/atomic-angular': {
    // knip.js ignores this file only for its unused exports. The generated components import it,
    // so its imports ship.
    unignore: ['src/utils.ts'],
  },
  'packages/atomic': {
    // Stories and their helpers run only in Storybook, and Tailwind is compiled into the CSS at
    // build time.
    ignore: ['**/*.stories.tsx', 'storybook-utils/**', 'src/types/storybook.d.ts'],
    ignoreDependencies: ['tailwindcss'],
  },
};

const workspaces = Object.fromEntries(
  [...new Set([...Object.keys(config.workspaces), ...leftOutWorkspaces])].map((directory) => {
    const base = config.workspaces[directory] ?? {};
    if (leftOutWorkspaces.includes(directory)) {
      return [directory, {...base, ignore: ['**/*']}];
    }
    const extra = productionOnly[directory] ?? {};
    return [
      directory,
      {
        ...base,
        ignore: [
          ...(base.ignore ?? []).filter((pattern) => !extra.unignore?.includes(pattern)),
          ...(extra.ignore ?? []),
        ],
        ignoreDependencies: [
          ...(base.ignoreDependencies ?? []),
          ...(extra.ignoreDependencies ?? []),
        ],
      },
    ];
  })
);

export default {
  ...config,
  // Generated type declarations are checked through the sources they are emitted from.
  ignore: [...config.ignore, '**/dist/**'],
  workspaces,
};
