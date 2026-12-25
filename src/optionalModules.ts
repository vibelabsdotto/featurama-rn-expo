/* eslint-disable @typescript-eslint/no-require-imports */
import { Platform, TurboModuleRegistry } from 'react-native';
import type { TurboModule } from 'react-native';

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

interface ExpoModulesCore extends TurboModule {
  installModules(): void;
}

/**
 * A package can be missing, or installed while the running binary was built without its native part.
 * Metro reports a module that is unknown (Expo SDK 52 and 53) or throws while loading as a fatal
 * error, even inside try/catch, so the native side is checked before the package is required.
 */
export function hasExpoNativeModule(name: string): boolean {
  const global = globalThis as { expo?: { modules?: Record<string, unknown> } };
  // Expo packages install this object on first import. Nothing may have imported one yet.
  if (!global.expo && Platform.OS !== 'web') {
    TurboModuleRegistry.get<ExpoModulesCore>('ExpoModulesCore')?.installModules();
  }
  return global.expo?.modules?.[name] != null;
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
