import type { JSX } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useTheme } from '../theme/ThemeContext';
import { ChatBubbleIcon, ChevronRightIcon } from '../icons';
import type { FeaturamaStrings } from '../strings/en';

interface SupportEntryProps {
  unreadCount: number;
  strings: FeaturamaStrings;
  onPress: () => void;
}

export function SupportEntry({ unreadCount, strings, onPress }: SupportEntryProps): JSX.Element {
  const theme = useTheme();

  return (
    <TouchableOpacity
      activeOpacity={0.7}
      onPress={onPress}
      style={[styles.container, { backgroundColor: theme.card, borderColor: theme.border }]}
      accessibilityRole="button"
      accessibilityLabel={unreadCount > 0
        ? `${strings.supportEntry}. ${strings.supportUnread.replace('{count}', String(unreadCount))}`
        : strings.supportEntry}
    >
      <ChatBubbleIcon size={20} color={theme.accent} />
      <Text maxFontSizeMultiplier={1.8} style={[styles.label, { color: theme.text }]}>{strings.supportEntry}</Text>
      {unreadCount > 0 && (
        <View style={[styles.badge, { backgroundColor: theme.accent }]}>
          <Text maxFontSizeMultiplier={1.8} style={[styles.badgeText, { color: theme.accentForeground }]}>
            {unreadCount > 99 ? '99+' : unreadCount}
          </Text>
        </View>
      )}
      <ChevronRightIcon size={18} color={theme.textSecondary} />
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    minHeight: 48,
    marginTop: 12,
    marginHorizontal: 16,
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 12,
    borderWidth: 1,
  },
  label: {
    flex: 1,
    fontSize: 15,
    fontWeight: '500',
  },
  badge: {
    minWidth: 22,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 11,
    alignItems: 'center',
  },
  badgeText: {
    fontSize: 12,
    fontWeight: '700',
  },
});
