// The app's Metro config, minus the modules Expo runs before the entry: React Native's
// `InitializeCore` and Expo's runtime call native modules, which the Hermes CLI doesn't have.
// `smoke/hermes-globals.ts` installs what they would.
const config = require('../metro.config');

module.exports = {
  ...config,
  serializer: {...config.serializer, getModulesRunBeforeMainModule: () => []},
};
