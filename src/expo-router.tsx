import type { JSX } from 'react';
import { usePreventRemove } from '@react-navigation/native';
import { ExpoRouterFeatureRequestsScreenBase } from './expo-router-common';
import type { FeatureRequestsScreenProps } from './ui/types';

export { ExpoRouterSupportChatScreen } from './expo-router-common';

/** Expo Router 5/6 adapter. For Expo SDK 57 use the /expo-router-v57 entry instead. */
export function ExpoRouterFeatureRequestsScreen(
  props: FeatureRequestsScreenProps
): JSX.Element {
  return <ExpoRouterFeatureRequestsScreenBase {...props} usePreventRemove={usePreventRemove} />;
}
