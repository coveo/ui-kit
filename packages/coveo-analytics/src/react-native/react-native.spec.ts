import {vi} from 'vitest';
import CoveoAnalyticsClient from '../client/analytics';
import {EventType} from '../events';
import {ReactNativeRuntime} from './react-native-runtime';
import {missingGetRandomValuesMessage} from './react-native-utils';

describe('ReactNativeRuntime', () => {
  let runtimeEnvironment: ReactNativeRuntime;
  let client: CoveoAnalyticsClient;

  beforeEach(() => {
    runtimeEnvironment = new ReactNativeRuntime({
      storage: {
        getItem: vi.fn(),
        setItem: vi.fn(),
        removeItem: vi.fn(),
      },
    });
    client = new CoveoAnalyticsClient({runtimeEnvironment});
  });

  it('should call "storage.getItem" when getting the visitor ID', async () => {
    vi.spyOn(runtimeEnvironment.storage, 'getItem');
    await client.getCurrentVisitorId();
    expect(runtimeEnvironment.storage.getItem).toHaveBeenCalled();
  });

  it('should call "storage.getItem" when getting the visitor ID', async () => {
    vi.spyOn(runtimeEnvironment.storage, 'setItem');
    await client.setCurrentVisitorId('testVisitorId');
    expect(runtimeEnvironment.storage.setItem).toHaveBeenCalled();
  });
});

describe('ReactNativeRuntime without crypto.getRandomValues', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('should fail to create a visitor ID with an error that names the polyfill', async () => {
    vi.stubGlobal('crypto', {});
    const runtimeEnvironment = new ReactNativeRuntime({
      storage: {
        getItem: vi.fn().mockResolvedValue(null),
        setItem: vi.fn(),
        removeItem: vi.fn(),
      },
    });
    const client = new CoveoAnalyticsClient({runtimeEnvironment});

    const consoleLog = vi.spyOn(console, 'log').mockImplementation(() => {});

    await expect(client.getCurrentVisitorId()).rejects.toThrow(missingGetRandomValuesMessage);
    expect(consoleLog).not.toHaveBeenCalledWith(
      expect.stringContaining(
        'Could not get visitor ID from the current runtime environment storage'
      ),
      expect.anything()
    );
    consoleLog.mockRestore();
    expect(missingGetRandomValuesMessage).toContain('react-native-get-random-values');
    expect(missingGetRandomValuesMessage).toContain('expo-crypto');
  });

  it("should fail to send an event through the runtime's client with an error that names the polyfill", async () => {
    vi.stubGlobal('crypto', {});
    const runtimeEnvironment = new ReactNativeRuntime({
      storage: {
        getItem: vi.fn().mockResolvedValue(null),
        setItem: vi.fn(),
        removeItem: vi.fn(),
      },
    });

    await expect(
      runtimeEnvironment.getClientDependingOnEventType().sendEvent(EventType.custom, {})
    ).rejects.toThrow(missingGetRandomValuesMessage);
  });

  it('should keep a stored visitor ID without needing crypto.getRandomValues', async () => {
    vi.stubGlobal('crypto', {});
    const runtimeEnvironment = new ReactNativeRuntime({
      storage: {
        getItem: vi.fn().mockResolvedValue('stored-visitor-id'),
        setItem: vi.fn(),
        removeItem: vi.fn(),
      },
    });
    const client = new CoveoAnalyticsClient({runtimeEnvironment});

    await expect(client.getCurrentVisitorId()).resolves.toBe('stored-visitor-id');
  });
});
