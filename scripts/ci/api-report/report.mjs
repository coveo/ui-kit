const FOOTER_LOCATION = /^\/\/ \S+\.d\.[cm]?ts:\d+:\d+ - /gm;

/**
 * Prepares an api-extractor report for committing and comparing. Messages api-extractor can't
 * attach to a declaration, such as an `ae-forgotten-export` about a type referenced only from
 * another non-exported type, go to the report's footer prefixed with `<file>.d.ts:<line>:<col>`.
 * That position moves with any edit to the declaration file, so it is removed and the message kept.
 * Line endings are normalized to LF, since Git can check reports out with CRLF on Windows.
 *
 * @param {string} report
 */
export function normalizeReport(report) {
  return report.replaceAll('\r\n', '\n').replace(FOOTER_LOCATION, '// ');
}
