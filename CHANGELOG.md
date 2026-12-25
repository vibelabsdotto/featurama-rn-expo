# Changelog

## 0.2.0

### Breaking

- The default `baseUrl` is now `https://newapi.featurama.app` (before: `https://api.featurama.app`). The two instances do not share projects or keys. With a key of the old instance, set `baseUrl: 'https://api.featurama.app'` or move the project to the new instance. `^0.1.x` ranges do not pick up this version.

### Added

- Review card on the board after a submitted or voted request has shipped, and the `onRequestShipped` callback.
- Support chat: `SupportChatScreen`, `ExpoRouterSupportChatScreen` and a separate entry with unread badge in `FeatureRequestsScreen`.
- `useUnreadSupportCount` and `client.getUnreadSupportCount()`.
- Images in the chat and in feature requests, with full-screen preview. Uses `expo-image-picker` and `expo-image-manipulator` when installed, or your own picker through `pickImages`.
- `client.identify()` for paying status, plan, customer ID, name, email and attributes.
- Push notifications through `expo-notifications` when installed, or with your own token. `useFeaturamaNotifications` and `parseFeaturamaNotification` handle taps.
- `initialRequestId`, `initialFilter` and `isActive` props.
- `client.getIdentifier()` for custom UIs.

All new packages are optional. On a server without the new features the SDK behaves like 0.1.x.

### Changed

- In Expo Go the screens keep clear of the status bar and the home indicator. Without the SDK's native module the insets come from `react-native-safe-area-context`.
- The native module also creates the secure token for the chat. Rebuild plain React Native apps.
- Android: the comment field stays directly above the keyboard in apps with `softwareKeyboardLayoutMode: 'pan'`. While a comment or chat field is open, the native module sets the window's soft input mode and then restores yours. Rebuild the app for this.
- Android without edge-to-edge: the comment field is no longer pushed up twice in a React Native `Modal`, and the screens no longer add space for system bars the window already keeps clear.
- iOS: a native tab bar, for example `NativeTabs` in the default template of Expo SDK 58, no longer covers the comment field, the chat field and the button for a new request. The screens read the height from `react-native-safe-area-context` when it is installed. `safeAreaBottom` still replaces the detected value, so you can remove a value you only set for the tab bar.
- Long request titles wrap before the comment bubble on the board.
- The button for a new request has a localized accessibility label.

## 0.1.6

### Fixed

- Android builds work again with React Native 0.88 and later, which new Expo SDK 58 apps use. Version 0.1.5 stopped with `Function invocation 'getCurrentActivity()' expected` in `FeaturamaInsetsModule.kt`. If you patched 0.1.5 with `patch-package`, delete that patch file.
- Release builds with Expo SDK 52 or 53 no longer crash when `expo-device`, `expo-localization` or `react-native-localize` is not installed. Before, the app closed with `Requiring unknown module`, or showed a blank screen with Expo SDK 52.
- Android builds work with React Native 0.76 (Expo SDK 52). Before, they stopped with a Kotlin error in `FeaturamaInsetsPackage.kt`.

The default `baseUrl` is still `https://api.featurama.app`.
