module.exports = {
  preset: '@react-native/jest-preset',
  testMatch: [
    '<rootDir>/__tests__/**/*.test.[jt]s?(x)',
    '<rootDir>/src/**/*.test.[jt]s?(x)',
  ],
  transformIgnorePatterns: [
    'node_modules/(?!((jest-)?react-native|@react-native(-community)?|@react-navigation|@react-native-async-storage|@react-native-vector-icons|@notifee)/)',
  ],
  moduleNameMapper: {
    '\\.(ttf|otf|png|jpg|jpeg)$':
      '<rootDir>/__tests__/__mocks__/assetMock.js',
    '^@react-native-google-signin/google-signin$':
      '<rootDir>/__tests__/__mocks__/googleSigninMock.js',
    '^@notifee/react-native$':
      '<rootDir>/__tests__/__mocks__/notifeeMock.js',
    '^react-native-image-picker$':
      '<rootDir>/__tests__/__mocks__/imagePickerMock.js',
    '^react-native-device-info$':
      '<rootDir>/__tests__/__mocks__/deviceInfoMock.js',
  },
};
