module.exports = {
  preset: '@react-native/jest-preset',
  transform: {
    '^.+\\.(js|ts|tsx|mjs)$': 'babel-jest',
  },
  transformIgnorePatterns: [
    'node_modules/(?!((jest-)?react-native|react-native-screens|react-native-safe-area-context|react-native-gesture-handler|react-native-reanimated|@react-native(-community)?|@react-navigation|@react-native-async-storage/async-storage|react-native-sound|he)(/|$))',
  ],
  moduleNameMapper: {
    '\\.(wav|mp3)$': '<rootDir>/jest/assetMock.js',
  },
};
