// Generates the types-only `./react` and `./vue` entries from dist/custom-elements.json. No
// wrapper components: React 19 and Vue 3 use the custom elements as they are; these files only
// teach their type checkers the tags, properties, attributes and events.
import {readFileSync, writeFileSync} from 'node:fs';
import {dirname, join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {generateJsxTypes} from '@wc-toolkit/jsx-types';
import {generateVuejsTypes} from 'custom-element-vuejs-integration';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const manifest = JSON.parse(readFileSync(join(root, 'dist/custom-elements.json'), 'utf8'));
const outdir = join(root, 'dist/types');

// Each element's class comes from its own module's declarations, relative to dist/types.
const modulePath = new Map();
for (const module of manifest.modules) {
  for (const declaration of module.declarations ?? []) {
    if (declaration.tagName) {
      modulePath.set(
        declaration.tagName,
        `../${module.path.replace(/^src\//, '').replace(/\.ts$/, '.js')}`
      );
    }
  }
}
const componentTypePath = (_name, tagName) => modulePath.get(tagName);

generateJsxTypes(manifest, {
  outdir,
  fileName: 'jsx.d.ts',
  componentTypePath,
  stronglyTypedEvents: true,
  hideLogs: true,
});
// `ConverseActionDetail` is a global type (declared with HTMLElementEventMap), not a module export.
const jsxPath = join(outdir, 'jsx.d.ts');
writeFileSync(
  jsxPath,
  readFileSync(jsxPath, 'utf8').replaceAll(/^\s*ConverseActionDetail,\n/gm, '')
);
// React 19 reads JSX intrinsic elements from the `react` module.
writeFileSync(
  join(outdir, 'react.d.ts'),
  `// Generated. Types-only: \`import type {} from '@coveo/converse-components/react';\`
import type {CustomElements, CustomCssProperties} from './jsx.js';

declare module 'react' {
  namespace JSX {
    interface IntrinsicElements extends CustomElements {}
  }
  interface CSSProperties extends CustomCssProperties {}
}
export type {CustomElements, CustomCssProperties};
`
);

generateVuejsTypes(manifest, {
  outdir,
  fileName: 'vue.d.ts',
  componentTypePath,
  hideLogs: true,
});
// The Vue generator wraps the `@fires` type in CustomEvent<…>, while jsx-types takes it as the
// event type: the manifest says `CustomEvent<Detail>`, so unwrap the doubled wrapper here.
const vuePath = join(outdir, 'vue.d.ts');
writeFileSync(
  vuePath,
  readFileSync(vuePath, 'utf8').replaceAll(/CustomEvent<CustomEvent<(\w+)>>/g, 'CustomEvent<$1>')
);
