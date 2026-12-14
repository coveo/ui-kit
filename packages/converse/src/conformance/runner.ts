import {isDeepStrictEqual} from 'node:util';
import {vi} from 'vitest';
import {
  createSession,
  type A2uiRendererAction,
  type Session,
  type SessionConfig,
  type SubmitPromptAction,
} from '@/src/session/create-session.js';
import type {SerializedSession} from '@/src/session/serialize.js';
import {installLogicalClock, type LogicalClock} from './clock.js';
import {buildContracts} from './contracts.js';
import {IdPlaceholders, normalizeSerialized, normalizeSnapshot} from './normalize.js';
import type {
  CommerceContext,
  Contracts,
  Json,
  NavigatorContext,
  Scenario,
  ScenarioConfig,
  SnapshotField,
  Step,
} from './scenario.js';
import {createScriptedTransport, type ScriptedTransport} from './transport.js';

export interface RunOptions {
  /** Resolves a contracts reference (a file in `conformance/contracts/`). */
  loadContracts(name: string): Contracts;
  /** The suite defaults (`conformance/defaults.json`). */
  defaults: ScenarioConfig;
  /**
   * Writes the actual values into the scenario's expectations instead of comparing them, for
   * `CONFORMANCE_UPDATE=1`. The caller saves the scenario; review the diff before committing it.
   */
  update?: boolean;
}

class ScenarioFailure extends Error {}

function fail(stepIndex: number, step: Step, message: string): never {
  throw new ScenarioFailure(`step ${stepIndex + 1} (${step.do}): ${message}`);
}

/**
 * Runs one scenario against the TypeScript SDK: `fetch` is the scripted transport, the timers and
 * `Date` follow the logical clock, the retry jitter sits at its midpoint, and every step is
 * followed by a settle that lets everything ready at the current time happen.
 */
export async function runScenario(scenario: Scenario, options: RunOptions): Promise<void> {
  const transport = createScriptedTransport(scenario.transport);
  const ids = new IdPlaceholders();
  const contracts = buildContracts(
    typeof scenario.contracts === 'string'
      ? options.loadContracts(scenario.contracts)
      : scenario.contracts
  );
  const randomUUID = crypto.randomUUID.bind(crypto);

  const clock = installLogicalClock();
  vi.stubGlobal('fetch', transport.fetch);
  vi.spyOn(Math, 'random').mockReturnValue(0.5);
  vi.spyOn(crypto, 'randomUUID').mockImplementation(() => {
    const id = randomUUID();
    ids.generatedId(id);
    return id;
  });
  vi.spyOn(console, 'warn').mockImplementation(() => {});

  try {
    await new ScenarioRun(scenario, options, contracts, transport, ids, clock).run();
  } finally {
    vi.unstubAllGlobals();
    clock.uninstall();
    vi.restoreAllMocks();
  }
}

class ScenarioRun {
  private session: Session | undefined;
  private navigatorContext: NavigatorContext | undefined;
  private commerceContext: CommerceContext | null | undefined;
  private readonly blobs = new Map<string, SerializedSession>();
  private readonly dispatches = new Map<string, 'pending' | 'settled'>();
  private dispatchFailure: string | undefined;

  constructor(
    private readonly scenario: Scenario,
    private readonly options: RunOptions,
    private readonly contracts: SessionConfig['contracts'],
    private readonly transport: ScriptedTransport,
    private readonly ids: IdPlaceholders,
    private readonly clock: LogicalClock
  ) {}

  async run(): Promise<void> {
    for (const [index, step] of this.scenario.steps.entries()) {
      await this.perform(index, step);
      await this.clock.settle();
      this.observeTurnIds();
      this.checkTransport(index, step);
    }
    const unused = this.transport.remaining();
    if (unused.length > 0) {
      throw new ScenarioFailure(
        `${unused.length} scripted exchange(s) were never requested: ${unused
          .map((exchange, i) => exchange.label ?? `#${this.transport.sent.length + i + 1}`)
          .join(', ')}`
      );
    }
  }

  private observeTurnIds(): void {
    this.session?.turns.forEach((turn) => this.ids.placeholder(turn.id));
  }

  private checkTransport(index: number, step: Step): void {
    if (this.transport.failures.length > 0) {
      fail(index, step, this.transport.failures.join('; '));
    }
    if (this.dispatchFailure) {
      fail(index, step, this.dispatchFailure);
    }
  }

  private requireSession(index: number, step: Step): Session {
    if (!this.session) {
      fail(index, step, 'no session: a scenario starts with a create or restore step');
    }
    return this.session;
  }

  private buildConfig(overrides: ScenarioConfig | undefined, blob?: SerializedSession) {
    const merged: ScenarioConfig = {
      ...this.options.defaults,
      ...this.scenario.config,
      ...overrides,
    };
    const {navigatorContext, commerceContext, sessionToRestore, ...rest} = merged;
    this.navigatorContext = navigatorContext;
    this.commerceContext = commerceContext;
    const restored = blob ?? (sessionToRestore as SerializedSession | undefined);
    return {
      ...rest,
      contracts: this.contracts,
      navigatorContextProvider: () => this.navigatorContext as NavigatorContext,
      ...(commerceContext !== null &&
        commerceContext !== undefined && {
          commerceContextProvider: () => this.commerceContext as CommerceContext,
        }),
      ...(restored && {sessionToRestore: structuredClone(restored)}),
    } as SessionConfig;
  }

  private open(index: number, step: Step & {throws?: boolean}, build: () => Session): void {
    let session: Session | undefined;
    try {
      session = build();
    } catch (error) {
      if (step.throws) {
        return;
      }
      fail(index, step, `threw: ${(error as Error).message}`);
    }
    if (step.throws) {
      fail(index, step, 'expected to throw, but the session was created');
    }
    this.session = session;
  }

  private async perform(index: number, step: Step): Promise<void> {
    switch (step.do) {
      case 'create':
        this.open(index, step, () => createSession(this.buildConfig(step.config)));
        return;
      case 'restore': {
        let blob: SerializedSession | undefined;
        if (step.from !== undefined) {
          blob = this.blobs.get(step.from);
          if (!blob) {
            fail(index, step, `no serialized session named "${step.from}"`);
          }
        } else if (step.blob) {
          blob = step.blob as unknown as SerializedSession;
        } else {
          fail(index, step, 'a restore step names a blob ("from") or holds one ("blob")');
        }
        this.open(index, step, () => createSession(this.buildConfig(step.config, blob)));
        return;
      }
      case 'dispatchAction': {
        const session = this.requireSession(index, step);
        const action = step.action as unknown as A2uiRendererAction | SubmitPromptAction;
        if (step.id !== undefined) {
          this.dispatches.set(step.id, 'pending');
        }
        const label = step.id ?? `step ${index + 1}`;
        session.dispatchAction(action).then(
          () => {
            if (step.id !== undefined) {
              this.dispatches.set(step.id, 'settled');
            }
          },
          (error: unknown) => {
            this.dispatchFailure ??= `dispatch ${label} rejected: ${String(error)}`;
          }
        );
        return;
      }
      case 'cancel':
        this.requireSession(index, step).cancel();
        return;
      case 'retry':
        this.requireSession(index, step).retry(this.ids.resolve(step.turn));
        return;
      case 'retryInitialization':
        this.requireSession(index, step).retryInitialization();
        return;
      case 'serialize': {
        const blob = this.requireSession(index, step).serialize();
        if (step.as !== undefined) {
          this.blobs.set(step.as, structuredClone(blob));
        }
        if (step.expect) {
          this.observeTurnIds();
          this.compare(index, step, normalizeSerialized(blob, this.ids), step.expect, 'serialized');
        }
        return;
      }
      case 'isConcurrent': {
        const actual = this.requireSession(index, step).isConcurrent({
          surfaceId: step.surfaceId,
          name: step.name,
        });
        if (actual !== step.expect) {
          fail(index, step, `expected ${step.expect}, got ${actual}`);
        }
        return;
      }
      case 'setContext':
        if (step.navigatorContext) {
          this.navigatorContext = step.navigatorContext;
        }
        if (step.commerceContext) {
          this.commerceContext = step.commerceContext;
        }
        return;
      case 'advanceTime':
        await this.clock.advance(step.ms);
        return;
      case 'awaitIdle':
        if (!(await this.clock.runPending())) {
          fail(index, step, 'timers keep coming after 1000 of them');
        }
        return;
      case 'expect':
        this.expect(index, step);
        return;
    }
  }

  private expect(index: number, step: Extract<Step, {do: 'expect'}>): void {
    this.checkTransport(index, step);
    if (this.options.update && step.requestsSent !== undefined) {
      step.requestsSent = this.transport.sent.length;
    }
    if (step.requestsSent !== undefined && this.transport.sent.length !== step.requestsSent) {
      fail(
        index,
        step,
        `expected ${step.requestsSent} request(s) sent, got ${this.transport.sent.length}`
      );
    }
    if (step.dispatches) {
      for (const [id, expected] of Object.entries(step.dispatches)) {
        const actual = this.dispatches.get(id);
        if (actual !== expected) {
          fail(index, step, `dispatch "${id}" is ${actual ?? 'unknown'}, expected ${expected}`);
        }
      }
    }
    if (step.snapshot) {
      const snapshot = normalizeSnapshot(this.requireSession(index, step), this.ids);
      this.compare(index, step, snapshot, step.snapshot, 'snapshot');
    }
  }

  private compare(
    index: number,
    step: Step,
    actual: Record<string, Json>,
    expected: Partial<Record<SnapshotField | string, Json>>,
    what: string
  ): void {
    for (const [field, value] of Object.entries(expected)) {
      const actualValue = field in actual ? actual[field] : null;
      if (this.options.update) {
        expected[field] = actualValue;
        continue;
      }
      if (!isDeepStrictEqual(actualValue, value)) {
        fail(
          index,
          step,
          `${what}.${field} differs.\nexpected: ${JSON.stringify(value)}\nactual:   ${JSON.stringify(actualValue)}`
        );
      }
    }
  }
}
