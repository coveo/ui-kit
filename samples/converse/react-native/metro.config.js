// Expo detects the pnpm monorepo and watches its root on its own.
const {getDefaultConfig} = require('expo/metro-config');

module.exports = getDefaultConfig(__dirname);
