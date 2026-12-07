const { getDefaultConfig, mergeConfig } = require('@react-native/metro-config');

/**
 * Metro configuration
 * https://reactnative.dev/docs/metro
 *
 * @type {import('@react-native/metro-config').MetroConfig}
 */


const config = {

    resolver: {
    // Ignore the backend folder and its node_modules
    blockList: [/Digitalpost-backend[\\/].*/],
  },
};

module.exports = mergeConfig(getDefaultConfig(__dirname), config);
