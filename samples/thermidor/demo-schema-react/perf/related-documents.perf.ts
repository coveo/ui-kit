// Related-documents prototype: measures what 10, 50 and 100 related documents cost the ProductResearchCard
// and the ComparisonTable, in the plain list and in the grouped layout. Run it with
// `pnpm perf:related-documents`; it writes `perf-results/related-documents.{json,md}`.
import {mkdirSync, writeFileSync} from 'node:fs';
import {gzipSync} from 'node:zlib';
import {expect, test, type Browser, type Page} from '@playwright/test';

const DOCUMENT_COUNTS = [10, 50, 100];
const COMPARED_PRODUCTS = [2, 3, 4];
const LAYOUTS = ['list', 'grouped'] as const;
const CPU_THROTTLING = [1, 4];
const REPETITIONS = Number(process.env.PERF_REPETITIONS ?? 5);
const RESULTS_DIR = new URL('../perf-results/', import.meta.url);

type Layout = (typeof LAYOUTS)[number];

interface Scenario {
  component: 'ProductResearchCard' | 'ComparisonTable';
  products: number;
  documentsPerProduct: number;
  prompt: string;
}

interface Commit {
  phase: string;
  actualDuration: number;
  startTime: number;
  commitTime: number;
  paintedAt?: number;
  rows?: number;
}

interface RenderSample {
  /** React render time of the related-documents subtree, summed over its commits. */
  reactRenderMs: number;
  /** From the subtree's first render start to the paint of its last commit. */
  renderToPaintMs: number;
  /** Long tasks (over 50 ms) from the prompt to the settled render. */
  longTaskCount: number;
  longTaskTotalMs: number;
  longTaskMaxMs: number;
  cumulativeLayoutShift: number;
  /** Elements the turn added to the page. */
  domElementsAdded: number;
  rows: number;
}

interface PayloadSample {
  responseBytes: number;
  stateEventBytes: number;
  stateEventGzipBytes: number;
  metadataBytes: number;
}

interface Result extends Scenario {
  layout: Layout;
  cpuThrottling: number;
  payload: PayloadSample;
  collapsed: RenderSample;
  /** Grouped layout only: opening every group at once. */
  expandAll?: RenderSample;
}

const scenarios: Scenario[] = [
  ...DOCUMENT_COUNTS.map((documents) => ({
    component: 'ProductResearchCard' as const,
    products: 1,
    documentsPerProduct: documents,
    prompt: `perf research ${documents}`,
  })),
  ...COMPARED_PRODUCTS.flatMap((products) =>
    DOCUMENT_COUNTS.map((documents) => ({
      component: 'ComparisonTable' as const,
      products,
      documentsPerProduct: documents,
      prompt: `perf compare ${products}x${documents}`,
    }))
  ),
];

// Observers start before the app, so no long task or layout shift is missed.
const OBSERVERS = () => {
  const perf = {
    longTasks: [] as {startTime: number; duration: number}[],
    shifts: [] as {startTime: number; value: number}[],
  };
  (window as unknown as {__perf: typeof perf}).__perf = perf;
  new PerformanceObserver((list) => {
    for (const entry of list.getEntries()) {
      perf.longTasks.push({startTime: entry.startTime, duration: entry.duration});
    }
  }).observe({type: 'longtask', buffered: true});
  new PerformanceObserver((list) => {
    for (const entry of list.getEntries() as unknown as {
      startTime: number;
      value: number;
      hadRecentInput: boolean;
    }[]) {
      if (!entry.hadRecentInput) {
        perf.shifts.push({startTime: entry.startTime, value: entry.value});
      }
    }
  }).observe({type: 'layout-shift', buffered: true});
};

function median(values: number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
}

function medianSample<T extends object>(samples: T[]): T {
  const keys = Object.keys(samples[0]) as (keyof T)[];
  return Object.fromEntries(
    keys.map((key) => [key, median(samples.map((sample) => sample[key] as number))])
  ) as T;
}

// The mock's own events, encoded as it streams them: the browser can't read a streamed body back.
// The mock then only suffixes surface ids and adds session keys, a few dozen bytes per turn.
const MOCK_CONVERSE = new URL(
  '../../../../packages/platform-mock-api/dist/converse/index.js',
  import.meta.url
).href;

async function payloadOf(prompt: string): Promise<PayloadSample> {
  const {converseEvents, converseSchemaResponses} = await import(MOCK_CONVERSE);
  const events = converseSchemaResponses.matchSchemaPrompt(prompt) as {data: unknown}[];
  const encoded: string[] = events.map((event) => converseEvents.encodeSSEEvent(event));
  const stateEvent = encoded.find(
    (chunk) => chunk.includes('"updateDataModel"') && chunk.includes('relatedDocuments')
  );
  if (!stateEvent) {
    throw new Error(`The answer to "${prompt}" has no related-documents state event.`);
  }
  const metadata = [...stateEvent.matchAll(/,?"metadata":\{[^}]*\}/g)].reduce(
    (sum, match) => sum + Buffer.byteLength(match[0]),
    0
  );
  return {
    responseBytes: encoded.reduce((sum, chunk) => sum + Buffer.byteLength(chunk), 0),
    stateEventBytes: Buffer.byteLength(stateEvent),
    stateEventGzipBytes: gzipSync(stateEvent).byteLength,
    metadataBytes: metadata,
  };
}

async function settledRender(
  page: Page,
  since: number,
  expectedRows: number
): Promise<RenderSample> {
  await page.waitForFunction(
    ({since, expectedRows}) => {
      const commits = (window.__relatedDocumentsCommits ?? []).filter(
        (commit) => commit.commitTime >= since
      );
      const last = commits.at(-1);
      return last?.paintedAt !== undefined && last.rows === expectedRows;
    },
    {since, expectedRows},
    {timeout: 30_000}
  );
  // Let any trailing long task end before reading the observers.
  await page.waitForTimeout(300);
  return page.evaluate((since) => {
    const elementsBefore = (window as unknown as {__elementsBefore: number}).__elementsBefore;
    const commits = (window.__relatedDocumentsCommits ?? []).filter(
      (commit) => commit.commitTime >= since
    ) as Commit[];
    const perf = (
      window as unknown as {
        __perf: {
          longTasks: {startTime: number; duration: number}[];
          shifts: {startTime: number; value: number}[];
        };
      }
    ).__perf;
    const longTasks = perf.longTasks.filter((task) => task.startTime >= since);
    return {
      reactRenderMs: commits.reduce((sum, commit) => sum + commit.actualDuration, 0),
      renderToPaintMs: commits.at(-1)!.paintedAt! - commits[0].startTime,
      longTaskCount: longTasks.length,
      longTaskTotalMs: longTasks.reduce((sum, task) => sum + task.duration, 0),
      longTaskMaxMs: Math.max(0, ...longTasks.map((task) => task.duration)),
      cumulativeLayoutShift: perf.shifts
        .filter((shift) => shift.startTime >= since)
        .reduce((sum, shift) => sum + shift.value, 0),
      domElementsAdded: document.querySelectorAll('*').length - elementsBefore,
      rows: commits.at(-1)!.rows!,
    };
  }, since);
}

async function runOnce(
  browser: Browser,
  scenario: Scenario,
  layout: Layout,
  cpuThrottling: number
): Promise<{payload: PayloadSample; collapsed: RenderSample; expandAll?: RenderSample}> {
  const context = await browser.newContext({viewport: {width: 1440, height: 900}});
  const page = await context.newPage();
  page.setDefaultTimeout(30_000);
  try {
    await page.addInitScript(OBSERVERS);
    const cdp = await context.newCDPSession(page);
    await cdp.send('Emulation.setCPUThrottlingRate', {rate: cpuThrottling});
    await page.goto(`/?relatedDocs=${layout}&maxLinks=all&profile`);
    const prompt = page.getByRole('combobox', {name: 'Prompt'}).first();
    await expect(prompt).toBeEnabled({timeout: 30_000});
    await prompt.fill(scenario.prompt);

    const totalRows = scenario.products * scenario.documentsPerProduct;
    const since = await page.evaluate(() => {
      (window as unknown as {__elementsBefore: number}).__elementsBefore =
        document.querySelectorAll('*').length;
      return performance.now();
    });
    // Enter can race the query suggestions the prompt opens; the Submit button doesn't.
    const submit = page.getByRole('button', {name: 'Submit'});
    await expect(submit).toBeEnabled();
    await submit.click();
    const payload = await payloadOf(scenario.prompt);

    const collapsed = await settledRender(page, since, layout === 'list' ? totalRows : 0);
    if (layout === 'list') {
      return {payload, collapsed};
    }

    const expandSince = await page.evaluate(() => {
      (window as unknown as {__elementsBefore: number}).__elementsBefore =
        document.querySelectorAll('*').length;
      return performance.now();
    });
    await page.evaluate(() => {
      for (const group of document.querySelectorAll('details')) {
        group.open = true;
      }
    });
    const expandAll = await settledRender(page, expandSince, totalRows);
    return {payload, collapsed, expandAll};
  } finally {
    await context.close();
  }
}

function formatBytes(bytes: number): string {
  return bytes >= 1024 ? `${(bytes / 1024).toFixed(1)} kB` : `${bytes} B`;
}

function ms(value: number): string {
  return value.toFixed(1);
}

function renderMarkdown(results: Result[]): string {
  const label = (result: Result) =>
    result.component === 'ProductResearchCard'
      ? `Research card, ${result.documentsPerProduct} docs`
      : `Comparison ${result.products} × ${result.documentsPerProduct} docs`;

  const payloadRows = results
    .filter((result) => result.layout === 'list' && result.cpuThrottling === 1)
    .map(
      (result) =>
        `| ${label(result)} | ${result.products * result.documentsPerProduct} | ${formatBytes(result.payload.stateEventBytes)} | ${formatBytes(result.payload.stateEventGzipBytes)} | ${formatBytes(result.payload.metadataBytes)} | ${formatBytes(result.payload.responseBytes)} |`
    );

  const renderRows = results.map((result) => {
    const sample = result.collapsed;
    const expand = result.expandAll
      ? `${ms(result.expandAll.reactRenderMs)} / ${ms(result.expandAll.renderToPaintMs)}`
      : '—';
    return `| ${label(result)} | ${result.layout} | ${result.cpuThrottling}× | ${ms(sample.reactRenderMs)} | ${ms(sample.renderToPaintMs)} | ${sample.longTaskCount} / ${ms(sample.longTaskMaxMs)} | ${sample.cumulativeLayoutShift.toFixed(3)} | ${sample.domElementsAdded} | ${expand} |`;
  });

  return [
    '# Related documents prototype: measurements',
    '',
    `Medians of ${REPETITIONS} runs, Chromium, 1440×900, production build with React's profiling build.`,
    '',
    '## Payload (the related-documents state event)',
    '',
    '| Scenario | Documents | State event | State event (gzip) | of which `metadata` | Whole turn response |',
    '| --- | --- | --- | --- | --- | --- |',
    ...payloadRows,
    '',
    '## Render',
    '',
    'React render: Profiler `actualDuration` of the related-documents subtree. Render to paint: from that subtree starting to render to the paint of its last commit. Long tasks: count / longest, in ms, from the prompt to the settled render. Expand all (grouped only): React render / render to paint, in ms, when every group opens at once.',
    '',
    '| Scenario | Layout | CPU | React render (ms) | Render to paint (ms) | Long tasks | CLS | DOM elements added | Expand all (ms) |',
    '| --- | --- | --- | --- | --- | --- | --- | --- | --- |',
    ...renderRows,
    '',
  ].join('\n');
}

test('related documents: payload and render cost', async ({browser}) => {
  test.setTimeout(2 * 60 * 60_000);
  const results: Result[] = [];
  for (const scenario of scenarios) {
    for (const layout of LAYOUTS) {
      for (const cpuThrottling of CPU_THROTTLING) {
        const runs = [];
        for (let repetition = 0; repetition < REPETITIONS; repetition += 1) {
          runs.push(await runOnce(browser, scenario, layout, cpuThrottling));
        }
        const result: Result = {
          ...scenario,
          layout,
          cpuThrottling,
          payload: runs[0].payload,
          collapsed: medianSample(runs.map((run) => run.collapsed)),
          ...(layout === 'grouped'
            ? {expandAll: medianSample(runs.map((run) => run.expandAll!))}
            : {}),
        };
        results.push(result);
        process.stderr.write(
          `${scenario.prompt} [${layout}, ${cpuThrottling}x]: render ${ms(result.collapsed.reactRenderMs)} ms, paint ${ms(result.collapsed.renderToPaintMs)} ms\n`
        );
      }
    }
  }
  mkdirSync(RESULTS_DIR, {recursive: true});
  writeFileSync(new URL('related-documents.json', RESULTS_DIR), JSON.stringify(results, null, 2));
  writeFileSync(new URL('related-documents.md', RESULTS_DIR), renderMarkdown(results));
});
