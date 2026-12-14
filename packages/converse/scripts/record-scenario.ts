/**
 * Records a conformance scenario from a live run against `@coveo/mock-converse-api` (or any
 * converse endpoint). Run it with `pnpm run record:scenario` (see `conformance/README.md`,
 * "Recording a scenario"):
 *
 *   RECIPE=conformance/recipes/<name>.json OUT=conformance/scenarios/<area>/<name>.json \
 *     pnpm run record:scenario
 *
 * A recipe is a scenario without `transport`, whose `config.endpoint` names the live endpoint. The
 * recorder drives its steps against that endpoint in real time, captures every exchange into
 * `transport` (each SSE frame as one body part, timing dropped), then replays the scenario on the
 * logical clock in update mode to fill its expectations. In a recipe, an action's `surfaceId` may
 * be `"$surfaceOf"`: the recorder writes the id of the live surface that holds its
 * `sourceComponentId`, since the mock mints surface ids as it goes.
 */
import {readFileSync, writeFileSync} from 'node:fs';
import {join, resolve} from 'node:path';
import {it} from 'vitest';
import {
  createSession,
  type A2uiRendererAction,
  type Session,
  type SessionConfig,
  type SubmitPromptAction,
} from '@/src/session/create-session.js';
import {buildContracts} from '@/src/conformance/contracts.js';
import {formatJson} from '@/src/conformance/format-json.js';
import {runScenario} from '@/src/conformance/runner.js';
import type {
  BodyPart,
  Contracts,
  Exchange,
  JsonObject,
  Scenario,
  ScenarioConfig,
} from '@/src/conformance/scenario.js';

const conformance = resolve(import.meta.dirname, '../conformance');
const readJson = <T>(path: string): T => JSON.parse(readFileSync(path, 'utf8')) as T;
const loadContracts = (name: string) =>
  readJson<Contracts>(join(conformance, 'contracts', `${name}.json`));
const IDLE_TIMEOUT_MS = 30_000;

/** Splits an SSE body into its frames: a `data:`-only JSON frame becomes an event part. */
function toParts(body: string): BodyPart[] {
  return body
    .split(/(?<=\r?\n\r?\n)/)
    .filter((frame) => frame.trim() !== '')
    .map((frame) => {
      const match = /^data: ?(.*)\r?\n\r?\n$/s.exec(frame);
      if (match && !match[1].includes('\n')) {
        try {
          const event: unknown = JSON.parse(match[1]);
          if (typeof event === 'object' && event !== null && !Array.isArray(event)) {
            return {event: event as JsonObject};
          }
        } catch {
          // Not JSON: kept as text.
        }
      }
      return {text: frame};
    });
}

/** Wraps `fetch` to capture each exchange as the scenario's transport holds it. */
function recordingFetch(exchanges: Exchange[], pending: Set<Promise<unknown>>): typeof fetch {
  const realFetch = globalThis.fetch;
  return async (input, init) => {
    const body = JSON.parse(String(init?.body)) as JsonObject;
    const action = body.action as JsonObject | null;
    const exchange: Exchange = {
      label: action ? String(action.name) : `prompt: ${String(body.message)}`,
      request: {
        ...(init?.keepalive && {keepalive: true}),
        body: {
          message: body.message,
          action: action ? {...action, timestamp: {$any: true}} : null,
        },
      },
      response: {},
    };
    exchanges.push(exchange);
    const response = await realFetch(input, init);
    const capture = response
      .clone()
      .text()
      .then((text) => {
        const isJson = response.headers.get('content-type')?.includes('application/json');
        exchange.response = {
          ...(response.status !== 200 && {status: response.status}),
          ...(isJson ? {json: JSON.parse(text)} : {body: toParts(text)}),
        };
      });
    pending.add(capture);
    void capture.finally(() => pending.delete(capture));
    return response;
  };
}

async function waitForIdle(session: Session, pending: Set<Promise<unknown>>): Promise<void> {
  const deadline = Date.now() + IDLE_TIMEOUT_MS;
  for (;;) {
    await new Promise((done) => setTimeout(done, 50));
    if (!session.request && session.concurrentRequests.length === 0 && pending.size === 0) {
      return;
    }
    if (Date.now() > deadline) {
      throw new Error('The session is still busy after 30 s.');
    }
  }
}

function resolveSurface(session: Session, action: JsonObject): JsonObject {
  if (action.surfaceId !== '$surfaceOf') {
    return action;
  }
  const node = action.sourceComponentId;
  const state = session.state as Record<string, {state?: Record<string, unknown>}>;
  const surface = session.surfaces.find((candidate) =>
    session.a2uiMessages.some((message) => {
      const created = (message as {createSurface?: {surfaceId: string; components: {id: string}[]}})
        .createSurface;
      return (
        created?.surfaceId === candidate.surfaceId &&
        created.components.some((component) => component.id === node)
      );
    })
  );
  if (!surface) {
    throw new Error(`No live surface holds ${String(node)} (state: ${Object.keys(state)}).`);
  }
  return {...action, surfaceId: surface.surfaceId};
}

it('records a scenario', {timeout: 120_000}, async () => {
  const recipePath = process.env.RECIPE;
  const outPath = process.env.OUT;
  if (!recipePath || !outPath) {
    throw new Error('Set RECIPE and OUT (see conformance/README.md, "Recording a scenario").');
  }
  const recipe = readJson<Omit<Scenario, 'transport'> & {transport?: Exchange[]}>(recipePath);
  const defaults = readJson<ScenarioConfig>(join(conformance, 'defaults.json'));
  const config = {...defaults, ...recipe.config};
  const contracts =
    typeof recipe.contracts === 'string' ? loadContracts(recipe.contracts) : recipe.contracts;

  const exchanges: Exchange[] = [];
  const pending = new Set<Promise<unknown>>();
  const realFetch = globalThis.fetch;
  globalThis.fetch = recordingFetch(exchanges, pending);
  let session: Session | undefined;
  try {
    for (const step of recipe.steps) {
      switch (step.do) {
        case 'create': {
          const merged = {...config, ...step.config};
          const {navigatorContext, commerceContext, sessionToRestore: _restore, ...rest} = merged;
          session = createSession({
            ...rest,
            contracts: buildContracts(contracts),
            navigatorContextProvider: () => navigatorContext!,
            ...(commerceContext && {commerceContextProvider: () => commerceContext}),
          } as SessionConfig);
          break;
        }
        case 'dispatchAction':
          step.action = resolveSurface(session!, step.action);
          void session!.dispatchAction(
            step.action as unknown as A2uiRendererAction | SubmitPromptAction
          );
          break;
        case 'cancel':
          session!.cancel();
          break;
        case 'awaitIdle':
        case 'expect':
          break;
        default:
          throw new Error(`The recorder does not drive "${step.do}" steps.`);
      }
      await waitForIdle(session!, pending);
    }
  } finally {
    globalThis.fetch = realFetch;
  }

  const scenario: Scenario = {...recipe, transport: exchanges};
  await runScenario(scenario, {defaults, loadContracts, update: true});
  writeFileSync(outPath, formatJson(scenario));
});
