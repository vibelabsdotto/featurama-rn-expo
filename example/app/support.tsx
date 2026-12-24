import { ExpoRouterSupportChatScreen } from '@vibelabsdotto/featurama-rn-expo/expo-router-v57';
import { useThemeStore } from '@stores/themeStore';

export default function SupportRoute() {
  const isDark = useThemeStore((state) => state.isDark);
  return (
    <ExpoRouterSupportChatScreen
      colorScheme={isDark ? 'dark' : 'light'}
      accentColor="#1395d6"
    />
  );
}
