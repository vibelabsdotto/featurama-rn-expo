# Changelog

## 0.1.6

### Fixed

- Android builds work again with React Native 0.88 and later, which new Expo SDK 58 apps use. Version 0.1.5 stopped with `Function invocation 'getCurrentActivity()' expected` in `FeaturamaInsetsModule.kt`. If you patched 0.1.5 with `patch-package`, delete that patch file.
- Release builds with Expo SDK 52 or 53 no longer crash when `expo-device`, `expo-localization` or `react-native-localize` is not installed. Before, the app closed with `Requiring unknown module`, or showed a blank screen with Expo SDK 52.
- Android builds work with React Native 0.76 (Expo SDK 52). Before, they stopped with a Kotlin error in `FeaturamaInsetsPackage.kt`.

The default `baseUrl` is still `https://api.featurama.app`.
