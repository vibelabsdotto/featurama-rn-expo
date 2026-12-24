import type { JSX } from 'react';
import { useState } from 'react';
import { ActivityIndicator, FlatList, Platform, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { useTheme } from '../theme/ThemeContext';
import { ImageIcon, SendIcon } from '../icons';
import { ImageStrip } from './ImageStrip';
import { SupportMessageItem } from './SupportMessageItem';
import { useImageAttachments } from '../utils/useImageAttachments';
import { useKeyboardOverlap } from '../utils/useKeyboardOverlap';
import { useSupportChat } from '../utils/useSupportChat';
import type { ProjectConfig } from '../../types';
import type { FeaturamaStrings } from '../strings/en';
import type { SupportedLocale } from '../utils/locale';

const MAX_LENGTH = 5000;
const DEFAULT_MAX_IMAGES = 5;

interface SupportChatProps {
  /** Null when it could not be loaded. Text messages still work then. */
  config: ProjectConfig | null;
  /** False while another screen covers the chat. Pauses polling. */
  isVisible: boolean;
  locale: SupportedLocale;
  strings: FeaturamaStrings;
  insetBottom: number;
  keyboardVerticalOffset: number;
}

export function SupportChat({
  config,
  isVisible,
  locale,
  strings,
  insetBottom,
  keyboardVerticalOffset,
}: SupportChatProps): JSX.Element {
  const theme = useTheme();
  const [content, setContent] = useState('');
  const { items, status, send, retry } = useSupportChat(isVisible, locale, strings);
  const uploads = config?.uploads;
  const attachments = useImageAttachments(uploads, uploads?.maxPerMessage ?? DEFAULT_MAX_IMAGES, strings);
  const { overlap, onLayout } = useKeyboardOverlap(keyboardVerticalOffset, isVisible);
  const canSend = Boolean(content.trim() || attachments.images.length > 0) && !attachments.isPicking;
  const canAttach = !attachments.isFull && !attachments.isPicking;

  if (status === 'unavailable') return <SupportUnavailable strings={strings} />;

  const handleSend = () => {
    if (!canSend) return;
    send(content.trim(), attachments.images);
    setContent('');
    attachments.clear();
  };

  return (
    <View style={styles.container} onLayout={onLayout}>
      {(status === 'offline' || status === 'error') && (
        <View style={[styles.banner, { backgroundColor: theme.warningLight }]} accessibilityLiveRegion="polite">
          <Text style={[styles.bannerText, { color: theme.warningText }]}>
            {status === 'offline' ? strings.supportOffline : strings.error}
          </Text>
        </View>
      )}

      {items.length > 0 ? (
        <FlatList
          inverted
          data={items}
          keyExtractor={(item) => item.key}
          renderItem={({ item }) => (
            <SupportMessageItem item={item} locale={locale} strings={strings} onRetry={retry} />
          )}
          style={styles.container}
          contentContainerStyle={styles.listContent}
          keyboardDismissMode="interactive"
          keyboardShouldPersistTaps="handled"
        />
      ) : status === 'loading' ? (
        <View style={[styles.container, styles.centered]}>
          <ActivityIndicator size="large" color={theme.accent} />
        </View>
      ) : (
        <ScrollView
          style={styles.container}
          contentContainerStyle={styles.centered}
          keyboardShouldPersistTaps="handled"
        >
          <Text style={[styles.emptyTitle, { color: theme.text }]}>{strings.supportEmpty}</Text>
          <Text style={[styles.emptyHint, { color: theme.textSecondary }]}>{strings.supportEmptyHint}</Text>
        </ScrollView>
      )}

      <View style={[styles.composer, {
        backgroundColor: theme.card,
        borderColor: theme.border,
        marginBottom: overlap,
        paddingBottom: Platform.OS === 'ios' && overlap > 0 ? 12 : Math.max(insetBottom, 12),
      }]}>
        <ImageStrip images={attachments.images} strings={strings} onRemove={attachments.remove} />
        <View style={styles.composerRow}>
          {attachments.isAvailable && (
            <TouchableOpacity
              style={[styles.button, !canAttach && styles.disabled]}
              onPress={() => void attachments.pick()}
              disabled={!canAttach}
              accessibilityRole="button"
              accessibilityLabel={strings.addImage}
            >
              {attachments.isPicking
                ? <ActivityIndicator size="small" color={theme.accent} />
                : <ImageIcon size={24} color={theme.accent} />}
            </TouchableOpacity>
          )}
          <TextInput
            style={[styles.input, { color: theme.text, backgroundColor: theme.background, borderColor: theme.border }]}
            placeholder={strings.supportPlaceholder}
            placeholderTextColor={theme.textSecondary}
            accessibilityLabel={strings.supportPlaceholder}
            value={content}
            onChangeText={setContent}
            multiline
            maxLength={MAX_LENGTH}
          />
          <TouchableOpacity
            style={[styles.button, { backgroundColor: canSend ? theme.accent : theme.accentLight }]}
            onPress={handleSend}
            disabled={!canSend}
            accessibilityRole="button"
            accessibilityLabel={strings.supportSend}
            accessibilityState={{ disabled: !canSend }}
          >
            <SendIcon size={18} color={canSend ? theme.accentForeground : theme.textSecondary} />
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
}

export function SupportUnavailable({ strings }: { strings: FeaturamaStrings }): JSX.Element {
  const theme = useTheme();
  return (
    <View style={[styles.container, styles.centered]}>
      <Text style={[styles.emptyHint, { color: theme.textSecondary }]}>{strings.supportUnavailable}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  banner: {
    paddingVertical: 8,
    paddingHorizontal: 16,
  },
  bannerText: {
    fontSize: 13,
    fontWeight: '500',
    textAlign: 'center',
  },
  listContent: {
    padding: 16,
  },
  centered: {
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 32,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '600',
    textAlign: 'center',
  },
  emptyHint: {
    fontSize: 15,
    lineHeight: 21,
    marginTop: 8,
    textAlign: 'center',
  },
  composer: {
    borderTopWidth: 1,
    paddingTop: 12,
    paddingHorizontal: 12,
    gap: 10,
  },
  composerRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 8,
  },
  input: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 22,
    paddingHorizontal: 16,
    paddingTop: 11,
    paddingBottom: 11,
    fontSize: 16,
    minHeight: 44,
    maxHeight: 120,
  },
  button: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  disabled: {
    opacity: 0.4,
  },
});
