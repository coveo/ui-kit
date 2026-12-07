/**
 * Generates Backstage catalog-info.yaml files from package.json + catalog-info.config.yaml.
 *
 * For each package that contains a `catalog-info.config.yaml`, this script
 * produces a `catalog-info.yaml` file in the package directory.
 *
 * It also generates:
 * - catalog-info.ui-kit.yaml (the System entity, from root catalog-info.ui-kit.config.yaml)
 * - catalog-info.yaml (the Location entity that references all component files)
 *
 * Usage:
 *   node scripts/generate/catalog-info.mjs
 */

import {readFileSync, writeFileSync, existsSync} from 'node:fs';
import {resolve, relative} from 'node:path';
import {fileURLToPath} from 'node:url';
import {getAllPackageDirs, getPackageManifestFromPackagePath} from '../packages.mjs';

const rootDir = resolve(fileURLToPath(import.meta.url), '..', '..', '..');
const packagesDir = resolve(rootDir, 'packages');

/**
 * Parses a flat YAML file (key: value pairs only, no nesting).
 * @param {string} filePath
 * @returns {Record<string, string>}
 */
function parseSimpleYaml(filePath) {
  const content = readFileSync(filePath, 'utf-8');
  const result = {};
  for (const line of content.split('\n')) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const colonIndex = trimmed.indexOf(':');
    if (colonIndex === -1) continue;
    const key = trimmed.slice(0, colonIndex).trim();
    const value = trimmed.slice(colonIndex + 1).trim();
    result[key] = value;
  }
  return result;
}

/**
 * Strips the npm scope from a package name.
 * @param {string} name
 * @returns {string}
 */
function getComponentName(name) {
  return name.replace(/^@[^/]+\//, '');
}

function isPublicPackage(manifest) {
  return manifest.private !== true;
}

/**
 * Formats a scalar YAML value with appropriate quoting.
 * @param {string} value
 * @returns {string}
 */
function formatScalar(value) {
  if (value.startsWith('@')) {
    return `'${value}'`;
  }
  return value;
}

/**
 * Serializes a YAML document from a structured object.
 * @param {object} doc
 * @returns {string}
 */
function toYaml(doc) {
  const lines = [];

  function write(obj, indent = 0) {
    const prefix = ' '.repeat(indent);
    for (const [key, value] of Object.entries(obj)) {
      if (value === undefined || value === null) {
        continue;
      }
      if (Array.isArray(value)) {
        lines.push(`${prefix}${key}:`);
        for (const item of value) {
          if (typeof item === 'object') {
            const [first, ...rest] = Object.entries(item);
            lines.push(`${prefix}  - ${first[0]}: ${formatScalar(String(first[1]))}`);
            for (const [itemKey, itemValue] of rest) {
              lines.push(`${prefix}    ${itemKey}: ${formatScalar(String(itemValue))}`);
            }
          } else {
            lines.push(`${prefix}  - ${item}`);
          }
        }
      } else if (typeof value === 'object') {
        lines.push(`${prefix}${key}:`);
        write(value, indent + 2);
      } else {
        const strValue = String(value);
        const quoted = formatScalar(strValue);
        lines.push(`${prefix}${key}: ${quoted}`);
      }
    }
  }

  write(doc);
  return lines.join('\n') + '\n';
}

/**
 * Builds the Backstage `metadata.links` of a package.
 * @param {object} manifest - parsed package.json
 * @returns {{url: string, title: string}[]}
 */
function getComponentLinks(manifest) {
  const links = [
    {
      url: `https://www.npmjs.com/package/${manifest.name}`,
      title: 'npm package',
    },
  ];
  if (manifest.homepage?.startsWith('https://docs.coveo.com/')) {
    links.push({url: manifest.homepage, title: 'Documentation'});
  }
  return links;
}

/**
 * Generates a catalog-info.yaml for a single package.
 * @param {object} manifest - parsed package.json
 * @param {Record<string, string>} config - parsed catalog-info.config.yaml
 * @param {{dependsOn: string[]}} relations
 * @returns {string}
 */
function generateComponentYaml(manifest, config, relations) {
  const componentName = getComponentName(manifest.name);

  const doc = {
    apiVersion: 'backstage.io/v1alpha1',
    kind: 'Component',
    metadata: {
      name: componentName,
      title: manifest.name,
      description: manifest.description.trim(),
      links: getComponentLinks(manifest),
    },
    spec: {
      type: config.type || 'library',
      lifecycle: config.lifecycle || 'production',
      owner: config.owner || 'group:default/dxui',
      system: 'ui-kit',
    },
  };

  if (relations.dependsOn.length) {
    doc.spec.dependsOn = [...relations.dependsOn].sort();
  }
  return toYaml(doc);
}

/**
 * Generates the root Location catalog-info.yaml.
 * @param {string[]} targetPaths
 * @returns {string}
 */
function generateLocationYaml(targetPaths) {
  const doc = {
    apiVersion: 'backstage.io/v1alpha1',
    kind: 'Location',
    metadata: {
      name: 'ui-kit-catalog',
    },
    spec: {
      type: 'url',
      targets: targetPaths,
    },
  };

  return toYaml(doc);
}

/**
 * Generates the System catalog-info.ui-kit.yaml.
 * @param {object} rootManifest - parsed root package.json
 * @param {Record<string, string>} config - parsed catalog-info.ui-kit.config.yaml
 * @returns {string}
 */
function generateSystemYaml(rootManifest, config) {
  const doc = {
    apiVersion: 'backstage.io/v1alpha1',
    kind: 'System',
    metadata: {
      name: rootManifest.name,
      title: rootManifest.name
        .split('-')
        .map((w) => (w.length <= 2 ? w.toUpperCase() : w.charAt(0).toUpperCase() + w.slice(1)))
        .join(' '),
      description: rootManifest.description,
    },
    spec: {
      owner: config.owner || 'group:default/dxui',
    },
  };

  return toYaml(doc);
}

/**
 * Extracts workspace dependency names from dependencies + peerDependencies.
 * @param {object} manifest
 * @param {Set<string>} catalogComponents
 * @returns {string[]}
 */
function getWorkspaceDependsOn(manifest, catalogComponents) {
  const deps = {...manifest.dependencies, ...manifest.peerDependencies};
  const result = [];
  for (const [name, version] of Object.entries(deps)) {
    if (version.startsWith('workspace:')) {
      const componentName = getComponentName(name);
      if (catalogComponents.has(componentName)) {
        result.push(`component:${componentName}`);
      }
    }
  }
  return result;
}

function main() {
  const packageDirs = getAllPackageDirs(rootDir);
  const exampleConfigPath = resolve(packagesDir, 'headless', 'catalog-info.config.yaml');
  const exampleConfigRelativePath = relative(rootDir, exampleConfigPath);
  const exampleConfig = readFileSync(exampleConfigPath, 'utf-8').trimEnd();

  /** @type {Map<string, {manifest: object, config: Record<string, string>}>} */
  const catalogPackages = new Map();
  const missingPublicConfigs = [];

  for (const dir of packageDirs) {
    const packagePath = resolve(packagesDir, dir);
    const manifest = getPackageManifestFromPackagePath(packagePath);
    const configPath = resolve(packagePath, 'catalog-info.config.yaml');

    if (!existsSync(configPath)) {
      if (isPublicPackage(manifest)) {
        missingPublicConfigs.push(dir);
      }
      continue;
    }

    const config = parseSimpleYaml(configPath);
    catalogPackages.set(dir, {manifest, config});
  }

  if (missingPublicConfigs.length) {
    const missingConfigs = missingPublicConfigs.map((dir) => `- ${dir}`).join('\n');
    const errorMessage = [
      'Packages missing catalog-info.config.yaml files:',
      missingConfigs,
      '',
      'Create a catalog-info.config.yaml in each listed package.',
      `For example, use the contents of ${exampleConfigRelativePath}:`,
      '',
      exampleConfig,
      '',
    ].join('\n');
    console.error(errorMessage);

    throw new Error('Some packages are missing catalog-info.config.yaml files');
  }

  const catalogComponents = new Set(
    [...catalogPackages.values()].map((p) => getComponentName(p.manifest.name))
  );

  /** @type {Map<string, string[]>} */
  const dependsOnMap = new Map();

  for (const [, {manifest}] of catalogPackages) {
    const componentName = getComponentName(manifest.name);
    const dependsOn = getWorkspaceDependsOn(manifest, catalogComponents);
    dependsOnMap.set(componentName, dependsOn);
  }

  const targets = ['./catalog-info.ui-kit.yaml'];
  let generated = 0;

  for (const [dir, {manifest, config}] of catalogPackages) {
    const componentName = getComponentName(manifest.name);
    const relations = {
      dependsOn: dependsOnMap.get(componentName) || [],
    };

    const yaml = generateComponentYaml(manifest, config, relations);
    const outputPath = resolve(packagesDir, dir, 'catalog-info.yaml');
    writeFileSync(outputPath, yaml);

    const relativePath = `./${relative(rootDir, outputPath)}`;
    targets.push(relativePath);
    generated++;

    console.log(`Generated: ${relativePath}`);
  }

  const rootManifest = JSON.parse(readFileSync(resolve(rootDir, 'package.json'), 'utf-8'));
  const rootConfigPath = resolve(rootDir, 'catalog-info.ui-kit.config.yaml');
  const rootConfig = existsSync(rootConfigPath) ? parseSimpleYaml(rootConfigPath) : {};

  const systemYaml = generateSystemYaml(rootManifest, rootConfig);
  writeFileSync(resolve(rootDir, 'catalog-info.ui-kit.yaml'), systemYaml);
  console.log('Generated: ./catalog-info.ui-kit.yaml');

  const locationYaml = generateLocationYaml(targets.sort());
  writeFileSync(resolve(rootDir, 'catalog-info.yaml'), locationYaml);
  console.log('Generated: ./catalog-info.yaml');

  console.log(`\nDone. Generated ${generated} component files + 2 root files.`);
}

main();
