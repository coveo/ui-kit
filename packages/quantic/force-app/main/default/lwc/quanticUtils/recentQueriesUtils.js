import {warnDeprecationOnce} from './deprecationNoticeUtils';

/**
 * @deprecated Quantic v4 removes `RecentQueryUtils`. Use `getHeadlessBundle(engineId).HighlightUtils.highlightString()` from `c/quanticHeadlessLoader` instead.
 */
export class RecentQueryUtils {
  /**
   * Highlights a recent query based on the letters that match the current query.
   * @param {String} recentQuery
   * @param {String} query
   * @returns {String}
   * @deprecated Quantic v4 removes this function. Use `getHeadlessBundle(engineId).HighlightUtils.highlightString()` from `c/quanticHeadlessLoader` instead.
   */
  static formatRecentQuery(recentQuery, query) {
    warnDeprecationOnce(
      'RecentQueryUtils.formatRecentQuery',
      'RecentQueryUtils.formatRecentQuery from c/quanticUtils is deprecated and will be removed in the next major version. Use getHeadlessBundle(engineId).HighlightUtils.highlightString() from c/quanticHeadlessLoader instead.'
    );
    try {
      const headlessBundle = Object.values(window.coveoHeadless)[0].bundle;
      const highlightedValue = headlessBundle.HighlightUtils.highlightString({
        content: recentQuery,
        openingDelimiter: '<b>',
        closingDelimiter: '</b>',
        highlights: [
          {
            offset: query.length,
            length: recentQuery.length - query.length,
          },
        ],
      });
      return highlightedValue;
    } catch (e) {
      console.warn('Unable to highlight recent query text.');
      console.warn(e);
      return recentQuery;
    }
  }
}
