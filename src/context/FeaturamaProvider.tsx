import type { JSX } from 'react';
import { createContext, useMemo, type ReactNode } from 'react';
import { FeaturamaClient } from '../client';
import type { FeaturamaConfig, FeaturamaContextValue, ImagePickerFunction, PushMode } from '../types';

export const FeaturamaContext = createContext<FeaturamaContextValue | null>(null);

export interface FeaturamaProviderProps {
  /**
   * Configuration for the Featurama client
   */
  config: FeaturamaConfig;
  /**
   * Opens your own image picker. Only needed without expo-image-picker. When neither is
   * available, the image buttons are hidden.
   */
  pickImages?: ImagePickerFunction;
  /**
   * After the first sent message or request, the bundled screens ask for the push permission
   * and register an Expo push token (`'expo'`, default) or a native APNs/FCM token (`'native'`)
   * through expo-notifications. `false` turns this off, use `client.registerPushToken` instead.
   */
  push?: PushMode;
  /**
   * Child components that will have access to the Featurama context
   */
  children: ReactNode;
}

/**
 * Provider component that initializes the Featurama client and makes it available
 * to all child components via React context.
 *
 * @example
 * ```tsx
 * <FeaturamaProvider config={{ apiKey: 'fm_live_...' }}>
 *   <App />
 * </FeaturamaProvider>
 * ```
 */
export function FeaturamaProvider({
  config,
  pickImages,
  push = 'expo',
  children,
}: FeaturamaProviderProps): JSX.Element {
  const client = useMemo(
    () => new FeaturamaClient(config),
    [config.apiKey, config.baseUrl, config.timeout, config.appVersion, config.appBuild]
  );

  const value = useMemo<FeaturamaContextValue>(
    () => ({
      client,
      isInitialized: true,
      pickImages,
      push,
    }),
    [client, pickImages, push]
  );

  return (
    <FeaturamaContext.Provider value={value}>
      {children}
    </FeaturamaContext.Provider>
  );
}
