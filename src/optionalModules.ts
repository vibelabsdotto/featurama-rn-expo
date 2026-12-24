/* eslint-disable @typescript-eslint/no-require-imports */

/** The parts of the optional Expo packages this SDK uses, stable since Expo SDK 51. */
interface ImagePickerModule {
  launchImageLibraryAsync(options: {
    allowsMultipleSelection: boolean;
    selectionLimit: number;
    quality: number;
  }): Promise<{
    canceled: boolean;
    assets: { uri: string; mimeType?: string; width?: number; height?: number }[] | null;
  }>;
}

interface ImageManipulatorModule {
  manipulateAsync(
    uri: string,
    actions: { resize: { width?: number; height?: number } }[],
    options: { compress: number; format: 'jpeg' }
  ): Promise<{ uri: string; width: number; height: number }>;
}

interface NotificationPermissions {
  status: string;
  granted: boolean;
  canAskAgain: boolean;
  ios?: { status?: number };
}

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

interface ApplicationModule {
  getIosPushNotificationServiceEnvironmentAsync(): Promise<string | null>;
}

/**
 * A package can be installed while the running binary was built without its native part.
 * Metro reports a module that throws while loading as a fatal error, even inside try/catch,
 * so the native side is checked before the package is required.
 */
function hasExpoNativeModule(name: string): boolean {
  const { expo } = globalThis as { expo?: { modules?: Record<string, unknown> } };
  return expo?.modules?.[name] != null;
}

export function loadImagePicker(): ImagePickerModule | null {
  if (!hasExpoNativeModule('ExponentImagePicker')) return null;
  try {
    return require('expo-image-picker');
  } catch {
    return null;
  }
}

export function loadImageManipulator(): ImageManipulatorModule | null {
  if (!hasExpoNativeModule('ExpoImageManipulator')) return null;
  try {
    return require('expo-image-manipulator');
  } catch {
    return null;
  }
}

export function loadNotifications(): NotificationsModule | null {
  if (!hasExpoNativeModule('ExpoPushTokenManager')) return null;
  try {
    return require('expo-notifications');
  } catch {
    return null;
  }
}

export function loadApplication(): ApplicationModule | null {
  if (!hasExpoNativeModule('ExpoApplication')) return null;
  try {
    return require('expo-application');
  } catch {
    return null;
  }
}
