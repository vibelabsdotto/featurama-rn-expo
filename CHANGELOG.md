# Changelog

## 0.1.6

### Fixed

- Android builds work again with React Native 0.88 and later, which new Expo SDK 58 apps use. Version 0.1.5 stopped with `Function invocation 'getCurrentActivity()' expected` in `FeaturamaInsetsModule.kt`. If you patched 0.1.5 with `patch-package`, delete that patch file.

Nothing else changed since 0.1.5. The default `baseUrl` is still `https://api.featurama.app`.
