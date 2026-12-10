import {afterEach, beforeEach, describe, expect, it, type MockInstance, vi} from 'vitest';
import {devWarn} from './dev-warn.js';

describe('devWarn', () => {
  let warnSpy: MockInstance<typeof console.warn>;

  beforeEach(() => {
    warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    warnSpy.mockRestore();
  });

  it('warns with the [thermidor] prefix outside production', () => {
    vi.stubEnv('NODE_ENV', 'development');

    devWarn('something was dropped');

    expect(warnSpy).toHaveBeenCalledExactlyOnceWith('[thermidor] something was dropped');
  });

  it('stays silent in production', () => {
    vi.stubEnv('NODE_ENV', 'production');

    devWarn('something was dropped');

    expect(warnSpy).not.toHaveBeenCalled();
  });

  it('neither throws nor warns when `process` is undefined', () => {
    vi.stubGlobal('process', undefined);

    expect(() => devWarn('something was dropped')).not.toThrow();
    vi.unstubAllGlobals();
    expect(warnSpy).not.toHaveBeenCalled();
  });

  it('neither throws nor warns when `process.env` is undefined', () => {
    vi.stubGlobal('process', {});

    expect(() => devWarn('something was dropped')).not.toThrow();
    vi.unstubAllGlobals();
    expect(warnSpy).not.toHaveBeenCalled();
  });

  it('neither throws nor warns when reading `process.env` throws', () => {
    vi.stubGlobal('process', {
      get env(): never {
        throw new Error('Requires env access');
      },
    });

    expect(() => devWarn('something was dropped')).not.toThrow();
    vi.unstubAllGlobals();
    expect(warnSpy).not.toHaveBeenCalled();
  });
});
