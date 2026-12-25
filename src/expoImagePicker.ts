import { hasExpoNativeModule } from './optionalModules';

/** The parts of the package this SDK uses, stable since Expo SDK 51. */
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

/** The only optional package in this file, see `optionalModules.ts`. */
export function loadImagePicker(): ImagePickerModule | null {
  if (!hasExpoNativeModule('ExponentImagePicker')) return null;
  try {
    return require('expo-image-picker');
  } catch {
    return null;
  }
}
