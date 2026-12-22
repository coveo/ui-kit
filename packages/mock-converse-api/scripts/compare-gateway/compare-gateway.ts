/**
 * Sends the same scenario to the mock and to a local Agent Gateway, and reports where the actions
 * they announce differ. Exits 0 when only the differences of `known-differences.json` remain, and 1
 * otherwise. See the package README for how to run it.
 */

import {readFileSync} from 'node:fs';
import {randomUUID} from 'node:crypto';
import {CONVERSE_CATALOG_ID} from '@coveo/converse-schema';
import {
  collectAnnouncements,
  collectSurfaces,
  compareAnnouncements,
  parseSse,
  sessionKeysOf,
  sortDifferences,
  type Announcement,
  type KnownDifference,
  type SortedDifference,
} from './announcements.ts';

const CONVERSE_PATH = '/api/preview/organizations/{org}/agents/commerce/agui/converse';
// The mock answers an unknown prompt with its search fallback, and the gateway runs a search for it
// without an agent. A prompt that produces a NextActionsBar depends on the LLM, so none is sent.
const SEARCH_PROMPT = 'kayak';
const REQUEST_TIMEOUT_MS = 120_000;
// Agent Gateway refuses a blank `context.view.url`.
const VIEW_URL = 'https://example.com/';

interface Config {
  mockUrl: string;
  gatewayUrl: string;
  organizationId: string;
  accessToken: string;
  agentConfigurationId: string;
  trackingId: string;
  language: string;
  country: string;
  currency: string;
}

interface SessionKeys {
  conversationSessionId: string;
  conversationToken: string;
}

type Side = 'mock' | 'gateway';

interface Step {
  name: string;
  request: {message: string | null; action: Record<string, unknown> | null};
}

const STEPS: Step[] = [
  {
    name: 'initialize',
    request: {
      message: null,
      action: {name: 'initialize', timestamp: new Date().toISOString(), context: {}},
    },
  },
  {name: `prompt "${SEARCH_PROMPT}"`, request: {message: SEARCH_PROMPT, action: null}},
];

function readConfig(): Config {
  const env = (name: string) =>
    process.env[`COVEO_${name}`]?.trim() || process.env[`VITE_COVEO_${name}`]?.trim() || '';
  const required = (name: string) => {
    const value = env(name);
    if (!value) {
      throw new Error(`Set COVEO_${name}, or VITE_COVEO_${name} as the demo's env file does.`);
    }
    return value;
  };
  return {
    mockUrl: (process.env.MOCK_URL?.trim() || 'http://localhost:3456/schema').replace(/\/+$/, ''),
    gatewayUrl: (process.env.GATEWAY_URL?.trim() || 'http://127.0.0.1:8990').replace(/\/+$/, ''),
    organizationId: required('ORGANIZATION_ID'),
    accessToken: required('ACCESS_TOKEN'),
    agentConfigurationId: required('AGENT_CONFIGURATION_ID'),
    trackingId: required('TRACKING_ID'),
    language: env('LANGUAGE') || 'en',
    country: env('COUNTRY') || 'US',
    currency: env('CURRENCY') || 'USD',
  };
}

function readKnownDifferences(): KnownDifference[] {
  const file = new URL('./known-differences.json', import.meta.url);
  return (JSON.parse(readFileSync(file, 'utf8')) as {knownDifferences: KnownDifference[]})
    .knownDifferences;
}

async function send(
  config: Config,
  side: Side,
  clientId: string,
  step: Step,
  keys: SessionKeys | undefined
) {
  const baseUrl = side === 'mock' ? config.mockUrl : config.gatewayUrl;
  const url = baseUrl + CONVERSE_PATH.replace('{org}', encodeURIComponent(config.organizationId));
  let response: Response;
  let body: string;
  try {
    response = await fetch(url, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${config.accessToken}`,
        'Content-Type': 'application/json',
        Accept: 'text/event-stream, application/json',
      },
      body: JSON.stringify({
        language: config.language,
        country: config.country,
        currency: config.currency,
        agentConfigurationId: config.agentConfigurationId,
        trackingId: config.trackingId,
        clientId,
        ...keys,
        context: {view: {url: VIEW_URL, referrer: null}, user: {}, capture: false, cart: []},
        a2uiRendererCapabilities: {'1.0': {supportedCatalogIds: [CONVERSE_CATALOG_ID]}},
        ...step.request,
      }),
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
    body = await response.text();
  } catch (error) {
    const cause = error instanceof Error ? (error.cause ?? error) : error;
    throw new Error(
      `The ${side} at ${url} didn't answer ${step.name}: ${cause instanceof Error ? cause.message : String(cause)}`
    );
  }
  if (!response.ok || !response.headers.get('content-type')?.includes('text/event-stream')) {
    throw new Error(
      `The ${side} answered ${step.name} at ${url} with HTTP ${response.status}: ${body.slice(0, 500)}`
    );
  }
  const events = parseSse(body);
  // A failed or cut-off run announces nothing, which would hide what the other side announces.
  const failure = events.find(
    ({name, data}) => ['RUN_ERROR', 'error'].includes(name) || data.type === 'RUN_ERROR'
  );
  if (failure) {
    throw new Error(
      `The ${side} ended ${step.name} with ${failure.name}: ${JSON.stringify(failure.data)}`
    );
  }
  const runEvents = events.filter(({name, data}) =>
    [name, data.type].some((type) => type === 'RUN_STARTED' || type === 'RUN_FINISHED')
  );
  const lastRunEvent = runEvents.at(-1);
  if (!lastRunEvent || ![lastRunEvent.name, lastRunEvent.data.type].includes('RUN_FINISHED')) {
    throw new Error(`The ${side}'s answer to ${step.name} ended without RUN_FINISHED.`);
  }
  return events;
}

interface StepResult {
  announcements: Announcement[];
  surfaces: Set<string>;
}

/** Runs the scenario as one session, and returns the announcements and surfaces of each step. */
async function runScenario(config: Config, side: Side): Promise<StepResult[]> {
  const clientId = randomUUID();
  let keys: SessionKeys | undefined;
  const results: StepResult[] = [];
  for (const step of STEPS) {
    const events = await send(config, side, clientId, step, keys);
    keys = sessionKeysOf(events) ?? keys;
    results.push({announcements: collectAnnouncements(events), surfaces: collectSurfaces(events)});
  }
  return results;
}

function printStep(step: string, differences: SortedDifference[]) {
  console.log(`\nStep ${step}`);
  const sections = [
    ['Only the mock announces', 'onlyMock'],
    ['Only the gateway announces', 'onlyGateway'],
    ['Announced under different policies', 'policies'],
  ] as const;
  for (const [title, type] of sections) {
    const entries = differences.filter(({difference}) => difference === type);
    console.log(`  ${title}:${entries.length === 0 ? ' none' : ''}`);
    for (const {key, detail, known} of entries) {
      console.log(`    ${known ? 'known  ' : 'UNKNOWN'} ${key} ${detail}`);
      if (known) {
        console.log(`            ${known.reason}`);
      }
    }
  }
}

async function main() {
  const config = readConfig();
  const knownDifferences = readKnownDifferences();
  console.log(`Mock:    ${config.mockUrl}\nGateway: ${config.gatewayUrl}`);

  const [mock, gateway] = await Promise.all([
    runScenario(config, 'mock'),
    runScenario(config, 'gateway'),
  ]);

  const differences = STEPS.flatMap(({name}, index) => {
    const sorted = sortDifferences(
      name,
      compareAnnouncements(mock[index].announcements, gateway[index].announcements),
      knownDifferences,
      {mock: mock[index].surfaces, gateway: gateway[index].surfaces}
    );
    printStep(name, sorted);
    return sorted;
  });

  const unused = knownDifferences.filter(
    (known) => !differences.some((difference) => difference.known === known)
  );
  for (const known of unused) {
    console.log(`\nThe scenario no longer shows this known difference: ${known.reason}`);
  }

  const unknown = differences.filter(({known}) => !known).length;
  console.log(
    unknown === 0
      ? '\nOnly known differences remain.'
      : `\n${unknown} unknown difference(s). Fix the mock, or list the difference with its reason in known-differences.json.`
  );
  return unknown === 0 ? 0 : 1;
}

main().then(
  (code) => process.exit(code),
  (error: unknown) => {
    console.error(error instanceof Error ? error.message : error);
    process.exit(1);
  }
);
