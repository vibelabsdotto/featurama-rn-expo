import { hasExpoNativeModule } from './optionalModules';

/** The parts of the package this SDK uses, stable since Expo SDK 51. */
interface ApplicationModule {
  getIosPushNotificationServiceEnvironmentAsync(): Promise<string | null>;
}

/** The only optional package in this file, see `optionalModules.ts`. */
export function loadApplication(): ApplicationModule | null {
  if (!hasExpoNativeModule('ExpoApplication')) return null;
  try {
    return require('expo-application');
  } catch {
    return null;
  }
}
