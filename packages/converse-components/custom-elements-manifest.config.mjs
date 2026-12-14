// Custom Elements Manifest for @coveo/converse-components (run by scripts/manifest.mjs).
// Two small plugins on top of the Lit analyzer:
//  - `@dataPart name - description` → `dataParts` on the declaration: the light-DOM styling hooks
//    (`[data-part="name"]`), the counterpart of `cssParts` for shadow DOM.
//  - `@cssprop [--name=default]` → also fills `syntax`/`default` (analyzer 0.11 never does).
function converseJsdocPlugin() {
  return {
    name: 'converse-jsdoc',
    analyzePhase({ts, node, moduleDoc}) {
      if (!ts.isClassDeclaration(node) || !node.name) return;
      const declaration = moduleDoc.declarations?.find((d) => d.name === node.name.getText());
      if (!declaration) return;
      const dataParts = [];
      for (const doc of node.jsDoc ?? []) {
        for (const tag of doc.tags ?? []) {
          if (tag.tagName.getText() !== 'dataPart') continue;
          const text =
            typeof tag.comment === 'string'
              ? tag.comment
              : (tag.comment ?? []).map((c) => c.text).join('');
          const match = /^([\w-]+)\s*-?\s*(.*)$/s.exec(text.trim());
          if (match) dataParts.push({name: match[1], description: match[2].trim()});
        }
      }
      if (dataParts.length) declaration.dataParts = dataParts;
    },
    packageLinkPhase({customElementsManifest}) {
      for (const module of customElementsManifest.modules) {
        for (const declaration of module.declarations ?? []) {
          for (const property of declaration.cssProperties ?? []) {
            property.syntax ??= property.name.includes('color') ? '<color>' : undefined;
          }
        }
      }
    },
  };
}

export default {
  globs: ['src/**/*.ts'],
  exclude: ['src/**/*.test.ts', 'src/test/**', 'src/dev-mode/**'],
  outdir: 'dist',
  litelement: true,
  plugins: [converseJsdocPlugin()],
};
