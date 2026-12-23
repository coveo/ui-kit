import {readdirSync, readFileSync, writeFileSync} from 'node:fs';
import {join, relative} from 'node:path';

const projectRoot = join(import.meta.dirname, '..', '..');
const fix = process.argv.includes('--fix');

const {sourceApiVersion} = JSON.parse(
  readFileSync(join(projectRoot, 'sfdx-project.json'), 'utf8')
);
const apiVersionTag = /<apiVersion>([^<]*)<\/apiVersion>/;

const metaFiles = readdirSync(join(projectRoot, 'force-app'), {
  recursive: true,
})
  .filter((path) => path.endsWith('.js-meta.xml'))
  .map((path) => join(projectRoot, 'force-app', path));

const mismatches = [];
for (const file of metaFiles) {
  const content = readFileSync(file, 'utf8');
  const apiVersion = content.match(apiVersionTag)?.[1];
  if (apiVersion === sourceApiVersion) {
    continue;
  }
  if (fix && apiVersion) {
    writeFileSync(
      file,
      content.replace(
        apiVersionTag,
        `<apiVersion>${sourceApiVersion}</apiVersion>`
      )
    );
    continue;
  }
  mismatches.push({file: relative(projectRoot, file), apiVersion});
}

if (mismatches.length) {
  console.error(
    `These LWC bundles must set <apiVersion>${sourceApiVersion}</apiVersion>, the sourceApiVersion in sfdx-project.json:`
  );
  for (const {file, apiVersion} of mismatches) {
    console.error(`  ${file}: ${apiVersion ?? 'no <apiVersion>'}`);
  }
  console.error('Run `pnpm run lint:fix` to align them.');
  process.exit(1);
}
