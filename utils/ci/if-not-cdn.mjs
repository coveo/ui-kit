#!/usr/bin/env node
import {execSync} from 'node:child_process';

if (!process.env.INIT_CWD) {
  throw new Error('Should be called using pnpm run');
}
process.chdir(process.env.INIT_CWD);

const args = process.argv.slice(2);
if (args.length !== 1) {
  throw new Error(
    `Expected one quoted command, as in: pnpm --filter @coveo/ci if-not-cdn "vite build". Got: ${JSON.stringify(args)}`
  );
}

if (process.env.DEPLOYMENT_ENVIRONMENT !== 'CDN') {
  execSync(args[0], {stdio: 'inherit'});
}
