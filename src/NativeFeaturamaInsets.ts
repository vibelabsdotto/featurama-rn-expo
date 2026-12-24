import type { TurboModule } from 'react-native';
import { TurboModuleRegistry } from 'react-native';

export type Insets = {
  top: number;
  right: number;
  bottom: number;
  left: number;
};

export interface Spec extends TurboModule {
  // Synchronous via JSI — no Promise, no flicker
  getSafeAreaInsets(): Insets;

  // Initial values read on main thread during module init
  getConstants(): { initialInsets: Insets };

  // 32 bytes from the platform's secure random source. Missing in binaries built before 0.2.0.
  getRandomHex(): string;

  // Android: while at least one composer is active, the system must not move the window for
  // the keyboard, because the SDK does. No-op on iOS. Missing in binaries built before 0.2.0.
  setComposerActive(active: boolean): void;
}

export default TurboModuleRegistry.get<Spec>('FeaturamaInsets');
