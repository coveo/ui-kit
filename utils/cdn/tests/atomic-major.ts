import atomicPackage from '../../../packages/atomic/package.json';

// `deploy-local-cdn.mjs` names the folder after Atomic's version, so a major bump moves it.
export const atomicMajor = atomicPackage.version.split('.')[0];
