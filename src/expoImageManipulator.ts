import { hasExpoNativeModule } from './optionalModules';

/** The parts of the package this SDK uses, stable since Expo SDK 51. */
interface ImageManipulatorModule {
  manipulateAsync(
    uri: string,
    actions: { resize: { width?: number; height?: number } }[],
    options: { compress: number; format: 'jpeg' }
  ): Promise<{ uri: string; width: number; height: number }>;
}

/** The only optional package in this file, see `optionalModules.ts`. */
export function loadImageManipulator(): ImageManipulatorModule | null {
  if (!hasExpoNativeModule('ExpoImageManipulator')) return null;
  try {
    return require('expo-image-manipulator');
  } catch {
    return null;
  }
}
