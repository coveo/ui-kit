import {execFileSync} from 'node:child_process';
import {existsSync, readdirSync, readFileSync} from 'node:fs';
import {dirname, join, matchesGlob} from 'node:path';
import {fileURLToPath} from 'node:url';
import ts from 'typescript';
import {describe, expect, it} from 'vitest';
import {entryPointSource, listLitComponents, toPascalCase} from './lit-components.mjs';

const packageRoot = fileURLToPath(new URL('..', import.meta.url));
const manifest = JSON.parse(readFileSync(join(packageRoot, 'package.json'), 'utf8'));
const isSideEffectful = (file) => manifest.sideEffects.some((glob) => matchesGlob(file, glob));

function registeredTags(directory) {
  return readdirSync(directory, {withFileTypes: true, recursive: true})
    .filter(
      (file) =>
        file.isFile() && file.name.endsWith('.ts') && !/\.(spec|stories|e2e)\.ts$/.test(file.name)
    )
    .flatMap((file) => [
      ...readFileSync(join(file.parentPath, file.name), 'utf8').matchAll(
        /@customElement\(\s*['"](atomic-[a-z0-9-]+)['"]/g
      ),
    ])
    .map((match) => match[1]);
}

/**
 * Lists the names a built module exports, following its `export * from` re-exports.
 *
 * @param {string} file A `.js` module or a `.d.ts` declaration file.
 * @returns {string[]}
 */
function exportedNames(file) {
  const source = ts.createSourceFile(file, readFileSync(file, 'utf8'), ts.ScriptTarget.Latest);
  return source.statements.flatMap((statement) => {
    if (ts.isExportDeclaration(statement)) {
      if (statement.exportClause && ts.isNamedExports(statement.exportClause)) {
        return statement.exportClause.elements.map(({name}) => name.text);
      }
      const target = statement.moduleSpecifier.text;
      return statement.exportClause
        ? [statement.exportClause.name.text]
        : exportedNames(
            join(dirname(file), file.endsWith('.d.ts') ? target.replace(/\.js$/, '.d.ts') : target)
          );
    }
    const isExported =
      ts.canHaveModifiers(statement) &&
      ts.getModifiers(statement)?.some(({kind}) => kind === ts.SyntaxKind.ExportKeyword);
    if (!isExported) {
      return [];
    }
    if (ts.isVariableStatement(statement)) {
      return statement.declarationList.declarations.map(({name}) => name.getText(source));
    }
    return statement.name ? [statement.name.text] : [];
  });
}

describe('package entry points', () => {
  it('should map each per-component entry point to its generated re-export', () => {
    expect(manifest.exports['./components/*']).toEqual({
      types: './dist/types/entry-points/*.d.ts',
      default: './dist/esm/entry-points/*.js',
    });
  });

  it('should keep the entry point of every component class', () => {
    expect(manifest.exports['./components']).toEqual({
      types: './dist/types/components/index.d.ts',
      default: './dist/esm/components/index.js',
    });
  });

  it('should declare the per-component entry points as side-effectful', () => {
    expect(isSideEffectful('./dist/esm/entry-points/atomic-facet.js')).toBe(true);
  });

  it('should keep the component modules side-effectful', () => {
    expect(isSideEffectful('./dist/esm/components/search/atomic-facet/atomic-facet.js')).toBe(true);
  });

  it('should keep the modules behind the component barrels out of exports and sideEffects', () => {
    expect(isSideEffectful('./dist/esm/barrel/atomic-facet.js')).toBe(false);
    expect(JSON.stringify(manifest.exports)).not.toContain('/barrel/');
  });

  it('should generate an entry point for every registered element', () => {
    const generated = listLitComponents().map(({component}) => component);

    expect(generated.sort()).toEqual(registeredTags(join(packageRoot, 'src/components')).sort());
  });

  it('should list the components in the same order whatever the locale', () => {
    const listIn = (locale) =>
      execFileSync(
        process.execPath,
        [
          '--input-type=module',
          '--eval',
          "import {listLitComponents} from './scripts/lit-components.mjs'; console.log(JSON.stringify(listLitComponents()));",
        ],
        {cwd: packageRoot, encoding: 'utf8', env: {...process.env, LC_ALL: locale}}
      );

    expect(listIn('cs_CZ.UTF-8')).toEqual(listIn('en_US.UTF-8'));
  });

  it('should point each entry point at an existing component module', () => {
    const missing = listLitComponents()
      .map(({dir, component}) => ({
        component,
        target: entryPointSource(dir, component).match(/from '\.\.\/(.+)\.js'/)[1],
      }))
      .filter(({target}) => !existsSync(join(packageRoot, 'src', `${target}.ts`)));

    expect(missing).toEqual([]);
  });

  describe('in the npm build', () => {
    const components = listLitComponents().map(({component}) => component);

    it('should resolve every entry point to a built module', () => {
      const unresolved = components.filter((component) => {
        const file = fileURLToPath(import.meta.resolve(`@coveo/atomic/components/${component}`));
        return (
          file !== join(packageRoot, 'dist/esm/entry-points', `${component}.js`) ||
          !existsSync(file)
        );
      });

      expect(
        unresolved,
        'These entry points have no built module. Run `pnpm run build:lit` first'
      ).toEqual([]);
    });

    it('should resolve the types of every entry point to a declaration file', () => {
      const unresolved = components.filter((component) => {
        const {resolvedModule} = ts.resolveModuleName(
          `@coveo/atomic/components/${component}`,
          join(packageRoot, 'consumer.ts'),
          {module: ts.ModuleKind.ESNext, moduleResolution: ts.ModuleResolutionKind.Bundler},
          ts.sys
        );
        return (
          resolvedModule?.resolvedFileName !==
          join(packageRoot, 'dist/types/entry-points', `${component}.d.ts`)
        );
      });

      expect(unresolved).toEqual([]);
    });

    it('should export only the component class from each entry point and its declaration file', () => {
      const unexpected = components.flatMap((component) =>
        [`dist/esm/entry-points/${component}.js`, `dist/types/entry-points/${component}.d.ts`]
          .map((file) => {
            const absolute = join(packageRoot, file);
            return {
              file,
              names: existsSync(absolute) ? [...new Set(exportedNames(absolute))] : ['(missing)'],
            };
          })
          .filter(({names}) => names.join() !== toPascalCase(component))
          .map(({file, names}) => `${file}: ${names.join(', ')}`)
      );

      expect(unexpected).toEqual([]);
    });
  });
});
