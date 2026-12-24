/**
 * Feature request status enum matching backend values
 */
export enum FeatureRequestStatus {
  Requested = 0,
  Roadmap = 1,
  InProgress = 2,
  Done = 3,
  Declined = 4,
}

/**
 * Feature request source enum matching backend values
 */
export enum FeatureRequestSource {
  SDK = 0,
  Dashboard = 1,
}

/**
 * Device metadata collected automatically by the SDK
 */
export interface DeviceInfoData {
  platform?: string;
  osVersion?: string;
  deviceModel?: string;
  deviceManufacturer?: string;
  deviceType?: string;
  appVersion?: string;
  appBuild?: string;
  locale?: string;
  screenWidth?: number;
  screenHeight?: number;
  screenScale?: number;
}

/**
 * Feature request entity returned from the API
 */
export interface FeatureRequest {
  id: string;
  projectId: string;
  title: string;
  description: string;
  status: FeatureRequestStatus;
  source: FeatureRequestSource;
  voteCount: number;
  submitterIdentifier: string;
  submitterEmail?: string | null;
  commentCount: number;
  createdAt: string;
  deviceInfo?: DeviceInfoData | null;
  isApproved: boolean;
  hasVoted?: boolean;
  /** Missing on servers without image support. */
  attachments?: Attachment[];
}

/** Uploaded image. Do not store `url`, it is signed and expires at `urlExpiresAt`. */
export interface Attachment {
  id: string;
  contentType: string;
  sizeBytes: number;
  width: number | null;
  height: number | null;
  url: string;
  urlExpiresAt: string;
}

/** What the host app knows about the user. Omitted fields stay unchanged, `null` clears a field. */
export interface IdentifyInput {
  /** Shown to you in the dashboard. Not an entitlement check. */
  isPaying?: boolean | null;
  plan?: string | null;
  /** RevenueCat, Superwall, Adapty or Stripe customer ID */
  customerId?: string | null;
  name?: string | null;
  email?: string | null;
  /** Up to 20 flat values. Replaces all earlier attributes. */
  attributes?: Record<string, string | number | boolean> | null;
}

/** End user as stored by the server */
export interface FeaturamaUser {
  identifier: string;
  isPaying: boolean | null;
  plan: string | null;
  customerId: string | null;
  name: string | null;
  email: string | null;
  attributes: Record<string, string | number | boolean> | null;
}

export interface SupportConversation {
  id: string;
  status: 'open' | 'closed';
  /** Developer messages the user has not read */
  unreadCount: number;
  lastMessageAt: string;
  createdAt: string;
}

export interface SupportMessage {
  id: string;
  role: 'user' | 'developer';
  content: string;
  attachments: Attachment[];
  clientMessageId: string | null;
  createdAt: string;
}

export interface SupportConversationResult {
  /** Null until the user has sent the first message */
  conversation: SupportConversation | null;
  /** Oldest first */
  messages: SupportMessage[];
  /** Pass as `after` to load only newer messages */
  cursor: string | null;
}

export interface SendSupportMessageInput {
  /** Up to 5000 characters. Optional when there is at least one attachment. */
  content?: string;
  /** IDs returned by `uploadImage` */
  attachmentIds?: string[];
  /** UUID. Repeat it when retrying, so the message is not sent twice. Generated when omitted. */
  clientMessageId?: string;
  email?: string;
}

export interface RegisterPushTokenInput {
  provider: 'expo' | 'apns' | 'fcm';
  token: string;
  /** Only for apns */
  environment?: 'production' | 'sandbox';
  locale?: string;
}

/**
 * Token type the SDK registers through expo-notifications: Expo push tokens, native APNs/FCM
 * tokens, or `false` when the host app asks for permission and registers the token itself.
 */
export type PushMode = 'expo' | 'native' | false;

/** Featurama part of a push notification */
export type FeaturamaNotification =
  | { type: 'support_reply'; conversationId: string }
  | { type: 'request_status' | 'request_comment'; requestId: string; status?: string };

/** An image chosen by the user */
export interface PickedImage {
  uri: string;
  /** MIME type. Derived from the file extension when omitted. */
  contentType?: string;
  width?: number;
  height?: number;
}

/** Opens an image picker. Resolves to an empty array when the user cancels. */
export type ImagePickerFunction = (options: { limit: number }) => Promise<PickedImage[]>;

/**
 * Comment on a feature request
 */
export interface Comment {
  id: string;
  featureRequestId: string;
  content: string;
  authorIdentifier: string;
  authorName?: string | null;
  authorRole: 'user' | 'developer';
  /** Set by the public API when the device identifier is supplied; never exposes other authors' identifiers. */
  isOwn?: boolean;
  voteCount: number;
  createdAt: string;
}

/**
 * Input for creating a new comment
 */
export interface CreateCommentInput {
  content: string;
  authorIdentifier: string;
  authorName?: string;
}

/**
 * Paginated response wrapper
 */
export interface PaginatedResponse<T> {
  items: T[];
  totalCount: number;
  page: number;
  pageSize: number;
}

/**
 * Configuration for initializing the Featurama client
 */
export interface FeaturamaConfig {
  /** API key starting with 'fm_live_' */
  apiKey: string;
  /** Base URL for the Featurama API (default: https://newapi.featurama.app) */
  baseUrl?: string;
  /** Request timeout in milliseconds (default: 10000) */
  timeout?: number;
  /** Override the app version sent with feature requests */
  appVersion?: string;
  /** Override the app build number sent with feature requests */
  appBuild?: string;
}

/**
 * Input for creating a new feature request
 */
export interface CreateFeatureRequestInput {
  title: string;
  description: string;
  submitterIdentifier: string;
  email?: string;
  /** Up to 5 IDs returned by `uploadImage` */
  attachmentIds?: string[];
}

/**
 * Input for updating an existing feature request
 */
export interface UpdateFeatureRequestInput {
  title: string;
  description: string;
}

/**
 * Filter for feature request lists matching the app's tab filters
 */
export type RequestFilter = 'new' | 'in_progress' | 'done';

/**
 * Options for fetching feature requests
 */
export interface GetRequestsOptions {
  page?: number;
  pageSize?: number;
  filter?: RequestFilter;
  submitterIdentifier?: string;
}

/** Options for the React hook, separate from the HTTP request options. */
export interface UseRequestsOptions extends GetRequestsOptions {
  /** Pause all fetching until prerequisites such as the device identity are ready. */
  enabled?: boolean;
}

/**
 * Return type for the useRequests hook
 */
export interface UseRequestsResult {
  data: PaginatedResponse<FeatureRequest> | null;
  isLoading: boolean;
  error: Error | null;
  refetch: () => Promise<void>;
  hasNextPage: boolean;
  fetchNextPage: () => Promise<void>;
}

/**
 * Return type for vote toggle operations
 */
export interface ToggleVoteResult {
  request: FeatureRequest;
  isVoting: boolean;
}

/**
 * Project configuration returned from the API
 */
export interface ReviewLinksConfig {
  appStoreUrl: string | null;
  playStoreUrl: string | null;
}

export interface UploadsConfig {
  enabled: boolean;
  maxBytes: number;
  maxPerMessage: number;
  contentTypes: string[];
}

export interface ProjectConfig {
  /** Missing on servers without support chat. The chat is hidden then. */
  support?: { enabled: boolean } | null;
  /** Missing on servers without image support. Image buttons are hidden then. */
  uploads?: UploadsConfig | null;
  /** Optional for compatibility with servers predating store review links. */
  reviewLinks?: ReviewLinksConfig | null;
  branding: {
    showBranding: boolean;
  };
  emailCollection: 'none' | 'optional' | 'required';
}

/**
 * Context value provided by FeaturamaProvider
 */
export interface FeaturamaContextValue {
  client: import('../client').FeaturamaClient;
  isInitialized: boolean;
  /** Image picker of the host app */
  pickImages?: ImagePickerFunction;
  /** Push token handling of the bundled screens (default: 'expo') */
  push?: PushMode;
}
