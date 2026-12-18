/**
 * Type test for the `@coveo/converse/private` entry (for internal Coveo use only).
 */
import {expectTypeOf, test} from 'vitest';
import type {
  ContractsSchema,
  NavigatorContextProvider,
  SerializedSession,
  Session,
  SessionConfig,
  Turn,
} from '@/src/index.js';
import {createPrivateSession} from '@/src/private.js';
import type {
  PrivateSerializedSession,
  PrivateSerializedTurn,
  PrivateSession,
  PrivateSessionConfig,
  PrivateTurn,
} from '@/src/private.js';
import type {StoredSerializedTurn} from '@/src/session/serialize.js';
import type {StoredTurn} from '@/src/session/types.js';

declare const contracts: ContractsSchema;

test('exposes createPrivateSession, which returns a Session', () => {
  expectTypeOf(createPrivateSession).toBeFunction();
  expectTypeOf(createPrivateSession<ContractsSchema>).returns.toEqualTypeOf<PrivateSession>();
  expectTypeOf<PrivateSession>().toMatchTypeOf<Session>();
});

test('exposes the server turn id on private turns only', () => {
  expectTypeOf<PrivateSession['turns']>().toEqualTypeOf<readonly PrivateTurn[]>();
  expectTypeOf<ReturnType<PrivateSession['getSnapshot']>['turns']>().toEqualTypeOf<
    readonly PrivateTurn[]
  >();
  expectTypeOf<PrivateTurn['serverTurnId']>().toEqualTypeOf<string | undefined>();
  expectTypeOf<Turn>().not.toHaveProperty('serverTurnId');
  expectTypeOf<PrivateTurn>().toEqualTypeOf<StoredTurn>();
});

test('serializes and restores the server turn id with private types only', () => {
  expectTypeOf<PrivateSession['serialize']>().toEqualTypeOf<() => PrivateSerializedSession>();
  expectTypeOf<PrivateSerializedSession['turns']>().toEqualTypeOf<PrivateSerializedTurn[]>();
  expectTypeOf<PrivateSerializedTurn['serverTurnId']>().toEqualTypeOf<string | undefined>();
  expectTypeOf<PrivateSerializedTurn>().toEqualTypeOf<StoredSerializedTurn>();
  expectTypeOf<PrivateSessionConfig['sessionToRestore']>().toEqualTypeOf<
    PrivateSerializedSession | undefined
  >();
  expectTypeOf<PrivateSerializedSession>().toMatchTypeOf<SerializedSession>();
});

test('takes the public config with optional ids, and no locale fields', () => {
  expectTypeOf<PrivateSessionConfig['agentConfigurationId']>().toEqualTypeOf<string | undefined>();
  expectTypeOf<PrivateSessionConfig['trackingId']>().toEqualTypeOf<string | undefined>();
  expectTypeOf<PrivateSessionConfig['sessionId']>().toEqualTypeOf<string | undefined>();
  expectTypeOf<PrivateSessionConfig['sessionToken']>().toEqualTypeOf<string | undefined>();
  expectTypeOf<PrivateSessionConfig['renewAccessToken']>().toEqualTypeOf<
    (() => Promise<string>) | undefined
  >();
  expectTypeOf<
    PrivateSessionConfig['navigatorContextProvider']
  >().toEqualTypeOf<NavigatorContextProvider>();
  expectTypeOf<PrivateSessionConfig>().not.toHaveProperty('language');
  expectTypeOf<PrivateSessionConfig>().not.toHaveProperty('country');
  expectTypeOf<PrivateSessionConfig>().not.toHaveProperty('currency');
  expectTypeOf<
    Omit<PrivateSessionConfig, 'agentConfigurationId' | 'trackingId' | 'sessionToRestore'>
  >().toEqualTypeOf<
    Omit<SessionConfig, 'agentConfigurationId' | 'trackingId' | 'sessionToRestore'>
  >();
  expectTypeOf<PrivateSessionConfig>().not.toHaveProperty('request');

  const navigatorContextProvider = () => ({
    clientId: 'client-1',
    location: null,
    referrer: null,
    userAgent: null,
    language: 'en',
    country: 'US',
    currency: 'USD',
  });
  createPrivateSession({
    contracts,
    catalogId: 'catalog-1',
    organizationId: 'org-1',
    accessToken: 'token-1',
    navigatorContextProvider,
  });
  createPrivateSession({
    contracts,
    catalogId: 'catalog-1',
    organizationId: 'org-1',
    accessToken: 'token-1',
    trackingId: 'tracking-1',
    navigatorContextProvider,
  });
});
