import {warnDeprecationOnce} from '../deprecationNoticeUtils';

describe('warnDeprecationOnce', () => {
  let consoleWarnSpy;

  beforeEach(() => {
    consoleWarnSpy = jest.spyOn(console, 'warn').mockImplementation(() => {});
  });

  afterEach(() => {
    consoleWarnSpy.mockRestore();
  });

  it('should log the message with the [Deprecated] prefix', () => {
    warnDeprecationOnce('first-key', 'Something is deprecated.');

    expect(consoleWarnSpy).toHaveBeenCalledWith(
      '[Deprecated] Something is deprecated.'
    );
  });

  it('should log only once for the same key', () => {
    warnDeprecationOnce('second-key', 'Something else is deprecated.');
    warnDeprecationOnce('second-key', 'Something else is deprecated.');

    expect(consoleWarnSpy).toHaveBeenCalledTimes(1);
  });

  it('should log again for a different key', () => {
    warnDeprecationOnce('third-key', 'A.');
    warnDeprecationOnce('fourth-key', 'B.');

    expect(consoleWarnSpy).toHaveBeenCalledTimes(2);
  });
});
