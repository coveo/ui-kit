import {afterEach, beforeEach, describe, expect, it} from 'vitest';
import atomicPackage from '../../../packages/atomic/package.json';
import {serveCdnAsIs, stopServingCdnAsIs} from './serve-cdn-as-is.js';

// `deploy-local-cdn.mjs` names the folder after Atomic's version, so a major bump moves it.
const atomic = `/atomic/v${atomicPackage.version.split('.')[0]}/`;

/**
 * Gzipped bytes of the Atomic files that `atomic.esm.js` loads at startup, which every CDN page downloads. Moving
 * search box code into them must not pass for a saving in the search box budgets.
 */
const startupBudget = 12_000;

/**
 * Gzipped bytes of the Atomic files a page downloads to define each search box, on top of what `atomic.esm.js`
 * loads at startup. Every search box still loads the Stencil runtime (about 15.5 kB of it) for the legacy
 * suggestion renderer.
 */
const searchBoxBudgets = {
  'atomic-search-box': 95_000,
  'atomic-commerce-search-box': 107_000,
  'atomic-insight-search-box': 89_000,
};

/**
 * A size this far under its budget got smaller: lower the budget in the same change, so that the saving cannot be
 * lost again unnoticed.
 */
const slack = 5_000;

const gzippedSize = async (code: string) => {
  const gzipped = new Blob([code]).stream().pipeThrough(new CompressionStream('gzip'));
  return (await new Response(gzipped).arrayBuffer()).byteLength;
};

const totalGzippedSize = async (files: string[]) => {
  const sizes = await Promise.all(
    files.map(async (file) => gzippedSize(await (await fetch(file)).text()))
  );
  return sizes.reduce((total, size) => total + size, 0);
};

const atomicFilesLoadedBy = async (body: string, tagName?: string) => {
  const frame = document.createElement('iframe');
  frame.srcdoc = `<!doctype html><script type="module" src="${atomic}atomic.esm.js"></script>${body}`;
  const loaded = new Promise((resolve) => frame.addEventListener('load', resolve, {once: true}));
  document.body.append(frame);
  await loaded;
  if (tagName) {
    await frame.contentWindow!.customElements.whenDefined(tagName);
  }
  const files = frame
    .contentWindow!.performance.getEntriesByType('resource')
    .map(({name}) => new URL(name).pathname)
    .filter((path) => path.startsWith(atomic) && path.endsWith('.js'));
  frame.remove();
  return files;
};

const searchBoxSize = async (tagName: string) => {
  const startupFiles = new Set(await atomicFilesLoadedBy(''));
  // In a template, the search box gets defined without rendering, so nothing else loads.
  const files = (
    await atomicFilesLoadedBy(`<template><${tagName}></${tagName}></template>`, tagName)
  ).filter((file) => !startupFiles.has(file));
  return totalGzippedSize(files);
};

const expectWithinBudget = (name: string, size: number, budget: number) => {
  expect(size, `${name} loads ${size} bytes gzipped`).toBeLessThanOrEqual(budget);
  expect(
    size,
    `${name} loads ${size} bytes gzipped: lower its budget to lock in the saving`
  ).toBeGreaterThan(budget - slack);
};

describe('CDN search boxes', () => {
  beforeEach(async () => {
    await serveCdnAsIs();
  });

  afterEach(async () => {
    await stopServingCdnAsIs();
  });

  it(`should keep what atomic.esm.js loads at startup within its budget of ${startupBudget} bytes gzipped`, async () => {
    const size = await totalGzippedSize(await atomicFilesLoadedBy(''));

    expectWithinBudget('atomic.esm.js', size, startupBudget);
  });

  it.each(Object.entries(searchBoxBudgets))(
    'should keep %s within its budget of %i bytes gzipped',
    async (tagName, budget) => {
      expectWithinBudget(tagName, await searchBoxSize(tagName), budget);
    }
  );
});
