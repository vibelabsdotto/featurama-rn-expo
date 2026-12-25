/* eslint-disable @typescript-eslint/no-require-imports */
import { Platform, TurboModuleRegistry } from 'react-native';
import type { TurboModule } from 'react-native';

const ZERO = { top: 0, right: 0, bottom: 0, left: 0 };

/** The native part of react-native-safe-area-context. Its JS package may be missing or older. */
interface SafeAreaContextModule extends TurboModule {
  getConstants(): { initialWindowMetrics?: { insets: typeof ZERO } | null };
}

function getDetectedInsets(): { top: number; right: number; bottom: number; left: number } {
  if (Platform.OS === 'web') return ZERO;
  try {
    const mod = require('../../NativeFeaturamaInsets').default;
    if (!mod) {
      // Expo Go has no native code of this package, but it contains react-native-safe-area-context.
      // This is its `initialWindowMetrics`, read without requiring the optional package.
      const safeArea = TurboModuleRegistry.get<SafeAreaContextModule>('RNCSafeAreaContext');
      return safeArea?.getConstants().initialWindowMetrics?.insets ?? ZERO;
    }
    return mod.getConstants().initialInsets;
  } catch {
    return ZERO;
  }
}

// Read insets synchronously at module load — getConstants() is sync via JSI
const detected = getDetectedInsets();

/** `coveredBottom` comes from `BottomInsetProbe`. It can only add to the inset of the window. */
export function useAutoInsets(
  overrideTop?: number,
  overrideBottom?: number,
  coveredBottom = 0,
): { top: number; bottom: number } {
  return {
    top: overrideTop ?? detected.top,
    bottom: overrideBottom ?? Math.max(detected.bottom, coveredBottom),
  };
}
