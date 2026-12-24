import type { JSX } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useTheme } from '../theme/ThemeContext';
import { AttachmentImages } from './AttachmentImages';
import type { FeaturamaStrings } from '../strings/en';
import type { SupportedLocale } from '../utils/locale';

/** A delivered message or one from the outbox. */
export interface SupportListItem {
  key: string;
  isOwn: boolean;
  content: string;
  imageUris: string[];
  createdAt: string;
  delivery: 'sent' | 'sending' | 'failed';
  /** Set on the first message of a day. */
  dateLabel: string | null;
}

interface SupportMessageItemProps {
  item: SupportListItem;
  locale: SupportedLocale;
  strings: FeaturamaStrings;
  onRetry: (clientMessageId: string) => void;
}

export function SupportMessageItem({ item, locale, strings, onRetry }: SupportMessageItemProps): JSX.Element {
  const theme = useTheme();
  const { isOwn, content, imageUris, delivery, dateLabel } = item;
  const date = new Date(item.createdAt);
  const time = Number.isNaN(date.getTime())
    ? '' : new Intl.DateTimeFormat(locale, { hour: '2-digit', minute: '2-digit' }).format(date);

  return (
    <View>
      {dateLabel !== null && (
        <Text style={[styles.date, { color: theme.textSecondary }]} accessibilityRole="header">{dateLabel}</Text>
      )}
      <View style={[styles.container, isOwn && styles.ownContainer]}>
        {imageUris.length > 0 && <AttachmentImages uris={imageUris} strings={strings} alignRight={isOwn} />}
        {content ? (
          <View style={[
            styles.bubble,
            isOwn && styles.ownBubble,
            {
              backgroundColor: isOwn ? theme.accent : theme.card,
              borderColor: isOwn ? theme.accent : theme.border,
            },
            delivery !== 'sent' && styles.undelivered,
          ]}>
            <Text
              selectable
              style={[styles.content, { color: isOwn ? theme.accentForeground : theme.text }]}
              accessibilityLabel={`${isOwn ? strings.youBadge : strings.developerBadge}: ${content}`}
            >
              {content}
            </Text>
          </View>
        ) : null}
        {delivery === 'failed' ? (
          <TouchableOpacity
            onPress={() => onRetry(item.key)}
            style={styles.retryButton}
            accessibilityRole="button"
          >
            <Text style={[styles.meta, styles.retryText]}>{strings.supportFailed}</Text>
          </TouchableOpacity>
        ) : (
          <Text style={[styles.meta, { color: theme.textSecondary }]}>
            {delivery === 'sending' ? strings.supportSending : time}
          </Text>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  date: {
    fontSize: 12,
    fontWeight: '600',
    textAlign: 'center',
    marginTop: 8,
    marginBottom: 14,
  },
  container: {
    alignSelf: 'flex-start',
    alignItems: 'flex-start',
    maxWidth: '82%',
    marginBottom: 12,
    gap: 4,
  },
  ownContainer: {
    alignSelf: 'flex-end',
    alignItems: 'flex-end',
  },
  bubble: {
    borderWidth: 1,
    borderRadius: 15,
    borderBottomLeftRadius: 5,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  ownBubble: {
    borderBottomLeftRadius: 15,
    borderBottomRightRadius: 5,
  },
  undelivered: {
    opacity: 0.6,
  },
  content: {
    fontSize: 15,
    lineHeight: 21,
  },
  meta: {
    fontSize: 11,
    marginHorizontal: 7,
  },
  retryButton: {
    minHeight: 44,
    justifyContent: 'center',
  },
  retryText: {
    color: '#ef4444',
    fontSize: 13,
    fontWeight: '600',
  },
});
