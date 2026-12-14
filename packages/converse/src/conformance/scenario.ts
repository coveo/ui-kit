/**
 * The TypeScript view of a conformance scenario. `conformance/scenario.schema.json` is the source
 * of truth, and `conformance/README.md` describes what each field means; keep the three in step.
 */

/** A JSON value, as a scenario file holds it. */
export type Json = null | boolean | number | string | Json[] | {[key: string]: Json};

export type JsonObject = {[key: string]: Json};

/** One component's contract: JSON Schemas of its state and of each action's payload. */
interface ComponentContract {
  state?: JsonObject;
  actions?: Record<string, JsonObject>;
}

/** The contracts a scenario's session validates against, by component name. */
export type Contracts = Record<string, ComponentContract>;

export interface NavigatorContext {
  clientId: string;
  capture?: boolean;
  location: string | null;
  referrer: string | null;
  userAgent: string | null;
  language: string;
  country: string;
  currency: string;
}

export interface CommerceContext {
  cart: {productId: string; name: string; price: number; quantity: number}[];
  pinnedProducts?: string[];
  source?: string[];
  custom?: JsonObject;
}

/** The serializable part of `SessionConfig`; providers become fixed values. */
export interface ScenarioConfig {
  organizationId?: string;
  accessToken?: string;
  endpoint?: string;
  agentConfigurationId?: string;
  trackingId?: string;
  navigatorContext?: NavigatorContext;
  /** `null` creates the session without a commerce context provider. */
  commerceContext?: CommerceContext | null;
  sessionId?: string;
  sessionToken?: string;
  initialize?: boolean;
  sessionToRestore?: JsonObject;
}

export type BodyPart = {event: JsonObject; delayMs?: number} | {text: string; delayMs?: number};

interface ScriptedResponse {
  /** Wait before the response headers arrive. */
  delayMs?: number;
  /** `fetch` rejects as a network failure (after `delayMs`) instead of answering. */
  networkError?: boolean;
  status?: number;
  headers?: Record<string, string>;
  /** A JSON body, for an error answer; sets `content-type: application/json`. */
  json?: Json;
  body?: BodyPart[];
  /** How the body ends once every part is sent: closes, fails mid-stream, or stays open. */
  end?: 'close' | 'error' | 'open';
}

interface RequestMatcher {
  url?: string;
  method?: string;
  headers?: Record<string, string>;
  keepalive?: boolean;
  /** A pattern the JSON request body must match (see README, "Matching"). */
  body?: JsonObject;
}

export interface Exchange {
  label?: string;
  request?: RequestMatcher;
  response: ScriptedResponse;
}

/** The fields of the normalized snapshot an `expect` step compares, each exactly. */
type SnapshotExpectation = Partial<Record<SnapshotField, Json>>;

export type SnapshotField =
  | 'sessionId'
  | 'sessionToken'
  | 'initialization'
  | 'turns'
  | 'surfaces'
  | 'a2uiMessages'
  | 'state'
  | 'request'
  | 'actionError'
  | 'concurrentRequests'
  | 'concurrentFailures';

export type Step =
  | {do: 'create'; config?: ScenarioConfig; throws?: boolean}
  | {do: 'restore'; from?: string; blob?: JsonObject; config?: ScenarioConfig; throws?: boolean}
  | {do: 'dispatchAction'; action: JsonObject; id?: string}
  | {do: 'cancel'}
  | {do: 'retry'; turn: string}
  | {do: 'retryInitialization'}
  | {do: 'serialize'; as?: string; expect?: Partial<Record<string, Json>>}
  | {do: 'isConcurrent'; surfaceId: string; name: string; expect: boolean}
  | {do: 'setContext'; navigatorContext?: NavigatorContext; commerceContext?: CommerceContext}
  | {do: 'advanceTime'; ms: number}
  | {do: 'awaitIdle'}
  | {
      do: 'expect';
      snapshot?: SnapshotExpectation;
      requestsSent?: number;
      dispatches?: Record<string, 'pending' | 'settled'>;
    };

export interface Scenario {
  $schema?: string;
  description: string;
  /** Quirks of the current behaviour this scenario pins, listed in the README. */
  quirk?: string;
  contracts: Contracts | string;
  config?: ScenarioConfig;
  transport: Exchange[];
  steps: Step[];
}
