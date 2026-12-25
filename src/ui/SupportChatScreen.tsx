import type { JSX } from 'react';
import { useMemo, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { useFeaturama } from '../hooks/useFeaturama';
import { createTheme } from './theme/createTheme';
import { ThemeContext } from './theme/ThemeContext';
import { getStringsForLocale } from './strings';
import { getDeviceLocale } from './utils/locale';
import { useAutoInsets } from './utils/useAutoInsets';
import { useProjectConfig } from './utils/useProjectConfig';
import { BottomInsetProbe } from './components/BottomInsetProbe';
import { Header } from './components/Header';
import { SupportChat, SupportUnavailable } from './components/SupportChat';
import type { SupportChatScreenInternalProps } from './types';

/** The support chat on its own, without the feature request board. */
export function SupportChatScreen({
  colorScheme,
  accentColor,
  locale: appLocale,
  onClose,
  safeAreaTop,
  safeAreaBottom,
  keyboardVerticalOffset,
  isActive = true,
  nativeHeader = false,
  theme: themeOverrides,
}: SupportChatScreenInternalProps): JSX.Element {
  const theme = useMemo(
    () => ({ ...createTheme(accentColor, colorScheme), ...themeOverrides }),
    [accentColor, colorScheme, themeOverrides]
  );
  const [coveredBottom, setCoveredBottom] = useState(0);
  const insets = useAutoInsets(safeAreaTop, safeAreaBottom, coveredBottom);
  const locale = useMemo(() => appLocale ?? getDeviceLocale(), [appLocale]);
  const strings = useMemo(() => getStringsForLocale(locale), [locale]);
  const { client } = useFeaturama();
  const { config, isSettled } = useProjectConfig(client);

  return (
    <ThemeContext.Provider value={theme}>
      <View style={[styles.container, { backgroundColor: theme.background }]}>
        {!nativeHeader && (
          <Header title={strings.supportTitle} strings={strings} onClose={onClose} insetTop={insets.top} />
        )}
        {!isSettled ? (
          <ActivityIndicator size="large" color={theme.accent} style={styles.container} />
        ) : config && !config.support?.enabled ? (
          <SupportUnavailable strings={strings} />
        ) : (
          <SupportChat
            config={config}
            isVisible={isActive}
            locale={locale}
            strings={strings}
            insetBottom={insets.bottom}
            keyboardVerticalOffset={keyboardVerticalOffset ?? 0}
          />
        )}
        {safeAreaBottom === undefined && <BottomInsetProbe onChange={setCoveredBottom} />}
      </View>
    </ThemeContext.Provider>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
});
