// Client
export { FeaturamaClient } from './client';

// Context
export { FeaturamaProvider, FeaturamaContext } from './context/FeaturamaProvider';
export type { FeaturamaProviderProps } from './context/FeaturamaProvider';

// Hooks
export { useFeaturama } from './hooks/useFeaturama';
export { useRequests } from './hooks/useRequests';
export { useUnreadSupportCount } from './hooks/useUnreadSupportCount';
export { useFeaturamaNotifications } from './hooks/useFeaturamaNotifications';

// Push
export { parseFeaturamaNotification } from './push';

// Errors
export { FeaturamaError, FeaturamaErrorCode } from './errors';

// UI
export { FeatureRequestsScreen } from './ui/FeatureRequestsScreen';
export { SupportChatScreen } from './ui/SupportChatScreen';
export type { FeatureRequestsScreenProps, SupportChatScreenProps } from './ui/types';
export type { FeaturamaTheme } from './ui/theme/types';
export type { SupportedLocale } from './ui/utils/locale';

// Types
export {
  FeatureRequestStatus,
  FeatureRequestSource,
} from './types';

export type {
  FeatureRequest,
  DeviceInfoData,
  PaginatedResponse,
  FeaturamaConfig,
  CreateFeatureRequestInput,
  UpdateFeatureRequestInput,
  GetRequestsOptions,
  UseRequestsOptions,
  RequestFilter,
  UseRequestsResult,
  ToggleVoteResult,
  FeaturamaContextValue,
  ProjectConfig,
  ReviewLinksConfig,
  Comment,
  CreateCommentInput,
  Attachment,
  UploadsConfig,
  IdentifyInput,
  FeaturamaUser,
  SupportConversation,
  SupportConversationResult,
  SupportMessage,
  SendSupportMessageInput,
  RegisterPushTokenInput,
  PushMode,
  FeaturamaNotification,
  PickedImage,
  ImagePickerFunction,
} from './types';
