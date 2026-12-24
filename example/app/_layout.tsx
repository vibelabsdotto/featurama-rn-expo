// Root Layout - Featurama SDK Test App

import { Stack, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { FeaturamaProvider, useFeaturamaNotifications } from '@vibelabsdotto/featurama-rn-expo';
import { useThemeStore } from '@stores/themeStore';
import { AppProvider } from '@providers/AppProvider';
import { FEATURAMA_CONFIG } from '@/config';

function RootLayoutNav() {
  const isDark = useThemeStore((state) => state.isDark);
  const router = useRouter();

  // A tapped push opens the chat, the request, or the board for a finished request,
  // where the review card can appear.
  useFeaturamaNotifications((notification) => {
    if (notification.type === 'support_reply') {
      router.push('/support');
    } else if (notification.status === 'Done') {
      router.push({ pathname: '/featurama', params: { filter: 'done' } });
    } else {
      router.push({ pathname: '/featurama', params: { requestId: notification.requestId } });
    }
  });

  return (
    <>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="index" options={{ headerShown: false }} />
        <Stack.Screen name="featurama" options={{ presentation: 'modal', headerShown: true }} />
        <Stack.Screen name="support" options={{ presentation: 'modal', headerShown: true }} />
      </Stack>
    </>
  );
}

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <AppProvider>
          <FeaturamaProvider config={FEATURAMA_CONFIG}>
            <RootLayoutNav />
          </FeaturamaProvider>
        </AppProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
