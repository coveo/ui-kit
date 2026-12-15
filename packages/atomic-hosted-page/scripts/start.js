import {execSync, spawn} from 'node:child_process';
import {readFileSync, writeFileSync} from 'node:fs';

// `deploy-local-cdn.mjs` names the folder after the package's version, so a major bump moves it.
// The dev pages are served as static files in CDN mode, so they read the URL from this file.
const writeCdnEntry = () => {
  const {version} = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
  const major = version.split('.')[0];
  const src = `http://localhost:3000/atomic-hosted-page/v${major}/atomic-hosted-page/atomic-hosted-page.esm.js`;
  writeFileSync(new URL('../dev/cdn-entry.json', import.meta.url), JSON.stringify({src}));
};

const startWsServer = () => {
  const wsServer = spawn('pnpm', ['exec', 'ws', '-p', '3333', '-d', 'dev'], {
    stdio: 'inherit',
    shell: true,
  });

  wsServer.on('error', (err) => {
    console.error('Failed to start the ws server:', err);
    process.exit(1);
  });
};

const startViteServer = () => {
  console.log('Starting Vite server...');
  execSync('vite serve dev --port 3333', {stdio: 'inherit'});
};

try {
  if (process.env.DEPLOYMENT_ENVIRONMENT === 'CDN') {
    writeCdnEntry();
    startWsServer();
  } else {
    startViteServer();
  }
} catch (err) {
  console.error('An error occurred:', err);
  process.exit(1);
}
