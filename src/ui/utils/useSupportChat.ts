import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import { AppState } from 'react-native';
import { FeaturamaError, FeaturamaErrorCode } from '../../errors';
import { useFeaturama } from '../../hooks/useFeaturama';
import { enablePush } from '../../push';
import type { LocalImage } from '../../uploads';
import type { SupportListItem } from '../components/SupportMessageItem';
import type { FeaturamaStrings } from '../strings/en';
import type { SupportedLocale } from './locale';

const POLL_INTERVAL = 5000;

type SupportStatus = 'loading' | 'ready' | 'offline' | 'error' | 'unavailable';

function statusOf(error: unknown): SupportStatus {
  switch (error instanceof FeaturamaError ? error.code : null) {
    case FeaturamaErrorCode.NETWORK_ERROR:
    case FeaturamaErrorCode.TIMEOUT:
      return 'offline';
    case FeaturamaErrorCode.NOT_FOUND:
    case FeaturamaErrorCode.FORBIDDEN:
      return 'unavailable';
    default:
      return 'error';
  }
}

export function useIsAppActive(): boolean {
  const [isActive, setIsActive] = useState(AppState.currentState !== 'background');
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => setIsActive(state === 'active'));
    return () => subscription.remove();
  }, []);
  return isActive;
}

function formatDay(day: Date, locale: SupportedLocale, strings: FeaturamaStrings): string {
  const now = new Date();
  const yesterday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);
  if (day.toDateString() === now.toDateString()) return strings.today;
  if (day.toDateString() === yesterday.toDateString()) return strings.yesterday;
  return new Intl.DateTimeFormat(locale, {
    day: 'numeric',
    month: 'long',
    ...(day.getFullYear() === now.getFullYear() ? {} : { year: 'numeric' }),
  }).format(day);
}

export function useSupportChat(isVisible: boolean, locale: SupportedLocale, strings: FeaturamaStrings): {
  /** Newest first, for an inverted list */
  items: SupportListItem[];
  status: SupportStatus;
  send: (content: string, images: LocalImage[]) => void;
  retry: (clientMessageId: string) => void;
} {
  const { client, push = 'expo' } = useFeaturama();
  const store = client.support;
  const { messages, outbox } = useSyncExternalStore(store.subscribe, store.getState);
  const [status, setStatus] = useState<SupportStatus>('loading');
  const isAppActive = useIsAppActive();
  const isPolling = isVisible && isAppActive;

  useEffect(() => {
    if (!isPolling) return;
    let active = true;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let isFirst = true;
    const poll = async () => {
      let next: SupportStatus = 'ready';
      try {
        await store.sync(client, isFirst);
        isFirst = false;
      } catch (error) {
        next = statusOf(error);
      }
      if (!active) return;
      setStatus(next);
      if (next !== 'unavailable') timer = setTimeout(poll, POLL_INTERVAL);
    };
    void poll();
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [client, store, isPolling]);

  const afterDelivery = useCallback((isDelivered: boolean) => {
    if (isDelivered) void enablePush(client, push, locale);
  }, [client, push, locale]);

  const send = useCallback((content: string, images: LocalImage[]) => {
    void store.send(client, content, images).then(afterDelivery);
  }, [client, store, afterDelivery]);

  const retry = useCallback((clientMessageId: string) => {
    void store.retry(client, clientMessageId).then(afterDelivery);
  }, [client, store, afterDelivery]);

  const items = useMemo(() => {
    const all: Omit<SupportListItem, 'dateLabel'>[] = [
      ...messages.map((message) => ({
        // The same key before and after delivery keeps the bubble in place.
        key: message.clientMessageId ?? message.id,
        isOwn: message.role === 'user',
        content: message.content,
        imageUris: message.attachments.map(({ url }) => url),
        createdAt: message.createdAt,
        delivery: 'sent' as const,
      })),
      ...outbox.map((message) => ({
        key: message.clientMessageId,
        isOwn: true,
        content: message.content,
        imageUris: message.images.map(({ uri }) => uri),
        createdAt: message.createdAt,
        delivery: message.failed ? 'failed' as const : 'sending' as const,
      })),
    ];
    let previousDay = '';
    return all.map((item) => {
      const date = new Date(item.createdAt);
      const day = date.toDateString();
      const isNewDay = day !== previousDay && !Number.isNaN(date.getTime());
      previousDay = day;
      return { ...item, dateLabel: isNewDay ? formatDay(date, locale, strings) : null };
    }).reverse();
  }, [messages, outbox, locale, strings]);

  return { items, status, send, retry };
}
