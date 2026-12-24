import { ExpoConfig, ConfigContext } from 'expo/config';

export default ({ config }: ConfigContext): ExpoConfig => ({
  ...config,
  name: 'FT Expo',
  slug: 'featurama-tester',
  version: '1.0.0',
  orientation: 'portrait',
  icon: './assets/icon.png',
  userInterfaceStyle: 'automatic',
  scheme: 'featurama-tester',

  ios: {
    supportsTablet: true,
    bundleIdentifier: 'com.featurama.tester',
    buildNumber: '1',
  },
  android: {
    adaptiveIcon: {
      foregroundImage: './assets/adaptive-icon.png',
      backgroundColor: '#f8f8f7',
    },
    package: 'com.featurama.tester',
    versionCode: 1,
    softwareKeyboardLayoutMode: 'pan',
  },
  plugins: [
    'expo-router',
    'expo-status-bar',
    // iOS 27 only starts apps with scene support. SDK 58 has it by default.
    ['expo-build-properties', { ios: { enableSceneSupport: true } }],
    'expo-image-picker',
    'expo-notifications',
    [
      'expo-localization',
      {
        supportedLocales: {
          ios: ['en', 'de'],
          android: ['en', 'de'],
        },
      },
    ],
    [
      'expo-splash-screen',
      {
        image: './assets/splash-icon.png',
        resizeMode: 'contain',
        backgroundColor: '#f8f8f7',
        dark: {
          backgroundColor: '#191919',
        },
      },
    ],
  ],
  experiments: {
    typedRoutes: true,
  },
  extra: {
    router: {
      origin: false,
    },
    // Needed for Expo push tokens. `eas init` sets it in your own app.
    eas: { projectId: process.env.EXPO_PUBLIC_EAS_PROJECT_ID },
  },
});
