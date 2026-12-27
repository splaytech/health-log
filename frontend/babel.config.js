module.exports = function(api) {
  api.cache(true);
  return {
    presets: ['babel-preset-expo'],
    overrides: [
      {
        // WatermelonDB's model decorators need these. Applied to every file, they
        // break React Native's Event class, and with it all network requests.
        test: /[\\/]src[\\/]database[\\/]models[\\/]/,
        plugins: [
          ['@babel/plugin-proposal-decorators', { legacy: true }],
          ['@babel/plugin-transform-class-properties', { loose: true }]
        ]
      }
    ]
  };
};
