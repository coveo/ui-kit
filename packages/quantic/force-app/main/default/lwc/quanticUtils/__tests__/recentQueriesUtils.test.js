import {RecentQueryUtils} from '../recentQueriesUtils';

describe('RecentQueryUtils.formatRecentQuery', () => {
  let consoleWarnSpy;

  beforeAll(() => {
    window.coveoHeadless = {
      'example-engine': {
        bundle: {
          HighlightUtils: {
            highlightString: ({
              content,
              openingDelimiter,
              closingDelimiter,
              highlights: [{offset, length}],
            }) =>
              `${content.slice(0, offset)}${openingDelimiter}${content.slice(offset, offset + length)}${closingDelimiter}${content.slice(offset + length)}`,
          },
        },
      },
    };
  });

  afterAll(() => {
    delete window.coveoHeadless;
  });

  beforeEach(() => {
    consoleWarnSpy = jest.spyOn(console, 'warn').mockImplementation(() => {});
  });

  afterEach(() => {
    consoleWarnSpy.mockRestore();
  });

  it('should highlight the part of the recent query that follows the query', () => {
    expect(RecentQueryUtils.formatRecentQuery('test query', 'test')).toBe(
      'test<b> query</b>'
    );
  });

  it('should warn that the function is deprecated, once per page', () => {
    jest.isolateModules(() => {
      const {
        RecentQueryUtils: FreshRecentQueryUtils,
      } = require('../recentQueriesUtils');
      FreshRecentQueryUtils.formatRecentQuery('test query', 'test');
      FreshRecentQueryUtils.formatRecentQuery('test query', 'test');
    });

    expect(consoleWarnSpy).toHaveBeenCalledTimes(1);
    expect(consoleWarnSpy).toHaveBeenCalledWith(
      expect.stringContaining(
        '[Deprecated] RecentQueryUtils.formatRecentQuery from c/quanticUtils is deprecated'
      )
    );
  });
});
