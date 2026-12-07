module.exports = {
  root: true,
  extends: '@react-native',
  ignorePatterns: ['bundle.js'],
  overrides: [
    {
      files: [
        'src/Home/BackgroundScreen.tsx',
        'src/Home/CreateScreen.tsx',
        'src/Home/StickerScreen.tsx',
        'src/Home/components/AudioPanel.tsx',
        'src/Subscription/SubscriptionModal.tsx',
      ],
      rules: {
        'react-native/no-inline-styles': 'off',
      },
    },
  ],
};
