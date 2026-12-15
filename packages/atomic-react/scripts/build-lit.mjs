import {mkdirSync, rmSync, writeFileSync} from 'node:fs';
import cem from '@coveo/atomic/custom-elements-manifest' with {type: 'json'};

/**
 * Writes one module per Atomic component in src/components/generated/, which imports the component
 * from its own `@coveo/atomic/components/<tag>` entry point, and the components.ts files of the
 * search and commerce entries, which re-export those modules by name. Since the package declares
 * no side effects, bundlers drop the modules of the components that an app doesn't render, and
 * with them the imports that would register those components.
 */

const generatedDir = 'src/components/generated';

const isLitDeclaration = (declaration) => declaration?.superclass?.name === 'LitElement';

const entries = [
  {
    path: 'src/components/search/components.ts',
    excludedComponents: [
      'atomic-result-template',
      'atomic-recs-result-template',
      'atomic-field-condition',
    ],
    declarations: [],
    excludedComponentDirectories: [
      'src/components/commerce',
      'src/components/insight',
      'src/components/ipx',
    ],
  },
  {
    path: 'src/components/commerce/components.ts',
    excludedComponents: [
      'atomic-product-template',
      'atomic-recs-result-template',
      'atomic-field-condition',
    ],
    declarations: [],
    excludedComponentDirectories: [
      'src/components/search',
      'src/components/recommendations',
      'src/components/insight',
      'src/components/ipx',
    ],
  },
];

const declarationToModule = (declaration) =>
  `import {createComponent} from '@lit/react';
import React from 'react';
import {${declaration.name} as Lit${declaration.name}} from '@coveo/atomic/components/${declaration.tagName}';

export const ${declaration.name} = /*@__PURE__*/ createComponent({
  tagName: '${declaration.tagName}',
  react: React,
  elementClass: Lit${declaration.name},
});
`;

for (const module of cem.modules) {
  if (module.declarations.length === 0) {
    continue;
  }
  for (const declaration of module.declarations) {
    if (isLitDeclaration(declaration)) {
      for (const entry of entries) {
        if (
          entry.excludedComponentDirectories.some((directory) =>
            module.path.startsWith(directory)
          ) ||
          entry.excludedComponents.includes(declaration.tagName)
        ) {
          continue;
        }
        entry.declarations.push(declaration);
      }
    }
  }
}

rmSync(generatedDir, {recursive: true, force: true});
mkdirSync(generatedDir, {recursive: true});

for (const entry of entries) {
  if (entry.declarations.length === 0) {
    writeFileSync(entry.path, 'export {}');
    continue;
  }
  entry.declarations.sort((a, b) => a.name.localeCompare(b.name, 'en-US', {sensitivity: 'base'}));
  for (const declaration of entry.declarations) {
    writeFileSync(`${generatedDir}/${declaration.tagName}.ts`, declarationToModule(declaration));
  }
  writeFileSync(
    entry.path,
    entry.declarations
      .map(({name, tagName}) => `export {${name}} from '../generated/${tagName}.js';\n`)
      .join('')
  );
}
