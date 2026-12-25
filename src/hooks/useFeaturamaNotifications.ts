import { useEffect, useRef } from 'react';
import { loadNotifications } from '../expoNotifications';
import { parseFeaturamaNotification } from '../push';
import type { FeaturamaNotification } from '../types';

let lastHandled: unknown = null;

function responseKey(response: unknown): string {
  const { notification } = response as { notification?: { date?: number; request?: { identifier?: string } } };
  return `${notification?.request?.identifier}|${notification?.date}`;
}

/**
 * Calls `onOpen` when the user taps a Featurama push notification, also when the tap started
 * the app. Other notifications are ignored. Needs expo-notifications; without it, pass the data
 * of a tapped notification to `parseFeaturamaNotification` yourself.
 *
 * Use it in a component below your navigator's root, so that `onOpen` can navigate.
 */
export function useFeaturamaNotifications(onOpen: (notification: FeaturamaNotification) => void): void {
  const onOpenRef = useRef(onOpen);
  onOpenRef.current = onOpen;

  useEffect(() => {
    const notifications = loadNotifications();
    if (!notifications) return;
    let active = true;

    const handle = (response: unknown) => {
      const notification = parseFeaturamaNotification(response);
      // The tap that started the app can arrive through both paths below.
      if (!active || !notification || lastHandled === responseKey(response)) return;
      lastHandled = responseKey(response);
      onOpenRef.current(notification);
      notifications.clearLastNotificationResponseAsync?.().catch(() => {});
    };
    const subscription = notifications.addNotificationResponseReceivedListener(handle);
    notifications.getLastNotificationResponseAsync().then(handle).catch(() => {});

    return () => {
      active = false;
      subscription.remove();
    };
  }, []);
}
