import {existsSync, readdirSync, readFileSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

/**
 * Lists the Lit components that generate-lit-exports.mjs writes barrels and entry points for. It
 * lives apart from that script, which writes files as soon as it runs, so that tests can import it.
 */

export const directories = ['commerce', 'common', 'search', 'insight', 'ipx', 'recommendations'];

export const baseComponentsDir = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '../src/components'
);

function isLitComponent(filePath) {
  if (!existsSync(filePath)) {
    return false;
  }
  const content = readFileSync(filePath, 'utf-8');
  return content.includes('LitElement');
}

export function toPascalCase(name) {
  return name
    .split('-')
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join('');
}

/**
 * Lists the Lit components of each use-case folder, as `{dir, component}` pairs.
 */
export function listLitComponents() {
  return directories.flatMap((dir) => {
    const componentsDir = path.join(baseComponentsDir, dir);
    return readdirSync(componentsDir, {withFileTypes: true})
      .filter((file) => {
        const componentPath = path.join(componentsDir, file.name, `${file.name}.ts`);
        return file.isDirectory() && existsSync(componentPath) && isLitComponent(componentPath);
      })
      .map((file) => file.name)
      .sort()
      .map((component) => ({dir, component}));
  });
}

export function entryPointSource(dir, component) {
  return `// Auto-generated file\nexport {${toPascalCase(component)}} from '../components/${dir}/${component}/${component}.js';\n`;
}
