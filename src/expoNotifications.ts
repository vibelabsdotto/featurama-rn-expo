import { hasExpoNativeModule } from './optionalModules';

interface NotificationPermissions {
  status: string;
  granted: boolean;
  canAskAgain: boolean;
  ios?: { status?: number };
}

/** The parts of the package this SDK uses, stable since Expo SDK 51. */
interface NotificationsModule {
  getPermissionsAsync(): Promise<NotificationPermissions>;
  requestPermissionsAsync(): Promise<NotificationPermissions>;
  getExpoPushTokenAsync(): Promise<{ data: string }>;
  getDevicePushTokenAsync(): Promise<{ type: string; data: unknown }>;
  getNotificationChannelsAsync(): Promise<unknown[]>;
  setNotificationChannelAsync(id: string, channel: { name: string; importance: number }): Promise<unknown>;
  addNotificationResponseReceivedListener(listener: (response: unknown) => void): { remove(): void };
  getLastNotificationResponseAsync(): Promise<unknown>;
  clearLastNotificationResponseAsync?(): Promise<void>;
}

/** The only optional package in this file, see `optionalModules.ts`. */
export function loadNotifications(): NotificationsModule | null {
  if (!hasExpoNativeModule('ExpoPushTokenManager')) return null;
  try {
    return require('expo-notifications');
  } catch {
    return null;
  }
}
