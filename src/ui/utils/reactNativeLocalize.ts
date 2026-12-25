import { Platform, TurboModuleRegistry } from 'react-native';

/** The only optional package in this file, see `optionalModules.ts`. */
export function loadReactNativeLocalize() {
  try {
    return Platform.OS === 'web' || TurboModuleRegistry.get('RNLocalize')
      ? require('react-native-localize') : null;
  } catch {
    return null;
  }
}
