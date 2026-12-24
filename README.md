# @vibelabsdotto/featurama-rn-expo

Feature requests with votes and a support chat for React Native and Expo. The SDK comes with finished screens in 11 languages, light and dark mode, and a typed client for your own UI. It runs in Expo Go, development builds and plain React Native apps.

**Updating from 0.1.x? Read [Upgrade to 0.2.0](#upgrade-to-020) first. The default server has changed.**

## Set up with Expo

1. Install the packages:

   ```sh
   npx expo install @vibelabsdotto/featurama-rn-expo @react-native-async-storage/async-storage react-native-svg
   npx expo install expo-localization expo-image-picker expo-image-manipulator expo-notifications
   ```

   The second line is optional. Leave out what you do not need, see [Optional packages](#optional-packages).

2. Wrap your app in the provider. Use the project API key (`fm_live_…`) from the dashboard, not a developer token (`fm_dev_…`). Project keys are made for client apps.

   ```tsx
   // app/_layout.tsx
   import { Stack } from 'expo-router';
   import { FeaturamaProvider } from '@vibelabsdotto/featurama-rn-expo';

   const featurama = { apiKey: 'fm_live_…' };

   export default function RootLayout() {
     return (
       <FeaturamaProvider config={featurama}>
         <Stack>
           <Stack.Screen name="feedback" options={{ presentation: 'modal' }} />
           <Stack.Screen name="support" options={{ presentation: 'modal' }} />
         </Stack>
       </FeaturamaProvider>
     );
   }
   ```

3. Add the two screens. This is for Expo Router 57. Use `/expo-router` instead of `/expo-router-v57` for Router 5 and 6.

   ```tsx
   // app/feedback.tsx
   import { ExpoRouterFeatureRequestsScreen } from '@vibelabsdotto/featurama-rn-expo/expo-router-v57';

   export default function Feedback() {
     return <ExpoRouterFeatureRequestsScreen colorScheme="light" accentColor="#1395d6" />;
   }
   ```

   ```tsx
   // app/support.tsx
   import { ExpoRouterSupportChatScreen } from '@vibelabsdotto/featurama-rn-expo/expo-router-v57';

   export default function Support() {
     return <ExpoRouterSupportChatScreen colorScheme="light" accentColor="#1395d6" />;
   }
   ```

4. Open them with `router.push('/feedback')` and `router.push('/support')`. The feedback screen also has its own entry to the chat, so one button is enough to start.

Packages with native code need a new development build (`npx expo run:ios`, `npx expo run:android` or EAS Build).

## Set up with plain React Native

1. Install the packages and rebuild the app:

   ```sh
   npm install @vibelabsdotto/featurama-rn-expo @react-native-async-storage/async-storage react-native-svg
   npx pod-install
   ```

2. Show the screens anywhere in your app, for example in a `Modal` or a navigator:

   ```tsx
   import { FeaturamaProvider, FeatureRequestsScreen, SupportChatScreen } from '@vibelabsdotto/featurama-rn-expo';

   const featurama = { apiKey: 'fm_live_…' };

   export function Feedback({ onClose }: { onClose: () => void }) {
     return (
       <FeaturamaProvider config={featurama}>
         <FeatureRequestsScreen colorScheme="light" accentColor="#1395d6" onClose={onClose} />
       </FeaturamaProvider>
     );
   }
   ```

   `SupportChatScreen` takes the same `colorScheme`, `accentColor`, `locale`, `theme`, `onClose` and safe area props.

3. To allow images, pass your picker. This example uses `react-native-image-picker`:

   ```tsx
   import { launchImageLibrary } from 'react-native-image-picker';
   import type { ImagePickerFunction } from '@vibelabsdotto/featurama-rn-expo';

   const pickImages: ImagePickerFunction = async ({ limit }) => {
     const { assets = [] } = await launchImageLibrary({
       mediaType: 'photo', selectionLimit: limit, maxWidth: 2048, maxHeight: 2048, quality: 0.8,
     });
     return assets.flatMap(({ uri, type, width, height }) =>
       uri ? [{ uri, contentType: type, width, height }] : []);
   };

   <FeaturamaProvider config={featurama} pickImages={pickImages}>
   ```

For push notifications see [Without expo-notifications](#without-expo-notifications).

## Optional packages

The SDK works without all of these. It never forces a new native dependency on your app.

| Package | With it | Without it |
| --- | --- | --- |
| `expo-localization` or `react-native-localize` | Reliable device language | React Native's own language setting |
| `expo-image-picker` | Image button in chat and request form | Hidden, unless you pass `pickImages` |
| `expo-image-manipulator` | Images are scaled to 2048 px and sent as JPEG without metadata | Images are sent the way the picker returns them |
| `expo-notifications` | Push permission, token and taps are handled | No push, or register your own token |

## Support chat

The chat is for questions and problems. Feature wishes stay requests with votes. Every installation has one conversation per project. It is protected by a random token on the device, so reinstalling the app starts a new conversation.

- Messages appear at once. A failed message stays in the chat and is sent again with a tap, never twice.
- New replies load every 5 seconds while the chat is visible and the app is in the foreground.
- On Android the chat and the comment field work with `softwareKeyboardLayoutMode` `'pan'` and `'resize'`. The SDK sets the window's soft input mode while they are open and then restores yours. In Expo Go this native part is missing, so use `'resize'` there.
- Turn the chat on or off in the project dashboard. When it is off, the entry in the feedback screen disappears.
- If your navigator keeps screens mounted (tabs), pass `isActive={isFocused}`. The Expo Router screens do this themselves.

Show a badge in your own UI:

```tsx
import { useUnreadSupportCount } from '@vibelabsdotto/featurama-rn-expo';

const unread = useUnreadSupportCount();
```

The hook loads on mount and when the app returns to the foreground. Outside of React use `await client.getUnreadSupportCount()`.

## Tell Featurama who pays

`identify` adds details to the user's messages, requests and votes in your dashboard. Call it whenever you know something new:

```tsx
import { useEffect } from 'react';
import { useFeaturama } from '@vibelabsdotto/featurama-rn-expo';

const { client } = useFeaturama();

useEffect(() => {
  void client.identify({
    isPaying: customerInfo.activeSubscriptions.length > 0,
    plan: 'pro_yearly',
    customerId: customerInfo.originalAppUserId,
  });
}, [client, customerInfo]);
```

You can also set `name`, `email` and up to 20 `attributes`. Omitted fields stay as they are, `null` clears a field. With an email the user gets replies by mail when no push arrives. `identify` never throws. After a network failure the data is sent with the next SDK call. `isPaying` is information for you, not an entitlement check.

## Push notifications

With `expo-notifications` installed, the SDK asks for permission right after the user has sent the first message or request, never at app start. It then registers the token. Users get a push for support replies, comments and status changes.

- Expo push tokens are the default. They need an EAS project ID in your app config (`npx eas init`).
- `<FeaturamaProvider push="native">` registers the APNs or FCM token instead. Add your APNs or FCM credentials in the project dashboard.
- `<FeaturamaProvider push={false}>` turns this off.

Open the right screen after a tap:

```tsx
// app/_layout.tsx, in a component below FeaturamaProvider
import { useRouter } from 'expo-router';
import { useFeaturamaNotifications } from '@vibelabsdotto/featurama-rn-expo';

function RootNavigator() {
  const router = useRouter();
  useFeaturamaNotifications((notification) => {
    if (notification.type === 'support_reply') {
      router.push('/support');
    } else if (notification.status === 'Done') {
      // The board, where the review card can appear.
      router.push({ pathname: '/feedback', params: { filter: 'done' } });
    } else {
      router.push({ pathname: '/feedback', params: { requestId: notification.requestId } });
    }
  });
  return <Stack />;
}
```

```tsx
// app/feedback.tsx
const { requestId, filter } = useLocalSearchParams<{ requestId?: string; filter?: RequestFilter }>();

<ExpoRouterFeatureRequestsScreen
  colorScheme="light"
  accentColor="#1395d6"
  initialRequestId={requestId}
  initialFilter={filter}
/>
```

The hook also works when the tap started the app, and ignores all other notifications.

### Without expo-notifications

Register the token yourself and pass the data of a tapped notification to `parseFeaturamaNotification`:

```tsx
await client.registerPushToken({ provider: 'apns', token, environment: 'production' });
await client.registerPushToken({ provider: 'fcm', token });

messaging().onNotificationOpenedApp((message) => {
  const notification = parseFeaturamaNotification(message.data);
  if (notification?.type === 'support_reply') navigation.navigate('Support');
});
```

`client.unregisterPushToken('fcm')` stops push for this installation.

## Upgrade to 0.2.0

**Breaking: the default server is now `https://newapi.featurama.app`.** In 0.1.x it was `https://api.featurama.app`. The two instances do not share projects, requests or keys.

- Your key is from the new instance and you set `baseUrl: 'https://newapi.featurama.app'`: nothing breaks, you can remove `baseUrl`.
- Your key is from the old instance: create the project on the new instance and use its key. Until then keep the old server with `baseUrl: 'https://api.featurama.app'`. The board works there as before. Chat, images, `identify` and push are not available on the old server and stay hidden.

If the server rejects your key, development builds explain this once in the console.

`^0.1.x` ranges do not pick up 0.2.0. You decide when to update.

All existing props and exports work as before. Rebuild the native app once. In plain React Native the chat needs the updated native module for its secure token.

## Local example

`example/` is an Expo SDK 57 app linked to the package source. Copy `example/.env.example` to `example/.env.local`, insert a Preview project API key, then:

```sh
npm ci
cd example
npm ci
npm run typecheck
npm run ios
```

Run `npm run typecheck` and `npm run prepare` in the package root to verify the library and build distributable JS/types. Do not commit `example/.env.local` or real keys.

## Expo Router native Stack header (opt-in)

If your feedback screen is **itself an Expo Router Stack route**, import the matching optional entry point: `expo-router` for Router 5/6, or `expo-router-v57` for Router 57. The host owns the native header; the SDK updates its title and left action as the list, form and detail change. No Expo Router dependency is loaded from the default package entry.

```tsx
// app/_layout.tsx
<Stack.Screen name="featurama" options={{ presentation: 'modal', headerShown: true }} />

// app/featurama.tsx (Expo Router 57)
import { FeaturamaProvider } from '@vibelabsdotto/featurama-rn-expo';
import { ExpoRouterFeatureRequestsScreen } from '@vibelabsdotto/featurama-rn-expo/expo-router-v57';

export default function FeedbackRoute() {
  return (
    <FeaturamaProvider config={{ apiKey: 'YOUR_PUBLIC_API_KEY' }}>
      <ExpoRouterFeatureRequestsScreen colorScheme="light" accentColor="#1395d6" />
    </FeaturamaProvider>
  );
}
```

The list's native close action dismisses the route (or calls `onClose` if supplied). Form/detail use native back actions to return to the list; the form's submit control is in the scrollable body so it stays available without a second header. Android Back and an attempted iOS modal-dismiss gesture on a child view return to the list before the route can close; on the list, the gesture dismisses the route. Returning from an unfinished form discards its draft, but a header title/state update alone does not.

The support chat works the same way. It opens inside the feedback route with a native back action, or as its own route with `ExpoRouterSupportChatScreen`.

This mode requires an Expo Router **native Stack** route. In Tabs/other navigator contexts it falls back to the SDK header. Do not mount the opt-in entry point inside a React Native `Modal`: that modal is not a Stack route even if its parent is one. For a React Native `Modal`, or an app without Expo Router, use the normal `FeatureRequestsScreen` import and its existing SDK header. `example/` shows both modes, the chat, `identify` and push.

## API

### App language and failed writes

Pass `locale="de"` or `locale="en"` to `FeatureRequestsScreen` or either Expo Router adapter to follow your app's language selection. The public `SupportedLocale` type also includes `fr`, `es`, `pt`, `it`, `nl`, `pl`, `ja`, `ko`, and `zh`. Omitting `locale` retains device-language detection. Updating the prop updates UI strings, comment dates, status labels and native Back/Close accessibility labels without remounting the screen or clearing a draft.

Request and comment submission show a localized alert when a write fails and preserve the draft. Only a resolved write clears the form. In-flight submissions and votes use synchronous guards to ignore repeated taps; after failure, retry is manual. The SDK does not automatically retry writes or expose server error payloads to users. A timeout can occur after the server accepted a write, so a later manual retry is not an exactly-once guarantee.

`FeaturamaClient` exposes `getConfig`, `getRequests`, `createRequest`, `updateRequest`, `toggleVote`, `getComments`, `addComment`, comment voting, `identify`, `uploadImage`, `getSupportConversation`, `sendSupportMessage`, `markSupportRead`, `getUnreadSupportCount`, `registerPushToken` and `unregisterPushToken`. Get it with `useFeaturama()` or create one with `new FeaturamaClient(config)`. See `src/types/index.ts` for input and output types.

In a custom UI pass `await client.getIdentifier()` as `submitterIdentifier` and `voterIdentifier`. Then requests, chat, `identify` and push belong to the same user.

### Review prompt after a shipped request

Set the App Store and Google Play links in the project dashboard. `getConfig()` returns them as `reviewLinks: { appStoreUrl, playStoreUrl }`. Older servers omit the field.

When a request this device submitted or voted for has moved to Done since the last board visit, the board shows a dismissible card at the top of the list, also when the open tab is empty: "Your idea is live", the request title and a "Rate the app" button. The button opens the App Store review page on iOS and the Google Play listing on Android. Other platforms, or a missing link for the running platform, get no card. Each request shows the card once, and a device sees at most one card every 90 days. Both count from the moment the card is on screen. The first board visit only records which requests are already done. Declined requests never trigger it.

The SDK never calls the native review prompt. To use it, pass `onRequestShipped`. It fires under the same rules, also when no store link is set:

```tsx
import * as StoreReview from 'expo-store-review';

<FeatureRequestsScreen
  colorScheme="light"
  accentColor="#4cb211"
  onRequestShipped={() => { void StoreReview.requestReview(); }}
/>
```

A push about a finished request should open the board, not the request, so the card can appear. The example under [Push notifications](#push-notifications) does this.

### Loading requests with an asynchronous identity

The bundled screen waits for its persisted device identity before fetching requests, so own pending requests remain visible. Identity-storage failures show a retry action instead of fetching anonymously.

Custom UIs can defer `useRequests` in the same way:

```tsx
const requests = useRequests({
  submitterIdentifier: voterId ?? undefined,
  enabled: voterId != null,
});
```

`enabled` defaults to `true`. When `false`, automatic fetching, `refetch`, and `fetchNextPage` are paused. Changing the client, filter, page size, identity, or enabled state resets the list and invalidates in-flight responses. Within the same query, only the most recently started fetch may update data, errors, and loading state.

## Maintainer CI and releases

CI uses Woodpecker at `https://ci.vibelabs.to`, not GitHub Actions. The coordinator runs on Coolify; workflows target the isolated Linux laptop VM with `role=release` and `platform=linux/amd64`. The laptop must be running and awake. Jobs remain queued while the worker is unavailable.

`.woodpecker/ci.yaml` checks pushes and manual runs on `main`. It clones the exact event commit, installs SDK/example dependencies with lifecycle scripts disabled, typechecks both projects, explicitly builds the SDK, and checks the contents and SHA512 of the generated tarball. Build images and the Git clone plugin are digest-pinned. Pull requests cannot start jobs on this worker.

A stable `vVERSION` tag also publishes the exact checked tarball. Commit and push the package version and lockfile to `main` before pushing the corresponding tag. The release guards require the tag, package version and commit to match, and verify the commit is reachable from remote `main`. They reject prereleases, downgrades, archive changes, and already-published versions with different compressed bytes. An identical existing release is verified instead of published again. A failed or ambiguous npm write is followed by registry reads, never an automatic second publication attempt.

The package-scoped `npm_token` repository secret is restricted to tag events and injected only into the publish step. Its image is digest-pinned in YAML, not enforced by a Secret Image filter: Woodpecker 3.18.1 supports those filters for plugins, not normal script steps. No npm credentials are supplied to install/build or branch verification. Repository maintainers able to change pipeline configuration remain trusted.

The publisher runs from a fresh exact-SHA checkout outside the builder-writable workspace. The YAML-inline bootstrap fetches this source from the fixed public repository with a credential-free Git environment. Builder scripts, dependencies and configuration are never executed in the secret-bearing container. It independently checks remote-main/tag ancestry and reads the archive only as data, comparing packaged source and native files with the trusted checkout. Generated JavaScript and declarations are structurally checked, not executed. Ordinary `main` pushes exercise this isolated archive verification without a token or registry write.

Publication disables lifecycle scripts and verifies the public version, `latest` tag, and downloaded tarball afterward. Renew the granular npm token before it expires. npm has announced removal of granular-token direct publishing in January 2027; continued publishing will require a separately approved supported OIDC publisher or stage-only automation with maintainer promotion.

Install the Woodpecker CLI, authenticate through its official browser flow, then use:

```sh
woodpecker-cli setup --context vibelabs --server https://ci.vibelabs.to
woodpecker-cli info
woodpecker-cli repo show vibelabsdotto/featurama-rn-expo
woodpecker-cli pipeline ls vibelabsdotto/featurama-rn-expo
woodpecker-cli pipeline queue
woodpecker-cli lint --strict .woodpecker/ci.yaml
```

macOS CLI tokens are stored in Keychain, not the context JSON. Do not put administrative CLI tokens in the worker VM. A manual check can be queued with `woodpecker-cli pipeline create --branch main vibelabsdotto/featurama-rn-expo`; this does not publish. `.ci-artifacts/` is ignored local build output, not package source. Rebuilding historical `0.1.5` with the newer pinned npm toolchain can produce different gzip bytes despite identical uncompressed files, so the existing-version integrity guard intentionally refuses to republish it.

MIT © VibeLabs.
