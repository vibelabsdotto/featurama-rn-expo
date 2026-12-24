import type { JSX } from 'react';
import { useCallback, useEffect, useLayoutEffect, useMemo, useState } from 'react';
import { BackHandler, Pressable, View } from 'react-native';
import { useFocusEffect, useNavigation, useRouter } from 'expo-router';
import { FeatureRequestsScreen } from './ui/FeatureRequestsScreen';
import { SupportChatScreen } from './ui/SupportChatScreen';
import { createTheme } from './ui/theme/createTheme';
import { getStringsForLocale } from './ui/strings';
import { getDeviceLocale } from './ui/utils/locale';
import type { FeaturamaTheme } from './ui/theme/types';
import type { FeatureRequestsScreenProps, FeaturamaNavigationState, SupportChatScreenProps } from './ui/types';

function useCloseRoute(onClose?: () => void): () => void {
  const router = useRouter();
  return useCallback(() => {
    if (onClose) onClose();
    else if (router.canDismiss()) router.dismiss();
    else if (router.canGoBack()) router.back();
  }, [onClose, router]);
}

function useIsRouteFocused(): boolean {
  const [isFocused, setIsFocused] = useState(true);
  useFocusEffect(useCallback(() => {
    setIsFocused(true);
    return () => setIsFocused(false);
  }, []));
  return isFocused;
}

function headerOptions({ title, theme, isChild, label, onPress }: {
  title: string;
  theme: FeaturamaTheme;
  isChild: boolean;
  label: string;
  onPress: () => void;
}) {
  return {
    headerShown: true,
    title,
    headerStyle: { backgroundColor: theme.background },
    headerTintColor: theme.text,
    // PreventRemove sends native dismiss/back gestures to the internal view
    // first; on the list the host route can be dismissed as usual.
    gestureEnabled: true,
    headerBackVisible: false,
    // Native Stack already centers its custom header view with the title.
    headerLeft: () => (
      <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label}
        hitSlop={4}
        style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}>
        <View style={{ width: 20, height: 20, alignItems: 'center', justifyContent: 'center' }}>
          {isChild ? (
            <View style={{ width: 11, height: 11, marginLeft: 4, borderLeftWidth: 2,
              borderBottomWidth: 2, borderColor: theme.text, transform: [{ rotate: '45deg' }] }} />
          ) : (
            <>
              <View style={{ position: 'absolute', width: 16, height: 2,
                backgroundColor: theme.text, transform: [{ rotate: '45deg' }] }} />
              <View style={{ position: 'absolute', width: 16, height: 2,
                backgroundColor: theme.text, transform: [{ rotate: '-45deg' }] }} />
            </>
          )}
        </View>
      </Pressable>
    ),
  };
}

/** The standalone support chat as a route owned by Expo Router's native Stack. */
export function ExpoRouterSupportChatScreen(props: SupportChatScreenProps): JSX.Element {
  const navigation = useNavigation();
  const nativeHeader = navigation.getState()?.type === 'stack';
  const locale = useMemo(() => props.locale ?? getDeviceLocale(), [props.locale]);
  const strings = useMemo(() => getStringsForLocale(locale), [locale]);
  const theme = useMemo(() => ({ ...createTheme(props.accentColor, props.colorScheme), ...props.theme }),
    [props.accentColor, props.colorScheme, props.theme]);
  const onClose = useCloseRoute(props.onClose);
  const isFocused = useIsRouteFocused();

  useLayoutEffect(() => {
    if (!nativeHeader) return;
    navigation.setOptions(headerOptions({
      title: strings.supportTitle, theme, isChild: false, label: strings.close, onPress: onClose,
    }));
  }, [nativeHeader, navigation, onClose, theme, strings]);

  return (
    <SupportChatScreen
      {...props}
      locale={locale}
      onClose={onClose}
      isActive={isFocused && props.isActive !== false}
      nativeHeader={nativeHeader}
      safeAreaTop={nativeHeader ? 0 : props.safeAreaTop}
    />
  );
}

/**
 * Use inside a route owned by Expo Router's native Stack. Import this entry point
 * only in Expo Router apps; the package's default entry has no router dependency.
 * For RN Modal, Tabs, or other navigators, use FeatureRequestsScreen instead.
 */
export function ExpoRouterFeatureRequestsScreenBase(
  { usePreventRemove, ...props }: FeatureRequestsScreenProps & {
    usePreventRemove: (preventRemove: boolean, callback: () => void) => void;
  }
): JSX.Element {
  const navigation = useNavigation();
  const isStack = navigation.getState()?.type === 'stack';
  const locale = useMemo(() => props.locale ?? getDeviceLocale(), [props.locale]);
  const strings = useMemo(() => getStringsForLocale(locale), [locale]);
  const [view, setView] = useState<FeaturamaNavigationState | null>(null);
  const theme = useMemo(() => ({ ...createTheme(props.accentColor, props.colorScheme), ...props.theme }),
    [props.accentColor, props.colorScheme, props.theme]);
  const onClose = useCloseRoute(props.onClose);
  const isFocused = useIsRouteFocused();

  // Not a Stack: retain the SDK header, without overriding the host navigator.
  const nativeHeader = isStack;
  const onNavigationChange = useCallback((next: FeaturamaNavigationState) => setView(next), []);
  const isChild = nativeHeader && view != null && view.screen !== 'list';

  // Intercept native modal swipe/back while on an internal SDK view. The route
  // remains mounted; a create draft is never dropped by a native dismiss.
  usePreventRemove(Boolean(isChild), () => view?.onBack());

  useLayoutEffect(() => {
    if (!nativeHeader) return;
    const child = view?.screen !== 'list' && view != null;
    navigation.setOptions(headerOptions({
      title: view?.title ?? strings.title,
      theme,
      isChild: child,
      label: child ? strings.back : strings.close,
      onPress: child ? view.onBack : onClose,
    }));
  }, [nativeHeader, navigation, view, onClose, theme, strings]);

  useEffect(() => {
    if (!isChild) return;
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      view?.onBack();
      return true;
    });
    return () => subscription.remove();
  }, [isChild, view]);

  return (
    <FeatureRequestsScreen
      {...props}
      locale={locale}
      onClose={onClose}
      isActive={isFocused && props.isActive !== false}
      nativeHeader={nativeHeader}
      onNavigationChange={nativeHeader ? onNavigationChange : undefined}
      safeAreaTop={nativeHeader ? 0 : props.safeAreaTop}
    />
  );
}