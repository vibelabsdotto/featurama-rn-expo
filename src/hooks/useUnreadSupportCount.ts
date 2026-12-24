import { useEffect, useSyncExternalStore } from 'react';
import { AppState } from 'react-native';
import { useFeaturama } from './useFeaturama';

/**
 * Number of unread developer messages, for a badge in the host app.
 * Loads on mount and whenever the app returns to the foreground, and drops to 0 when the user
 * opens the chat. Call `client.getUnreadSupportCount()` to refresh it at any other time.
 *
 * @example
 * ```tsx
 * const unread = useUnreadSupportCount();
 * return <Button title={unread > 0 ? `Support (${unread})` : 'Support'} onPress={openChat} />;
 * ```
 */
export function useUnreadSupportCount({ enabled = true }: { enabled?: boolean } = {}): number {
  const { client } = useFeaturama();
  const { unreadCount } = useSyncExternalStore(client.support.subscribe, client.support.getState);

  useEffect(() => {
    if (!enabled) return;
    const refresh = () => {
      client.getUnreadSupportCount().catch(() => {
        // Keep the last known count while offline.
      });
    };
    refresh();
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') refresh();
    });
    return () => subscription.remove();
  }, [client, enabled]);

  return unreadCount;
}
