#!/usr/bin/env node
/**
 * Streams one Converse turn on Hermes, with no device or simulator:
 *
 * 1. Metro bundles `smoke/entry.ts` with the app's Expo config, as `expo export:embed` does for a
 *    release build.
 * 2. React Native's own `hermesc` (Hermes V1, the app's engine) compiles that bundle to bytecode.
 * 3. No Hermes V1 VM is published, so Babel lowers the bundle's classes and async functions for the
 *    last released Hermes CLI (v0.13.0), which runs it in REPL mode.
 * 4. The bundle's `fetch` prints each request; this script sends it to the mock Converse API and
 *    writes the response back through the REPL's stdin, chunk by chunk as it streams.
 *
 * The test passes when the turn completes with A2UI messages, and the session showed a
 * still-streaming turn with content before the last piece of the response reached it.
 */
import {transformFileAsync} from '@babel/core';
import {execFileSync, spawn} from 'node:child_process';
import {createHash} from 'node:crypto';
import {existsSync, mkdirSync, readFileSync, writeFileSync} from 'node:fs';
import {createServer} from 'node:net';
import {createRequire} from 'node:module';
import {dirname, join, resolve} from 'node:path';
import {createInterface} from 'node:readline';
import {fileURLToPath} from 'node:url';

const sampleDir = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const repoRoot = resolve(sampleDir, '../../..');
const buildDir = join(sampleDir, 'build');
const require = createRequire(join(sampleDir, 'package.json'));
const TIMEOUT_MS = 120_000;
// The bridge cuts each response into pieces this size, whatever the network's chunks, and waits for
// Hermes to process each one before it sends the next.
const PIECE_BYTES = 512;

// The last Hermes release with a CLI binary (https://github.com/facebook/hermes/releases/tag/v0.13.0).
const HERMES_VERSION = 'v0.13.0';
const HERMES_ARCHIVES = {
  darwin: {
    name: 'hermes-cli-darwin.tar.gz',
    sha256: 'f16b0214f7b96eccbd47766f5a3914e847a4387649b2f6b60820d309879200bd',
  },
  linux: {
    name: 'hermes-cli-linux.tar.gz',
    sha256: 'aead6eb0b8f563bb022354352eae32dad96c933330b6c1941b6db17674ca68ae',
  },
};

const log = (message) => console.log(`[hermes-smoke] ${message}`);

async function main() {
  mkdirSync(buildDir, {recursive: true});
  const hermes = await ensureHermesCli();
  const bundle = join(buildDir, 'smoke.js');
  bundleEntry(bundle);
  compileWithReactNativeHermesc(bundle);
  const legacyBundle = await lowerForHermesCli(bundle);
  const mock = await startMockServer();
  try {
    const result = await runInHermes(hermes, legacyBundle, mock.origin);
    check(result);
  } finally {
    mock.process.kill();
  }
}

async function ensureHermesCli() {
  const archive = HERMES_ARCHIVES[process.platform];
  if (!archive) {
    throw new Error(
      `No Hermes CLI build for ${process.platform}; run the smoke test on macOS or Linux.`
    );
  }
  const cacheDir = join(sampleDir, 'node_modules/.cache/hermes-cli', HERMES_VERSION);
  const binary = join(cacheDir, 'hermes');
  if (existsSync(binary)) {
    return binary;
  }
  mkdirSync(cacheDir, {recursive: true});
  const url = `https://github.com/facebook/hermes/releases/download/${HERMES_VERSION}/${archive.name}`;
  log(`Downloading ${url}`);
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Could not download the Hermes CLI: HTTP ${response.status}`);
  }
  const bytes = Buffer.from(await response.arrayBuffer());
  const digest = createHash('sha256').update(bytes).digest('hex');
  if (digest !== archive.sha256) {
    throw new Error(`The Hermes CLI archive's SHA-256 is ${digest}, expected ${archive.sha256}.`);
  }
  const archivePath = join(cacheDir, archive.name);
  writeFileSync(archivePath, bytes);
  execFileSync('tar', ['-xzf', archivePath, '-C', cacheDir]);
  return binary;
}

function bundleEntry(bundle) {
  log('Bundling smoke/entry.ts with Metro');
  execFileSync(
    join(sampleDir, 'node_modules/.bin/expo'),
    [
      'export:embed',
      '--entry-file',
      'smoke/entry.ts',
      '--platform',
      'ios',
      // A development bundle keeps the SDK's `devWarn` messages, which explain a withheld action.
      '--dev',
      'true',
      '--minify',
      'false',
      '--bundle-output',
      bundle,
      '--assets-dest',
      join(buildDir, 'assets'),
      '--config',
      'smoke/metro.config.js',
    ],
    {cwd: sampleDir, stdio: 'inherit'}
  );
}

function compileWithReactNativeHermesc(bundle) {
  const reactNativeDir = dirname(require.resolve('react-native/package.json'));
  const compilerDir = dirname(
    createRequire(join(reactNativeDir, 'package.json')).resolve('hermes-compiler/package.json')
  );
  const platformDir = {darwin: 'osx-bin', linux: 'linux64-bin', win32: 'win64-bin'}[
    process.platform
  ];
  const hermesc = join(
    compilerDir,
    'hermesc',
    platformDir,
    process.platform === 'win32' ? 'hermesc.exe' : 'hermesc'
  );
  log(`Compiling the bundle with React Native's hermesc (${hermesc})`);
  execFileSync(hermesc, ['-emit-binary', '-w', '-out', join(buildDir, 'smoke.hbc'), bundle], {
    stdio: 'inherit',
  });
}

async function lowerForHermesCli(bundle) {
  log(`Lowering classes, async functions and instanceof for the Hermes ${HERMES_VERSION} CLI`);
  const {code} = await transformFileAsync(bundle, {
    babelrc: false,
    configFile: false,
    // One line, so the REPL, which evaluates its input line by line, reads the bundle as one script.
    compact: true,
    comments: false,
    shouldPrintComment: () => false,
    sourceType: 'script',
    plugins: [
      '@babel/plugin-transform-class-static-block',
      '@babel/plugin-transform-class-properties',
      '@babel/plugin-transform-private-methods',
      '@babel/plugin-transform-classes',
      '@babel/plugin-transform-async-generator-functions',
      '@babel/plugin-transform-async-to-generator',
      // The v0.13.0 CLI ignores `Symbol.hasInstance`, which Zod 4 relies on for `instanceof`.
      '@babel/plugin-transform-instanceof',
      // Template literals are the only place a compact bundle keeps a line break.
      '@babel/plugin-transform-template-literals',
    ],
  });
  if (code.includes('\n') || code.includes('\r')) {
    throw new Error(
      'The lowered bundle still spans several lines, which the Hermes REPL would split.'
    );
  }
  const legacyBundle = join(buildDir, 'smoke.legacy.js');
  writeFileSync(legacyBundle, code);
  return legacyBundle;
}

async function startMockServer() {
  const port = await freePort();
  const server = join(repoRoot, 'packages/mock-converse-api/dist/server.js');
  if (!existsSync(server)) {
    throw new Error(
      'Build @coveo/mock-converse-api first: pnpm turbo run build --filter=@coveo/mock-converse-api'
    );
  }
  const child = spawn(process.execPath, [server], {
    env: {...process.env, PORT: String(port), NODE_ENV: 'production'},
    stdio: ['ignore', 'pipe', 'inherit'],
  });
  await new Promise((resolvePromise, reject) => {
    child.once('exit', (code) =>
      reject(new Error(`The mock Converse API exited with code ${code}.`))
    );
    child.stdout.on('data', (data) => {
      if (String(data).includes('listening')) resolvePromise();
    });
  });
  log(`Mock Converse API on port ${port}`);
  return {process: child, origin: `http://127.0.0.1:${port}`};
}

function freePort() {
  return new Promise((resolvePromise, reject) => {
    const server = createServer();
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const {port} = server.address();
      server.close(() => resolvePromise(port));
    });
  });
}

function runInHermes(hermes, bundle, mockOrigin) {
  log(`Running the bundle in the Hermes ${HERMES_VERSION} REPL`);
  const child = spawn(hermes, [], {stdio: ['pipe', 'pipe', 'pipe']});
  const requests = new Map();
  const acks = new Map();
  let nextAck = 1;
  // Whether the session showed content in a still-streaming turn: set by each `update` message.
  let streamingProgress = false;
  let progressBeforeLastPiece = false;
  let writes = Promise.resolve();
  const send = (message) => {
    writes = writes.then(
      () =>
        new Promise((resolvePromise) =>
          // Base64 holds no quote or line break, so the message reaches the bundle as data, never as code.
          child.stdin.write(
            `void __bridge.receive("${Buffer.from(JSON.stringify(message)).toString('base64')}")\n`,
            resolvePromise
          )
        )
    );
    return writes;
  };
  // The REPL drains its job queue after each line, so the ack comes once Hermes has processed
  // everything the previous messages triggered.
  const sendAndWait = async (message) => {
    const seq = nextAck++;
    const acked = new Promise((resolvePromise) => acks.set(seq, resolvePromise));
    await send(message);
    await send({type: 'ping', id: message.id, seq});
    await acked;
  };

  const forward = async ({id, url, method, headers, body}) => {
    const target = new URL(url);
    const controller = new AbortController();
    requests.set(id, controller);
    log(`${method} ${target.pathname}`);
    try {
      const response = await fetch(new URL(target.pathname + target.search, mockOrigin), {
        method,
        headers,
        body,
        signal: controller.signal,
      });
      await send({
        type: 'head',
        id,
        status: response.status,
        statusText: response.statusText,
        headers: [...response.headers],
      });
      // One piece stays held back, so the last one is known before it is sent: the session must
      // show a still-streaming turn with content before the response ends.
      let pieces = 0;
      let heldBack;
      for await (const chunk of response.body ?? []) {
        const bytes = Buffer.from(chunk);
        for (let offset = 0; offset < bytes.length; offset += PIECE_BYTES) {
          if (heldBack) {
            pieces++;
            await sendAndWait({type: 'chunk', id, bytes: heldBack.toString('base64')});
          }
          heldBack = bytes.subarray(offset, offset + PIECE_BYTES);
        }
      }
      progressBeforeLastPiece ||= streamingProgress;
      if (heldBack) {
        pieces++;
        await sendAndWait({type: 'chunk', id, bytes: heldBack.toString('base64')});
      }
      log(`Streamed ${pieces} pieces of ${PIECE_BYTES} bytes for request ${id}`);
      await send({type: 'end', id});
    } catch (error) {
      if (!controller.signal.aborted) {
        await send({type: 'error', id, message: String(error)});
      }
    } finally {
      requests.delete(id);
    }
  };

  return new Promise((resolvePromise, reject) => {
    const output = [];
    const timer = setTimeout(
      () => finish(new Error(`No result after ${TIMEOUT_MS} ms.`)),
      TIMEOUT_MS
    );
    const finish = (error, result) => {
      clearTimeout(timer);
      for (const controller of requests.values()) controller.abort();
      child.stdin.end();
      child.kill();
      if (error) {
        console.error(output.slice(-40).join('\n'));
        reject(error);
      } else {
        resolvePromise(result);
      }
    };

    child.on('exit', (code) =>
      finish(new Error(`Hermes exited with code ${code} before a result.`))
    );
    child.stderr.on('data', (data) => output.push(String(data)));
    createInterface({input: child.stdout}).on('line', (line) => {
      const start = line.indexOf('@@BRIDGE ');
      if (start === -1) {
        output.push(line);
        if (line.includes('Uncaught ')) {
          finish(new Error(`The bundle threw in Hermes: ${line.slice(line.indexOf('Uncaught '))}`));
          return;
        }
        if (process.env.HERMES_SMOKE_VERBOSE) console.log(`[hermes] ${line}`);
        return;
      }
      const message = JSON.parse(line.slice(start + '@@BRIDGE '.length));
      switch (message.type) {
        case 'fetch':
          void forward(message);
          break;
        case 'abort':
          requests.get(message.id)?.abort();
          break;
        case 'ack':
          acks.get(message.seq)?.();
          acks.delete(message.seq);
          break;
        case 'update':
          if (
            message.status === 'streaming' &&
            (message.a2uiMessageCount > 0 || message.textLength > 0)
          ) {
            streamingProgress = true;
          }
          break;
        case 'result':
          finish(undefined, {...message, progressBeforeLastPiece});
          break;
        case 'fail':
          finish(new Error(`The turn failed in Hermes: ${message.message}`));
      }
    });

    // The bundle is one line, so the REPL runs it as one script.
    child.stdin.write(readFileSync(bundle));
    child.stdin.write('\n');
  });
}

function check(result) {
  log(`Result: ${JSON.stringify({...result, text: result.text.slice(0, 120)})}`);
  const problems = [];
  if (result.status !== 'complete') problems.push(`the turn ended as "${result.status}"`);
  if (!(result.a2uiMessageCount > 0)) problems.push('the session holds no A2UI message');
  if (!result.progressBeforeLastPiece) {
    problems.push(
      'the session showed no content before the last piece of the response, so it did not stream'
    );
  }
  if (problems.length > 0) {
    throw new Error(`Smoke test failed: ${problems.join('; ')}.`);
  }
  log(
    `Passed: ${result.a2uiMessageCount} A2UI messages over ${result.updates} session updates, the first before the response ended.`
  );
}

main().catch((error) => {
  console.error(`[hermes-smoke] ${error.stack ?? error}`);
  process.exitCode = 1;
});
