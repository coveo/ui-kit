import {mkdirSync, rmSync, writeFileSync} from 'node:fs';
import path from 'node:path';
import {dedent} from 'ts-dedent';
import colors from '../../../utils/ci/colors.mjs';
import {
  baseComponentsDir,
  directories,
  entryPointSource,
  listLitComponents,
  toPascalCase,
} from './lit-components.mjs';

/**
 * Generates index.ts and lazy-index.ts exports for Lit components, as well as one entry point per
 * component in src/entry-points/ (published as `@coveo/atomic/components/<component>`).
 *
 * Like the index.ts barrels, each entry point re-exports only its component class. The package's
 * `sideEffects` globs list the entry points, so importing one registers its component, even when
 * nothing uses the class.
 *
 * IMPORTANT: This script only scans FIRST-LEVEL directories under each use-case folder.
 *
 * When migrating a Stencil component to Lit, you MUST place the component directory
 * directly under the use-case folder (e.g., `insight/`, `search/`, `commerce/`).
 *
 * CORRECT structure:
 *   src/components/insight/atomic-insight-smart-snippet-suggestions/
 *                          └── atomic-insight-smart-snippet-suggestions.ts
 *
 * INCORRECT structure (component will NOT be exported):
 *   src/components/insight/smart-snippets/atomic-insight-smart-snippet-suggestions/
 *                                         └── atomic-insight-smart-snippet-suggestions.ts
 *
 * Nested directories are NOT scanned. If your component is in a subdirectory,
 * it will not be registered as a custom element, causing the interface initialization
 * to hang indefinitely while waiting for the component to be defined.
 */

const entryPointsDir = path.resolve(baseComponentsDir, '../entry-points');

async function generateLitExportsForDir(dir, components) {
  const componentsDir = path.join(baseComponentsDir, dir);
  const outputIndexFile = path.join(componentsDir, 'index.ts');
  const outputLazyIndexFile = path.join(componentsDir, 'lazy-index.ts');

  const litComponents = components
    .filter((entry) => entry.dir === dir)
    .map((entry) => entry.component);

  const indexFileContent = dedent`
  // Auto-generated file
  ${
    litComponents.length > 0
      ? litComponents
          .map(
            (component) =>
              `export {${toPascalCase(component)}} from './${component}/${component}.js';`
          )
          .join('\n')
      : 'export {};'
  }
  `;
  const lazyIndexFileContent = dedent`
  // Auto-generated file
  export default {
    ${litComponents
      .map(
        (component) => `'${component}': async () => await import('./${component}/${component}.js'),`
      )
      .join('\n')}
  } as Record<string, () => Promise<unknown>>;

  export type * from './index.js';
  `;

  writeFileSync(outputIndexFile, indexFileContent);
  writeFileSync(outputLazyIndexFile, lazyIndexFileContent);
}

const components = listLitComponents();

for (const dir of directories) {
  console.log(colors.blue('Directory:'), colors.green(dir));
  await generateLitExportsForDir(dir, components);
}

rmSync(entryPointsDir, {recursive: true, force: true});
mkdirSync(entryPointsDir, {recursive: true});
for (const {dir, component} of components) {
  writeFileSync(path.join(entryPointsDir, `${component}.ts`), entryPointSource(dir, component));
}
