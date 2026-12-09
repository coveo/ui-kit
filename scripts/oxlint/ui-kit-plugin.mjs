/**
 * Repository-specific oxlint rules, loaded through `jsPlugins` in
 * `.oxlintrc.json`.
 */
export default {
  meta: {name: 'ui-kit'},
  rules: {
    /**
     * The export counterpart of `typescript/no-import-type-side-effects`:
     * under `verbatimModuleSyntax`, `export {type T} from './t.js'` is emitted
     * as `export {} from './t.js'`, a runtime import that the circular-import
     * check can't see. `export type {T} from './t.js'` is erased entirely.
     */
    'no-export-type-side-effects': {
      meta: {fixable: 'code'},
      create(context) {
        return {
          ExportNamedDeclaration(node) {
            const {specifiers} = node;
            if (
              node.exportKind === 'type' ||
              !node.source ||
              specifiers.length === 0 ||
              !specifiers.every((specifier) => specifier.exportKind === 'type')
            ) {
              return;
            }
            context.report({
              node,
              message:
                'Use a top-level `export type {…} from`: inline type specifiers leave a side-effect `export {} from` behind.',
              fix: (fixer) => [
                fixer.insertTextAfterRange(
                  [node.range[0], node.range[0] + 'export'.length],
                  ' type'
                ),
                ...specifiers.map((specifier) =>
                  fixer.removeRange([specifier.range[0], specifier.local.range[0]])
                ),
              ],
            });
          },
        };
      },
    },
  },
};
