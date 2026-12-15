// Preprocessor for the production check (`--preprocessor ./knip.production.preprocessor.js`).
// Knip can ignore a dependency only for a whole workspace, and an issue type only for a path, so
// this drops just the React imports of headless-ssr's `react` entry point: React is an optional
// peer for that entry point alone. Any other package imported there, and React imported anywhere
// else, still fails.
import {relative, sep} from 'node:path';

const allowedImports = [
  {directory: ['packages', 'headless-ssr', 'src', 'react'], packages: ['react', 'react-dom']},
];

const packageName = (specifier) =>
  specifier.startsWith('@') ? specifier.split('/').slice(0, 2).join('/') : specifier.split('/')[0];

const isAllowed = (cwd, issue) => {
  const pathSegments = relative(cwd, issue.filePath).split(sep);
  return allowedImports.some(
    ({directory, packages}) =>
      directory.every((segment, index) => pathSegments[index] === segment) &&
      packages.includes(packageName(issue.symbol))
  );
};

export default (options) => {
  const {issues, counters, cwd} = options;
  for (const [filePath, fileIssues] of Object.entries(issues.unlisted)) {
    for (const [symbol, issue] of Object.entries(fileIssues)) {
      if (isAllowed(cwd, issue)) {
        delete fileIssues[symbol];
        counters.unlisted -= 1;
      }
    }
    if (Object.keys(fileIssues).length === 0) {
      delete issues.unlisted[filePath];
    }
  }
  return options;
};
