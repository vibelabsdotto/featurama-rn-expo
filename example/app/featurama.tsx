import { useLocalSearchParams } from 'expo-router';
import type { RequestFilter } from '@vibelabsdotto/featurama-rn-expo';
import { ExpoRouterFeatureRequestsScreen } from '@vibelabsdotto/featurama-rn-expo/expo-router-v57';
import { useThemeStore } from '@stores/themeStore';

export default function FeaturamaRoute() {
  const isDark = useThemeStore((state) => state.isDark);
  const { requestId, filter } = useLocalSearchParams<{ requestId?: string; filter?: RequestFilter }>();
  return (
    <ExpoRouterFeatureRequestsScreen
      colorScheme={isDark ? 'dark' : 'light'}
      accentColor="#1395d6"
      initialRequestId={requestId}
      initialFilter={filter}
    />
  );
}
