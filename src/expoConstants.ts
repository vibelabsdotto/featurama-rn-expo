import { Platform } from 'react-native';
import { hasExpoNativeModule } from './optionalModules';

/** The only optional package in this file, see `optionalModules.ts`. */
export function loadExpoConstants() {
  try {
    return Platform.OS === 'web' || hasExpoNativeModule('ExponentConstants')
      ? require('expo-constants') : null;
  } catch {
    return null;
  }
}
