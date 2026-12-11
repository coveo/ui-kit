/**
 * The api-extractor configuration shared by every package. Each run reads one entry point's
 * declaration file and writes one report; no doc model, rollup or TSDoc metadata is produced.
 *
 * Problems are written into the report, next to the declaration they concern, so
 * that review sees them and a fix shows up as a diff:
 * - `ae-forgotten-export`: a public signature references a type the entry point doesn't export
 *   (an internal type leaking through the public surface). `includeForgottenExports` also writes
 *   that type's declaration into the report, so a change to it shows up as a diff.
 * - Every other api-extractor finding, such as `ae-incompatible-release-tags` (a public signature
 *   references an `@internal` or `@alpha` type).
 *
 * An exported declaration without TSDoc is marked `(undocumented)` in the report by api-extractor
 * itself, so `ae-undocumented` stays out of it: its messages would add a `file.d.ts:line` footer
 * line per member, which shifts with every unrelated edit to the declaration file.
 *
 * `ae-unresolved-link` is off: Typedoc checks `{@link}` targets, and api-extractor can't resolve
 * links to members.
 *
 * @param {{projectFolder: string, typesPath: string, reportFolder: string, reportTempFolder: string, fileName: string}} options
 */
export function extractorConfig({
  projectFolder,
  typesPath,
  reportFolder,
  reportTempFolder,
  fileName,
}) {
  return {
    projectFolder,
    mainEntryPointFilePath: typesPath,
    newlineKind: 'lf',
    bundledPackages: [],
    compiler: {
      overrideTsconfig: {
        compilerOptions: {
          allowSyntheticDefaultImports: true,
          esModuleInterop: true,
          module: 'ESNext',
          moduleResolution: 'Bundler',
          target: 'ES2022',
          lib: ['DOM', 'DOM.Iterable', 'ES2023'],
          skipLibCheck: true,
        },
        files: [typesPath],
      },
    },
    apiReport: {
      enabled: true,
      reportFolder,
      reportTempFolder,
      reportFileName: fileName,
      includeForgottenExports: true,
    },
    docModel: {enabled: false},
    dtsRollup: {enabled: false},
    tsdocMetadata: {enabled: false},
    messages: {
      compilerMessageReporting: {
        default: {logLevel: 'warning'},
      },
      extractorMessageReporting: {
        default: {logLevel: 'warning', addToApiReportFile: true},
        'ae-forgotten-export': {logLevel: 'error', addToApiReportFile: true},
        'ae-undocumented': {logLevel: 'none'},
        'ae-incompatible-release-tags': {logLevel: 'error', addToApiReportFile: true},
        'ae-internal-missing-underscore': {logLevel: 'none'},
        'ae-missing-release-tag': {logLevel: 'none'},
        'ae-unresolved-link': {logLevel: 'none'},
        'ae-wrong-input-file-type': {logLevel: 'none'},
      },
      tsdocMessageReporting: {
        default: {logLevel: 'none'},
      },
    },
  };
}
