// Learn more https://docs.expo.io/guides/customizing-metro
const { getDefaultConfig } = require('expo/metro-config');

/** @type {import('expo/metro-config').MetroConfig} */
const config = getDefaultConfig(__dirname);

// Performance optimizations for faster loading
config.resolver = {
  ...config.resolver,
  // Exclude heavy libraries from initial bundle to reduce startup time
  // Note: react-native-maps is used directly in AuthScreen, so not blocked
  blockList: [
    /react-native-webview/, // Heavy library, load on demand
    // /react-native-maps/, // Commented out - used directly in AuthScreen
  ],
};

// Enable faster bundling with optimized settings
config.transformer = {
  ...config.transformer,
  // Disable experimental features that can slow down bundling
  enableBabelRCLookup: false,
  // Optimize asset loading
  assetPlugins: ['expo-asset/tools/hashAssetFiles'],
  // Enable minification for smaller bundles
  minifierConfig: {
    keep_classnames: false,
    keep_fnames: false,
    mangle: {
      keep_classnames: false,
      keep_fnames: false,
    },
  },
};

module.exports = config;
