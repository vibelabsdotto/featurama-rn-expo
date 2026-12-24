import type { FeaturamaTheme } from './theme/types';
import type { FeatureRequest, RequestFilter } from '../types';
import type { SupportedLocale } from './utils/locale';

/** Props shared by all bundled screens. */
export interface SupportChatScreenProps {
  colorScheme: 'light' | 'dark';
  accentColor: string;
  /** App-selected language. When omitted, the SDK detects the device language. */
  locale?: SupportedLocale;
  onClose?: () => void;
  safeAreaTop?: number;
  safeAreaBottom?: number;
  keyboardVerticalOffset?: number;
  /**
   * Set to false while the screen is mounted but not visible, for example in an unfocused tab.
   * The support chat then stops polling and marks nothing as read. The Expo Router screens
   * handle this themselves.
   */
  isActive?: boolean;
  /**
   * Override any theme color generated from accentColor/colorScheme.
   * Partial — only the keys you provide will be overridden.
   *
   * @example
   * ```tsx
   * <FeatureRequestsScreen
   *   colorScheme="dark"
   *   accentColor="#4cb211"
   *   theme={{ background: '#1a1a2e', card: '#16213e' }}
   * />
   * ```
   */
  theme?: Partial<FeaturamaTheme>;
}

export interface FeatureRequestsScreenProps extends SupportChatScreenProps {
  /**
   * Called once when a request this device submitted or voted for has moved to Done
   * since the last board visit. Use it to call your own native review prompt.
   */
  onRequestShipped?: (request: FeatureRequest) => void;
  /** Opens this request, for example after a tap on its push notification. */
  initialRequestId?: string;
  /** Tab shown first (default: 'new') */
  initialFilter?: RequestFilter;
}

export interface SupportChatScreenInternalProps extends SupportChatScreenProps {
  nativeHeader?: boolean;
}

export interface FeatureRequestsScreenInternalProps extends FeatureRequestsScreenProps {
  nativeHeader?: boolean;
  onNavigationChange?: (state: FeaturamaNavigationState) => void;
}

export interface FeaturamaNavigationState {
  title: string;
  screen: 'list' | 'create' | 'detail' | 'support';
  onBack: () => void;
}
