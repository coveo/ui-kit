/**
 * Public-surface type test for the `@coveo/converse` package entry.
 *
 * Guards public API independence: the public exports stay free of state-library
 * concepts and form the compile-time surface acceptance gate.
 *
 * POSITIVE assertions (below) confirm the intended session-client surface is
 * exported and usable. NEGATIVE assertions use `@ts-expect-error` on imports of
 * names that MUST NOT be reachable from the entry: each `@ts-expect-error`'d
 * import of a non-exported name only compiles because the name is absent from
 * the public surface, so it fails the typecheck the moment that name leaks into
 * the entry.
 */
import {expectTypeOf, test} from 'vitest';
import {z as z3} from 'zod/v3';
import {z} from 'zod/v4';
import {createSession} from '@/src/index.js';
import type {
  A2uiState,
  A2uiMessage,
  A2uiRendererAction,
  ActionError,
  DiscoveredSurface,
  ComponentContractSchema,
  ComponentActionNames,
  ConcurrentFailure,
  ContractsSchema,
  InitializeRequest,
  NavigatorContext,
  NavigatorContextProvider,
  PageAction,
  SessionInitialization,
  SessionRequest,
  SerializedInitialization,
  SerializedSession,
  SerializedTurn,
  Session,
  SessionConfig,
  SessionSnapshot,
  SubmitPromptAction,
  Turn,
  TurnErrorReason,
  TurnAction,
  TurnResponse,
} from '@/src/index.js';

// ── POSITIVE: the session-client surface is exported ────────────────────────
test('exposes the createSession session-client surface', () => {
  // `createSession` is exported as a callable value.
  expectTypeOf(createSession).toBeFunction();

  // Key domain / config / serialization types are importable and usable as
  // types from the package entry. `Session<TContracts>` and
  // `SessionConfig<TContracts>` are generic over the INJECTED contract (with a
  // default), so the bare `Session` / `SessionConfig` remain usable as types.
  expectTypeOf<Session>().not.toBeAny();
  expectTypeOf<Turn>().not.toBeAny();
  expectTypeOf<TurnResponse>().not.toBeAny();
  expectTypeOf<SessionConfig>().not.toBeAny();
  expectTypeOf<SerializedSession>().not.toBeAny();
});

// ── POSITIVE: the session exposes its request state ────────────────────────
test('exposes the request in flight on Session', () => {
  expectTypeOf<Session['request']>().toEqualTypeOf<SessionRequest | undefined>();
  expectTypeOf<SessionRequest['kind']>().toEqualTypeOf<'initialize' | 'prompt' | 'action'>();
});

// ── POSITIVE: the session takes a function that renews its access token ──
test('takes an optional renewAccessToken', () => {
  expectTypeOf<SessionConfig['renewAccessToken']>().toEqualTypeOf<
    (() => Promise<string>) | undefined
  >();
});

// ── POSITIVE: the session takes and exposes its keys ──────────────────────
test('takes optional session keys and exposes them on Session', () => {
  expectTypeOf<SessionConfig['sessionId']>().toEqualTypeOf<string | undefined>();
  expectTypeOf<SessionConfig['sessionToken']>().toEqualTypeOf<string | undefined>();
  expectTypeOf<Session['sessionId']>().toEqualTypeOf<string | undefined>();
  expectTypeOf<Session['sessionToken']>().toEqualTypeOf<string | undefined>();
});

// ── POSITIVE: the session exposes its surfaces, renderer stream and state ──
test('exposes session-scoped surfaces, renderer stream and state on Session', () => {
  expectTypeOf<Session['surfaces']>().toEqualTypeOf<readonly DiscoveredSurface[]>();
  expectTypeOf<Session['a2uiMessages']>().toEqualTypeOf<readonly A2uiMessage[]>();
  expectTypeOf<Session['state']>().toEqualTypeOf<A2uiState>();
  expectTypeOf<TurnResponse>().not.toHaveProperty('a2uiMessages');
  expectTypeOf<TurnResponse>().not.toHaveProperty('state');
});

// ── POSITIVE: a session names its configured agent and tracking id, and its navigator context the locale ──
test('requires the agent configuration and tracking id, and a navigator context with a locale', () => {
  expectTypeOf<SessionConfig['agentConfigurationId']>().toEqualTypeOf<string>();
  expectTypeOf<SessionConfig['trackingId']>().toEqualTypeOf<string>();
  expectTypeOf<
    SessionConfig['navigatorContextProvider']
  >().toEqualTypeOf<NavigatorContextProvider>();
  expectTypeOf<NavigatorContext['language']>().toEqualTypeOf<string>();
  expectTypeOf<NavigatorContext['country']>().toEqualTypeOf<string>();
  expectTypeOf<NavigatorContext['currency']>().toEqualTypeOf<string>();
  expectTypeOf<SessionConfig>().not.toHaveProperty('language');
  expectTypeOf<SessionConfig>().not.toHaveProperty('country');
  expectTypeOf<SessionConfig>().not.toHaveProperty('currency');
});

// ── POSITIVE: the session opens itself with initialize, recorded as its initialization ──
test('exposes the initialization of the session', () => {
  expectTypeOf<SessionConfig['initialize']>().toEqualTypeOf<boolean | undefined>();
  expectTypeOf<Session['initialization']>().toEqualTypeOf<SessionInitialization | undefined>();
  expectTypeOf<SessionSnapshot['initialization']>().toEqualTypeOf<
    SessionInitialization | undefined
  >();
  expectTypeOf<Extract<SessionRequest, {kind: 'initialize'}>>().toEqualTypeOf<InitializeRequest>();
  expectTypeOf<Extract<SessionRequest, {kind: 'action'}>['turnId']>().toEqualTypeOf<
    string | undefined
  >();
  expectTypeOf<SerializedSession['initialization']>().toEqualTypeOf<
    SerializedInitialization | undefined
  >();
  expectTypeOf<SerializedTurn>().not.toHaveProperty('serverTurnId');
});

// ── POSITIVE: the session exposes one snapshot of its state ────────────────
test('exposes a snapshot of the session state for framework stores', () => {
  expectTypeOf<Session['getSnapshot']>().toEqualTypeOf<() => SessionSnapshot>();
  expectTypeOf<SessionSnapshot['turns']>().toEqualTypeOf<readonly Turn[]>();
  expectTypeOf<SessionSnapshot['surfaces']>().toEqualTypeOf<readonly DiscoveredSurface[]>();
  expectTypeOf<SessionSnapshot['state']>().toEqualTypeOf<A2uiState>();
  expectTypeOf<SessionSnapshot['a2uiMessages']>().toEqualTypeOf<readonly A2uiMessage[]>();
  expectTypeOf<SessionSnapshot['request']>().toEqualTypeOf<SessionRequest | undefined>();
  expectTypeOf<SessionSnapshot['actionError']>().toEqualTypeOf<ActionError | undefined>();
  expectTypeOf<Turn['input']['action']>().toEqualTypeOf<TurnAction | undefined>();
  expectTypeOf<TurnAction['component']>().toEqualTypeOf<string>();
});

// ── POSITIVE: the injected-contract seam is exported ────────────────────────
test('exposes the injected ContractsSchema / ComponentContractSchema seam', () => {
  // The runtime is decoupled from any concrete contract package: the structural
  // contract type it accepts through `createSession({ contracts })` is part of
  // the public surface so consumers can type their injected contract.
  expectTypeOf<ContractsSchema>().not.toBeAny();
  expectTypeOf<ComponentContractSchema>().not.toBeAny();
});

// ── POSITIVE: an action request names its component, typed lists key on it ──
test('names the dispatching component, and types action lists by the contracts', () => {
  expectTypeOf<Extract<SessionRequest, {kind: 'action'}>['component']>().toEqualTypeOf<string>();

  const contracts = z.discriminatedUnion('component', [
    z.strictObject({
      component: z.literal('NextActionsBar'),
      actions: z
        .strictObject({selectAction: z.strictObject({payload: z.strictObject({})})})
        .optional(),
    }),
    z.strictObject({
      component: z.literal('RegularFacet'),
      actions: z.strictObject({search: z.strictObject({payload: z.strictObject({})})}).optional(),
    }),
  ]);

  expectTypeOf<ComponentActionNames<typeof contracts>>().toEqualTypeOf<{
    readonly NextActionsBar?: readonly 'selectAction'[];
    readonly RegularFacet?: readonly 'search'[];
  }>();
  expectTypeOf<SessionConfig>().not.toHaveProperty('turnOpeningActions');
});

// ── POSITIVE: `dispatchAction` is the single action-dispatch entry point ─────
test('exposes Session.dispatchAction assignable to any A2-UI 1.0 renderer action handler', () => {
  expectTypeOf<Session>().toHaveProperty('dispatchAction');

  // The A2-UI 1.0 renderer-to-agent `action` object (`renderer_to_agent.json`), which any 1.0
  // renderer reports.
  type SpecAction = {
    name: string;
    userMessage?: string;
    surfaceId: string;
    sourceComponentId: string;
    timestamp: string;
    context: Record<string, unknown>;
    metadata?: {extensions?: Record<string, unknown>};
  };
  expectTypeOf<Session['dispatchAction']>().toMatchTypeOf<(action: SpecAction) => unknown>();

  // One renderer's handler type, as an example: `@a2ui/web_core`'s `ActionListener`, which
  // `new MessageProcessor(catalogs, actionHandler)` takes.
  type ActionListener = (action: {
    name: string;
    surfaceId: string;
    sourceComponentId: string;
    timestamp: string;
    context: Record<string, unknown>;
    catalogId?: string;
    userMessage?: string;
    metadata?: Record<string, unknown>;
    [key: string]: unknown;
  }) => void | Promise<void>;

  expectTypeOf<Session['dispatchAction']>().toMatchTypeOf<ActionListener>();
  expectTypeOf<A2uiRendererAction>().toEqualTypeOf<{
    name: string;
    surfaceId: string;
    sourceComponentId: string;
    context?: Record<string, unknown>;
    timestamp?: string;
  }>();
});

// ── POSITIVE: the app's own pages dispatch SessionShell's actions (ADR-022) ──
test("types the app's page actions from the contracts' SessionShell, initialize excluded", () => {
  const cartFields = {
    productId: z.string().min(1),
    name: z.string().optional(),
    price: z.number().nullable().optional(),
    quantity: z.number().int().min(1),
    operation: z.enum(['add', 'remove', 'setQuantity']),
  };
  const contracts = z.discriminatedUnion('component', [
    z.looseObject({
      component: z.literal('SessionShell'),
      actions: z
        .object({
          initialize: z.object({payload: z.strictObject({})}),
          productView: z.object({
            payload: z.strictObject({
              productId: z.string().min(1),
              name: z.string().optional(),
              price: z.number().nullable().optional(),
            }),
          }),
          updateCart: z.object({payload: z.strictObject(cartFields)}),
          purchase: z.object({
            payload: z.strictObject({
              products: z.array(z.strictObject({productId: z.string(), quantity: z.number()})),
              transaction: z.strictObject({id: z.string(), revenue: z.number()}),
            }),
          }),
        })
        .optional(),
    }),
    z.looseObject({
      component: z.literal('ProductList'),
      actions: z
        .object({
          updateCart: z.object({
            payload: z.strictObject({...cartFields, analyticsRef: z.string().optional()}),
          }),
        })
        .optional(),
    }),
  ]);
  type Contracts = typeof contracts;
  type CartChange = {
    productId: string;
    name?: string;
    price?: number | null;
    quantity: number;
    operation: 'add' | 'remove' | 'setQuantity';
  };

  expectTypeOf<PageAction<Contracts>>().toEqualTypeOf<
    | {
        event: {
          name: 'productView';
          context: {productId: string; name?: string; price?: number | null};
        };
      }
    | {event: {name: 'updateCart'; context: CartChange}}
    | {
        event: {
          name: 'purchase';
          context: {
            products: {productId: string; quantity: number}[];
            transaction: {id: string; revenue: number};
          };
        };
      }
  >();

  const session = createSession({
    contracts,
    catalogId: 'my-catalog-id',
    organizationId: 'my-org',
    accessToken: 'xx-token',
    agentConfigurationId: '00000000-0000-0000-0000-000000000000',
    trackingId: 'my-tracking-id',
    navigatorContextProvider: () => ({
      clientId: 'my-client-id',
      location: null,
      referrer: null,
      userAgent: null,
      language: 'en',
      country: 'US',
      currency: 'USD',
    }),
  });
  void session.dispatchAction({
    event: {name: 'productView', context: {productId: 'boot-1', price: null}},
  });
  void session.dispatchAction({
    event: {
      name: 'purchase',
      context: {
        products: [{productId: 'boot-1', quantity: 1}],
        transaction: {id: 'o-1', revenue: 1},
      },
    },
  });
  // @ts-expect-error `initialize` is the session's own, never a page action.
  void session.dispatchAction({event: {name: 'initialize', context: {}}});
  const cart = {productId: 'b', quantity: 1, operation: 'add'} as const;
  void session.dispatchAction({event: {name: 'updateCart', context: cart}});
  // @ts-expect-error A page action never carries an `analyticsRef`.
  void session.dispatchAction({event: {name: 'updateCart', context: {...cart, analyticsRef: ''}}});
  // @ts-expect-error A component's action is not a page action.
  void session.dispatchAction({event: {name: 'productClick', context: {productId: 'boot-1'}}});
  // @ts-expect-error The payload is the action's own.
  void session.dispatchAction({event: {name: 'productView', context: {productId: 1}}});

  // A constant typed with a union of SessionShell actions that holds `initialize`, as these
  // contracts declare it, passes once narrowed to a page action.
  type ShellActionWithInitialize =
    | {event: {name: 'initialize'; context: Record<string, never>}}
    | {event: {name: 'productView'; context: {productId: string; name?: string}}};
  const viewed: ShellActionWithInitialize = {
    event: {name: 'productView', context: {productId: 'b'}},
  };
  void session.dispatchAction(viewed);
  // A component's `updateCart` typed as such type-checks; its `analyticsRef` is withheld at runtime.
  const clicked: {event: {name: 'updateCart'; context: CartChange & {analyticsRef?: string}}} = {
    event: {name: 'updateCart', context: {productId: 'b', quantity: 1, operation: 'add'}},
  };
  void session.dispatchAction(clicked);

  // A session typed with concrete contracts is still a `Session`.
  expectTypeOf(session).toMatchTypeOf<Session>();
});

// Stand-ins for a contract package whose `SessionShell` declares the page actions only, as
// `@coveo/converse-schema` does: its contracts, and a `SessionShellAction` written by hand after
// the type that package generates, the union of each action's `{event: {name, context}}`. Built
// from the same payloads, it checks the type `PageAction` derives, not the published one.
const productViewPayload = z.strictObject({
  productId: z.string().min(1),
  name: z.string().optional(),
  price: z.number().nullable().optional(),
});
const updateCartPayload = z.strictObject({
  productId: z.string().min(1),
  quantity: z.number().int().min(1),
  operation: z.enum(['add', 'remove', 'setQuantity']),
});
const purchasePayload = z.strictObject({
  products: z.array(z.strictObject({productId: z.string(), quantity: z.number()})),
  transaction: z.strictObject({id: z.string(), revenue: z.number()}),
});
const pageActionContracts = z.discriminatedUnion('component', [
  z.looseObject({
    component: z.literal('SessionShell'),
    actions: z
      .object({
        productView: z.object({payload: productViewPayload}),
        updateCart: z.object({payload: updateCartPayload}),
        purchase: z.object({payload: purchasePayload}),
      })
      .optional(),
  }),
]);
const sessionShellActionSchema = z.union([
  z.object({event: z.object({name: z.literal('productView'), context: productViewPayload})}),
  z.object({event: z.object({name: z.literal('updateCart'), context: updateCartPayload})}),
  z.object({event: z.object({name: z.literal('purchase'), context: purchasePayload})}),
]);
type SessionShellAction = z.infer<typeof sessionShellActionSchema>;

test('passes a SessionShellAction of page actions only, even as a parameter', () => {
  const session = createSession({
    contracts: pageActionContracts,
    catalogId: 'my-catalog-id',
    organizationId: 'my-org',
    accessToken: 'xx-token',
    agentConfigurationId: '00000000-0000-0000-0000-000000000000',
    trackingId: 'my-tracking-id',
    navigatorContextProvider: () => ({
      clientId: 'my-client-id',
      location: null,
      referrer: null,
      userAgent: null,
      language: 'en',
      country: 'US',
      currency: 'USD',
    }),
  });

  expectTypeOf<SessionShellAction>().toEqualTypeOf<PageAction<typeof pageActionContracts>>();
  // A parameter isn't narrowed: it passes because the two types are equal.
  function report(action: SessionShellAction): void {
    void session.dispatchAction(action);
  }
  void report;
});

test('types no page action without a SessionShell, or from structural contracts', () => {
  const withoutShell = z.discriminatedUnion('component', [
    z.strictObject({
      component: z.literal('ProductList'),
      actions: z
        .strictObject({productView: z.strictObject({payload: z.strictObject({})})})
        .optional(),
    }),
  ]);
  const shellWithoutActions = z.discriminatedUnion('component', [
    z.strictObject({component: z.literal('SessionShell')}),
  ]);

  expectTypeOf<PageAction<typeof withoutShell>>().toBeNever();
  expectTypeOf<PageAction<typeof shellWithoutActions>>().toBeNever();
  expectTypeOf<PageAction<ContractsSchema>>().toBeNever();
  expectTypeOf<Parameters<Session['dispatchAction']>[0]>().toEqualTypeOf<
    A2uiRendererAction | SubmitPromptAction
  >();
});

test('types page actions from Zod 3 contracts too', () => {
  const contracts = z3.discriminatedUnion('component', [
    z3
      .object({
        component: z3.literal('SessionShell'),
        actions: z3
          .object({
            initialize: z3.object({payload: z3.object({}).strict()}),
            productView: z3.object({
              payload: z3.object({productId: z3.string(), price: z3.number().nullable()}).strict(),
            }),
          })
          .optional(),
      })
      .passthrough(),
  ]);

  expectTypeOf<PageAction<typeof contracts>>().toEqualTypeOf<{
    event: {name: 'productView'; context: {productId: string; price: number | null}};
  }>();
});

test('exposes the renderer stream as A2-UI v1.0 messages', () => {
  expectTypeOf<A2uiMessage['version']>().toEqualTypeOf<'1.0'>();
  expectTypeOf<{version: '1.0'; createSurface: {surfaceId: string}}>().toMatchTypeOf<A2uiMessage>();
});

// ── POSITIVE: prompts are submitted through `dispatchAction` ────────────────
test('accepts a submitPrompt action on Session.dispatchAction', () => {
  expectTypeOf<SubmitPromptAction>().toEqualTypeOf<{
    name: 'submitPrompt';
    payload: {prompt: string};
  }>();
  expectTypeOf<Session['dispatchAction']>().toBeCallableWith({
    name: 'submitPrompt',
    payload: {prompt: 'running shoes'},
  });
});

test('exposes Session.actionError as the failed action, or undefined', () => {
  expectTypeOf<Session['actionError']>().toEqualTypeOf<ActionError | undefined>();
  expectTypeOf<ActionError>().toEqualTypeOf<{
    message: string;
    errorCode?: string;
    httpStatus?: number;
    component: string;
    name: string;
    surfaceId: string;
    sourceComponentId: string;
  }>();
});

test('exposes why a turn or the initialization errored', () => {
  expectTypeOf<TurnErrorReason>().toEqualTypeOf<'cancelled' | 'failed'>();
  expectTypeOf<Turn['reason']>().toEqualTypeOf<TurnErrorReason | undefined>();
  expectTypeOf<Turn['errorCode']>().toEqualTypeOf<string | undefined>();
  expectTypeOf<Turn['httpStatus']>().toEqualTypeOf<number | undefined>();
  expectTypeOf<SessionInitialization['reason']>().toEqualTypeOf<TurnErrorReason | undefined>();
  expectTypeOf<SessionInitialization['errorCode']>().toEqualTypeOf<string | undefined>();
  expectTypeOf<SessionInitialization['httpStatus']>().toEqualTypeOf<number | undefined>();
  expectTypeOf<ConcurrentFailure['httpStatus']>().toEqualTypeOf<number | undefined>();
});

// ── NEGATIVE: `submitPrompt` replaced `Session.submit` ──────────────────────
test('does not expose Session.submit', () => {
  expectTypeOf<Session>().not.toHaveProperty('submit');
});

/* eslint-disable @typescript-eslint/no-unused-vars */

// ── NEGATIVE: state-library / engine-era concepts are NOT exported ──────────
//
// Each import below names a symbol that exists inside the package but is
// intentionally kept out of the public entry. The `@ts-expect-error` succeeds
// only while the name remains absent from `@/src/index.js`.

// Engine / interface / facade era (no engine, interface, or facade surface).
// @ts-expect-error `Engine` must not be exported from the entry.
import type {Engine} from '@/src/index.js';
// @ts-expect-error `buildUnifiedConverseController` must not be exported.
import {buildUnifiedConverseController} from '@/src/index.js';
// @ts-expect-error `buildGenerativeUnifiedInterface` must not be exported.
import {buildGenerativeUnifiedInterface} from '@/src/index.js';
// @ts-expect-error `AgentResponse` (pre-reshape DTO) must not be exported.
import type {AgentResponse} from '@/src/index.js';

// Removed RemoteController public API. None of these names may be
// reachable from the entry.
// @ts-expect-error `RemoteController` must not be exported.
import type {RemoteController} from '@/src/index.js';
// @ts-expect-error `RemoteAction` must not be exported.
import type {RemoteAction} from '@/src/index.js';
// @ts-expect-error `RemoteControllerOptions` must not be exported.
import type {RemoteControllerOptions} from '@/src/index.js';
// @ts-expect-error `ComponentTypeOf` must not be exported.
import type {ComponentTypeOf} from '@/src/index.js';
// @ts-expect-error `ContractFor` must not be exported.
import type {ContractFor} from '@/src/index.js';
// @ts-expect-error `StateFor` must not be exported.
import type {StateFor} from '@/src/index.js';
// @ts-expect-error `ActionNameFor` must not be exported.
import type {ActionNameFor} from '@/src/index.js';
// @ts-expect-error `ActionPayloadFor` must not be exported.
import type {ActionPayloadFor} from '@/src/index.js';
// @ts-expect-error `Controller` must not be exported.
import type {Controller} from '@/src/index.js';
// @ts-expect-error `Unsubscribe` must not be exported (no retained export uses it).
import type {Unsubscribe} from '@/src/index.js';

// Internal remote-controller seam (its module is deleted, so these names are
// definitely absent from the entry).
// @ts-expect-error `buildRemoteController` (legacy value) must not be exported.
import {buildRemoteController} from '@/src/index.js';
// @ts-expect-error `selectRemoteControllerState` must not be exported.
import {selectRemoteControllerState} from '@/src/index.js';
// @ts-expect-error `RemoteControllerSource` must not be exported.
import type {RemoteControllerSource} from '@/src/index.js';

// Redux / state-library concepts (no store, slice, selector, thunk, reducer).
// @ts-expect-error no store type on the public surface.
import type {Store} from '@/src/index.js';
// @ts-expect-error no slice on the public surface.
import {generativeSlice} from '@/src/index.js';
// @ts-expect-error no reducer on the public surface.
import {generativeReducer} from '@/src/index.js';
// @ts-expect-error no selector on the public surface.
import {selectGenerativeState} from '@/src/index.js';
// @ts-expect-error no thunk on the public surface.
import type {GenerativeThunk} from '@/src/index.js';

/* eslint-enable @typescript-eslint/no-unused-vars */

// The private entry point (`@coveo/converse/private`, for internal Coveo use only) stays out of the root entry.
// @ts-expect-error `createPrivateSession` must not be exported from the root entry.
import {createPrivateSession} from '@/src/index.js';
// @ts-expect-error `PrivateSessionConfig` must not be exported from the root entry.
import type {PrivateSessionConfig} from '@/src/index.js';
// @ts-expect-error `PrivateTurn` must not be exported from the root entry.
import type {PrivateTurn} from '@/src/index.js';
// @ts-expect-error `PrivateSerializedSession` must not be exported from the root entry.
import type {PrivateSerializedSession} from '@/src/index.js';
