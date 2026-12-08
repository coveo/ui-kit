import {isImportDeclaration, isStringLiteral, visitEachChild, visitNode} from 'typescript';

/**
 * The browser build of coveo.analytics, which Headless has always used. The package no longer
 * has a `module` field to point at it, so the path is explicit.
 */
const resolvedAnalyticsPath = 'coveo.analytics/dist/browser.js';

/**
 * Custom transformer to replace coveo.analytics imports with the resolved ESM path.
 */
export default function analyticsTransformer(context) {
  const {factory} = context;

  function visit(node) {
    // Check if this node is an import declaration for 'coveo.analytics'
    if (
      isImportDeclaration(node) &&
      node.moduleSpecifier &&
      isStringLiteral(node.moduleSpecifier) &&
      node.moduleSpecifier.text === 'coveo.analytics'
    ) {
      console.log('Replacing coveo.analytics import with:', resolvedAnalyticsPath);
      return factory.updateImportDeclaration(
        node,
        node.modifiers,
        node.importClause,
        factory.createStringLiteral(resolvedAnalyticsPath),
        node.assertClause
      );
    }

    return visitEachChild(node, visit, context);
  }

  return (sourceFile) => visitNode(sourceFile, visit);
}
