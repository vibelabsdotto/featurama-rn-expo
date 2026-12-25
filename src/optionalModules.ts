import { Platform, TurboModuleRegistry } from 'react-native';
import type { TurboModule } from 'react-native';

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
