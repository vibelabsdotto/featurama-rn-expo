import { Platform, TurboModuleRegistry } from 'react-native';

/** The only optional package in this file, see `optionalModules.ts`. */
export function loadSafeAreaContext() {
  try {
    return Platform.OS === 'web' || TurboModuleRegistry.get('RNCSafeAreaContext')
      ? require('react-native-safe-area-context') : null;
  } catch {
    return null;
  }
}
