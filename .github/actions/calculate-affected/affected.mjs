import {execFileSync} from 'node:child_process';
import {appendFileSync, existsSync, readFileSync} from 'node:fs';
import {join} from 'node:path';

const {
  GITHUB_OUTPUT,
  GITHUB_REPOSITORY,
  GITHUB_RUN_ID,
  GITHUB_SERVER_URL,
  GITHUB_STEP_SUMMARY,
  TURBO_SCM_BASE,
  TURBO_SCM_HEAD,
} = process.env;

const rootPackage = JSON.parse(readFileSync('package.json', 'utf8'));
const turboVersion = rootPackage.devDependencies.turbo;
const turboMaxBuffer = 100 * 1024 * 1024;

const turboCommand = (...args) => {
  return execFileSync('pnpm', ['dlx', `turbo@${turboVersion}`, ...args], {
    encoding: 'utf8',
    maxBuffer: turboMaxBuffer,
  });
};

const query = `
query {
  packages {
    items {
      name
      path
    }
  }
  affectedTasks(base: "${TURBO_SCM_BASE}", head: "${TURBO_SCM_HEAD}") {
    items {
      name
      fullName
      package {
        name
      }
      reason {
        __typename
        ... on TaskFileChanged { filePath }
        ... on TaskDependencyTaskChanged { taskName packageName }
        ... on TaskPackageDependencyChanged { packageName }
        ... on TaskGlobalFileChanged { filePath }
        ... on TaskGlobalDepsChanged { filePath }
        ... on TaskAllChanged { description }
      }
    }
  }
}
`;
const queryOutput = JSON.parse(turboCommand('query', '--no-update-notifier', query));

const sortBy = (property) => (left, right) => left[property].localeCompare(right[property]);

const writeOutput = (name, value) => {
  appendFileSync(GITHUB_OUTPUT, `${name}=${JSON.stringify(value)}\n`);
};

// All packages / tasks

const getTurboFiles = (packages) => {
  return packages.map(({path}) => join(path, 'turbo.json')).filter((path) => existsSync(path));
};

const getAllTasks = (turboFiles) => {
  const tasks = new Set();

  for (const turboFile of turboFiles) {
    const {tasks: packageTasks = {}} = JSON.parse(readFileSync(turboFile, 'utf8'));
    for (const task of Object.keys(packageTasks)) {
      tasks.add(task.replace(/^\/\/#/, ''));
    }
  }

  return [...tasks].sort();
};

const allPackages = [...queryOutput.data.packages.items].sort(sortBy('name'));
const allTasks = getAllTasks(getTurboFiles(allPackages));

// Task graph

const getTasksGraph = (dryRun) => {
  return dryRun.tasks
    .sort(sortBy('taskId'))
    .map(({package: packageName, task, dependents}) => ({
      packageName,
      task,
      dependents,
    }))
    .reduce((graph, {packageName, task, dependents}) => {
      graph[packageName] ??= {};
      graph[packageName][task] = dependents;
      return graph;
    }, {});
};

const dryRun = JSON.parse(turboCommand('run', '--dry=json', ...allTasks));
const tasksGraph = getTasksGraph(dryRun);

// Affected tasks

/**
 * If a task is affected, all its dependents tasks are.
 * This is important because Turbo doesn't return tasks without a "command" in the output of affectedTasks.
 * You must attempt to call the tasks to know which dependencies are actually called.
 */
const expandAffectedTasks = (tasksGraph, affectedTasks, changedTasks) => {
  const affected = new Set(affectedTasks);
  const queue = [...changedTasks];

  while (queue.length > 0) {
    const task = queue.shift();
    const [packageName, taskName] = task.split('#');
    const dependents = tasksGraph[packageName][taskName];

    for (const dependent of dependents) {
      if (!affected.has(dependent)) {
        affected.add(dependent);
        queue.push(dependent);
      }
    }
  }

  return [...affected].sort();
};

const isRequiredByAffectedTask = ({reason}) =>
  reason.__typename === 'TaskAllChanged' && reason.description === 'required by an affected task';

const packagesFromTasks = (taskIds) => {
  const packageNames = taskIds.map((taskId) => taskId.split('#')[0]);

  return [...new Set(packageNames)].sort();
};

const affectedTasks = [...queryOutput.data.affectedTasks.items].sort(sortBy('fullName'));
// Prerequisites ("required by an affected task") must run but didn't change, so their dependents aren't expanded.
const changedTasks = affectedTasks.filter((task) => !isRequiredByAffectedTask(task));
const changedTaskIds = changedTasks.map(({fullName}) => fullName);
const affectedTaskNames = expandAffectedTasks(
  tasksGraph,
  affectedTasks.map(({fullName}) => fullName),
  changedTaskIds
);
const affectedPackageNames = packagesFromTasks(affectedTaskNames);
const affectedSamples = affectedTaskNames.filter((fullName) =>
  /^@(samples\/|coveo\/ui-kit-sample-)[^#]+#e2e$/.test(fullName)
);

// Knip checks the packages with a build that changed (a test-only change doesn't change the build) or whose build changed.
// A published package without a build script ships its sources as they are, so any change to it counts.
const isBuildTask = (taskId) => taskId.split('#')[1].startsWith('build');
const packagesWithBuild = new Set(packagesFromTasks(affectedTaskNames.filter(isBuildTask)));
const publishedPackagesWithoutBuild = new Set(
  allPackages
    .filter(({path}) => {
      const manifest = JSON.parse(readFileSync(join(path, 'package.json'), 'utf8'));
      const scripts = Object.keys(manifest.scripts ?? {});
      return manifest.private !== true && !scripts.some((script) => script.startsWith('build'));
    })
    .map(({name}) => name)
);
// A change to a Knip config can change any workspace's result, so it checks them all.
const knipConfigFiles = new Set([
  'knip.js',
  'knip.production.js',
  'knip.production.preprocessor.js',
]);
const knipConfigChanged = execFileSync(
  'git',
  ['diff', '--name-only', TURBO_SCM_BASE, TURBO_SCM_HEAD],
  {encoding: 'utf8'}
)
  .split('\n')
  .some((filePath) => knipConfigFiles.has(filePath));
const affectedKnipWorkspaces = packagesFromTasks([
  ...changedTasks
    .filter(({reason}) => reason.__typename !== 'TaskDependencyTaskChanged')
    .map(({fullName}) => fullName),
  ...expandAffectedTasks(tasksGraph, changedTaskIds, changedTaskIds).filter(isBuildTask),
]).filter(
  (packageName) =>
    packagesWithBuild.has(packageName) || publishedPackagesWithoutBuild.has(packageName)
);
const knipWorkspaces = knipConfigChanged
  ? allPackages.map(({name}) => name).filter((name) => !name.startsWith('//'))
  : affectedKnipWorkspaces;

writeOutput('tasks', affectedTaskNames);
writeOutput('knip-workspaces', knipWorkspaces);
writeOutput('projects', affectedPackageNames);
writeOutput('samples', affectedSamples);

// Output markdown table for the run summary

const markdownTable = (headers, rows, quote = '') => {
  const header = `| ${headers.join(' | ')} |`;
  const separator = `| ${headers.map(() => '---').join(' | ')} |`;
  const processCell = (cell) => `${quote}${String(cell).replaceAll('|', '\\|')}${quote}`;
  const body = rows.map((row) => `| ${row.map(processCell).join(' | ')} |`).join('\n');

  return [header, separator, body, ''].join('\n');
};

const getSummaryDescription = (reason) => {
  if (reason.__typename === 'TaskDependencyTaskChanged') {
    return `${reason.packageName}#${reason.taskName}`;
  }

  return reason.description ?? reason.filePath ?? '';
};

// Don't use the "expanded" affected tasks here, it would far too noisy.
const affectedRows = affectedTasks.map(({package: packageInfo, name, reason}) => [
  packageInfo.name,
  name,
  reason.__typename,
  getSummaryDescription(reason),
]);

const summary = markdownTable(['package', 'task', 'reason', 'description'], affectedRows);
appendFileSync(GITHUB_STEP_SUMMARY, summary);

const githubRunUrl = `${GITHUB_SERVER_URL}/${GITHUB_REPOSITORY}/actions/runs/${GITHUB_RUN_ID}`;
console.log(`Affected tasks summary: ${githubRunUrl}`);
