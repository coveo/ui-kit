import {afterEach, describe, expect, it, vi} from 'vitest';
import {generateId} from './id-generator.js';

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('generateId', () => {
  it('uses crypto.randomUUID when the platform provides it', () => {
    const randomUUID = vi.fn(() => 'session-id');
    vi.stubGlobal('crypto', {randomUUID});

    expect(generateId()).toBe('session-id');
    expect(randomUUID).toHaveBeenCalledOnce();
  });

  it('falls back to the timestamp and random suffix when crypto is unavailable', () => {
    vi.stubGlobal('crypto', undefined);
    vi.spyOn(Date, 'now').mockReturnValue(1234);
    vi.spyOn(Math, 'random').mockReturnValue(0.5);

    expect(generateId()).toBe('1234-i');
  });

  it('falls back when crypto does not provide randomUUID', () => {
    vi.stubGlobal('crypto', {});
    vi.spyOn(Date, 'now').mockReturnValue(1234);
    vi.spyOn(Math, 'random').mockReturnValue(0.5);

    expect(generateId()).toBe('1234-i');
  });

  it('returns a non-empty string', () => {
    const id = generateId();
    expect(id).toBeTruthy();
    expect(typeof id).toBe('string');
  });

  it('returns unique values on successive calls', () => {
    const ids = new Set(Array.from({length: 100}, () => generateId()));
    expect(ids.size).toBe(100);
  });
});
