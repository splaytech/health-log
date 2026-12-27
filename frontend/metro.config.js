const { readFileSync } = require('fs');
const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);
// Metro does not notice changes to the Babel config and would reuse old output
config.cacheVersion = readFileSync(require.resolve('./babel.config.js'), 'utf8');

module.exports = config;
