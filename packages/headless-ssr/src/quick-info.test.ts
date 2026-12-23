import {dirname, join} from 'node:path';
import {fileURLToPath} from 'node:url';
import ts from 'typescript';
import {describe, expect, it} from 'vitest';

const packageRoot = join(dirname(fileURLToPath(import.meta.url)), '..');

/**
 * Returns what an editor shows when hovering each declared name of a source file, as the TypeScript
 * language service computes it, on one line. The source file is read as if it sat in `directory`,
 * relative to the package root, so that its relative imports resolve.
 */
function getQuickInfo(directory: string, source: string, names: string[]): Record<string, string> {
  // The type-test config maps `@coveo/headless` to its sources, as the tests do.
  const {config} = ts.readConfigFile(join(packageRoot, 'tsconfig.typecheck.json'), ts.sys.readFile);
  const {options} = ts.parseJsonConfigFileContent(config, ts.sys, packageRoot);
  const fileName = join(packageRoot, directory, 'quick-info-fixture.ts').replaceAll('\\', '/');
  const readFile = (path: string) => (path === fileName ? source : ts.sys.readFile(path));
  const service = ts.createLanguageService(
    {
      getScriptFileNames: () => [fileName],
      getScriptVersion: () => '1',
      getScriptSnapshot: (path) => {
        const text = readFile(path);
        return text === undefined ? undefined : ts.ScriptSnapshot.fromString(text);
      },
      getCurrentDirectory: () => packageRoot,
      getCompilationSettings: () => options,
      getDefaultLibFileName: ts.getDefaultLibFilePath,
      fileExists: (path) => path === fileName || ts.sys.fileExists(path),
      readFile,
      readDirectory: ts.sys.readDirectory,
      directoryExists: ts.sys.directoryExists,
      getDirectories: ts.sys.getDirectories,
    },
    ts.createDocumentRegistry()
  );

  return Object.fromEntries(
    names.map((name) => {
      const declaration = new RegExp(`\\b(?:const|type) ${name}\\b`).exec(source);
      if (!declaration) {
        throw new Error(`No declaration of ${name} in the source.`);
      }
      const position = declaration.index + declaration[0].length - name.length;
      const info = service.getQuickInfoAtPosition(fileName, position);
      return [name, ts.displayPartsToString(info?.displayParts).replace(/\s+/g, ' ')];
    })
  );
}

describe('the states of a commerce engine definition, as editors show them', () => {
  const quickInfo = getQuickInfo(
    'src',
    `
    import {
      defineCommerceEngine,
      defineProductList,
      getSampleCommerceEngineConfiguration,
      type InferHydratedState,
      type InferStaticState,
      type NavigatorContext,
    } from './commerce.index.js';

    declare const configuration: Awaited<ReturnType<typeof getSampleCommerceEngineConfiguration>>;

    const {listingEngineDefinition} = defineCommerceEngine({
      configuration,
      controllers: {productList: defineProductList()},
    });
    type ListingStaticState = InferStaticState<typeof listingEngineDefinition>;
    type ListingHydratedState = InferHydratedState<typeof listingEngineDefinition>;

    export async function render(
      navigatorContext: NavigatorContext,
      props: {staticState: InferStaticState<typeof listingEngineDefinition>}
    ) {
      const staticState = await listingEngineDefinition.fetchStaticState({
        navigatorContext,
        context: {language: 'en', country: 'US', currency: 'USD', view: {url: 'https://example.com'}},
      });
      const hydratedState = await listingEngineDefinition.hydrateStaticState(staticState);
      const fromProps = props.staticState;
      return {staticState, hydratedState, fromProps};
    }
    `,
    ['staticState', 'hydratedState', 'fromProps', 'ListingStaticState', 'ListingHydratedState']
  );
  const controllers = '{ productList: ProductListDefinition; }';

  it('should name the static state after the controllers and the kind of page', () => {
    expect(quickInfo.staticState).toBe(
      `const staticState: CommerceStaticState<${controllers}, SolutionType.listing>`
    );
    expect(quickInfo.fromProps).toBe(
      `const fromProps: CommerceStaticState<${controllers}, SolutionType.listing>`
    );
    expect(quickInfo.ListingStaticState).toBe(
      `type ListingStaticState = CommerceStaticState<${controllers}, SolutionType.listing>`
    );
  });

  it('should name the hydrated state after the controllers and the kind of page', () => {
    expect(quickInfo.hydratedState).toBe(
      `const hydratedState: CommerceHydratedState<${controllers}, SolutionType.listing>`
    );
    expect(quickInfo.ListingHydratedState).toBe(
      `type ListingHydratedState = CommerceHydratedState<${controllers}, SolutionType.listing>`
    );
  });
});

describe('the states of a search engine definition, as editors show them', () => {
  const quickInfo = getQuickInfo(
    'src',
    `
    import {
      defineResultList,
      defineSearchBox,
      defineSearchEngine,
      getSampleSearchEngineConfiguration,
      type InferHydratedState,
      type InferStaticState,
      type NavigatorContext,
    } from './index.js';

    declare const configuration: Awaited<ReturnType<typeof getSampleSearchEngineConfiguration>>;

    const {searchEngineDefinition} = defineSearchEngine({
      configuration,
      controllers: {searchBox: defineSearchBox(), resultList: defineResultList()},
    });
    type StaticState = InferStaticState<typeof searchEngineDefinition>;
    type HydratedState = InferHydratedState<typeof searchEngineDefinition>;

    export async function render(navigatorContext: NavigatorContext) {
      const staticState = await searchEngineDefinition.fetchStaticState({navigatorContext});
      const hydratedState = await searchEngineDefinition.hydrateStaticState(staticState);
      return {staticState, hydratedState};
    }
    `,
    ['staticState', 'hydratedState', 'StaticState', 'HydratedState']
  );
  const controllers = '{ searchBox: SearchBoxDefinition; resultList: ResultListDefinition; }';

  it('should name the static state after the controllers of the definition', () => {
    expect(quickInfo.staticState).toBe(`const staticState: SearchStaticState<${controllers}>`);
    expect(quickInfo.StaticState).toBe(`type StaticState = SearchStaticState<${controllers}>`);
  });

  it('should name the hydrated state after the controllers of the definition', () => {
    expect(quickInfo.hydratedState).toBe(
      `const hydratedState: SearchHydratedState<${controllers}>`
    );
    expect(quickInfo.HydratedState).toBe(
      `type HydratedState = SearchHydratedState<${controllers}>`
    );
  });
});
