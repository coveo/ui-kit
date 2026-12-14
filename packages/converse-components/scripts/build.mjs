// Builds the package: ES modules + declarations (tsc, one file per source file so bundlers can
// drop unused components), the theme files, the custom-elements manifest, then the React and Vue
// types generated from it.
import {execFileSync} from 'node:child_process';
import {cpSync, rmSync} from 'node:fs';
import {dirname, join} from 'node:path';
import {fileURLToPath} from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const run = (cmd, args) => execFileSync(cmd, args, {cwd: root, stdio: 'inherit'});

rmSync(join(root, 'dist'), {recursive: true, force: true});
run('pnpm', ['exec', 'tsc', '-p', 'tsconfig.build.json']);
cpSync(join(root, 'src/themes'), join(root, 'dist/themes'), {recursive: true});
run('node', [join(root, 'scripts/manifest.mjs')]);
run('node', [join(root, 'scripts/framework-types.mjs')]);
