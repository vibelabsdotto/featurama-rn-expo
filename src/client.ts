import { FeaturamaError, FeaturamaErrorCode } from './errors';
import { collectDeviceInfo } from './deviceInfo';
import { getOrCreateUserToken } from './installation';
import { getSupportStore, type SupportStore } from './support';
import { generateUUID, getOrCreateVoterId } from './ui/utils/voterId';
import { putFile, readLocalFile } from './uploads';
import type {
  FeaturamaConfig,
  FeatureRequest,
  PaginatedResponse,
  CreateFeatureRequestInput,
  UpdateFeatureRequestInput,
  GetRequestsOptions,
  ToggleVoteResult,
  ProjectConfig,
  Comment,
  CreateCommentInput,
  DeviceInfoData,
  FeaturamaUser,
  IdentifyInput,
  RegisterPushTokenInput,
  SendSupportMessageInput,
  SupportConversation,
  SupportConversationResult,
  SupportMessage,
} from './types';

const DEFAULT_BASE_URL = 'https://newapi.featurama.app';
const DEFAULT_TIMEOUT = 10000;
const API_KEY_PREFIX = 'fm_live_';

/** The server is older than this SDK or the project has the feature switched off. */
function isUnsupported(error: unknown): boolean {
  return error instanceof FeaturamaError
    && (error.code === FeaturamaErrorCode.NOT_FOUND || error.code === FeaturamaErrorCode.FORBIDDEN);
}

/**
 * Featurama API client for interacting with the public SDK endpoints
 */
export class FeaturamaClient {
  private readonly apiKey: string;
  private readonly baseUrl: string;
  private readonly hasOwnBaseUrl: boolean;
  private hasReportedRejectedKey = false;
  private readonly timeout: number;
  private readonly appVersion?: string;
  private readonly appBuild?: string;
  private pendingUser: IdentifyInput | null = null;
  private userSync: Promise<FeaturamaUser | null> = Promise.resolve(null);
  /** @internal */
  readonly support: SupportStore;

  constructor(config: FeaturamaConfig) {
    if (!config.apiKey || !config.apiKey.startsWith(API_KEY_PREFIX)) {
      throw FeaturamaError.invalidApiKey();
    }

    this.apiKey = config.apiKey;
    this.baseUrl = config.baseUrl || DEFAULT_BASE_URL;
    this.hasOwnBaseUrl = Boolean(config.baseUrl);
    this.timeout = config.timeout || DEFAULT_TIMEOUT;
    this.appVersion = config.appVersion;
    this.appBuild = config.appBuild;
    this.support = getSupportStore(`${this.baseUrl}|${this.apiKey}`);
  }

  /**
   * Make an authenticated request to the API
   */
  private async request<T>(
    method: string,
    path: string,
    body?: unknown,
    headers?: Record<string, string>
  ): Promise<T> {
    const url = `${this.baseUrl}${path}`;
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), this.timeout);

    try {
      const response = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          'X-Api-Key': this.apiKey,
          ...headers,
        },
        body: body ? JSON.stringify(body) : undefined,
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        if (response.status === 401) this.reportRejectedKey();
        throw await FeaturamaError.fromResponse(response);
      }

      return (await response.json()) as T;
    } catch (error) {
      clearTimeout(timeoutId);

      if (error instanceof FeaturamaError) {
        throw error;
      }

      if (error instanceof Error) {
        if (error.name === 'AbortError') {
          throw FeaturamaError.timeout(this.timeout);
        }
        throw FeaturamaError.networkError(error);
      }

      throw FeaturamaError.networkError();
    }
  }

  /** Tells the developer once why nothing loads. Users only see the general error. */
  private reportRejectedKey(): void {
    if (!__DEV__ || this.hasReportedRejectedKey) return;
    this.hasReportedRejectedKey = true;
    console.error(this.hasOwnBaseUrl
      ? `Featurama: ${this.baseUrl} rejected your API key. The key does not belong to this server. Check apiKey and baseUrl.`
      : `Featurama: ${this.baseUrl} rejected your API key. This server is the default since version 0.2.0. `
        + "If you created the key on https://api.featurama.app, set baseUrl: 'https://api.featurama.app' in your config. "
        + 'Keys from the dashboard on featurama.app work with the default server.');
  }

  /** Request that proves which installation it comes from */
  private async installationRequest<T>(method: string, path: string, body?: unknown): Promise<T> {
    const userToken = await getOrCreateUserToken();
    return this.request<T>(method, path, body, { 'X-Featurama-User-Token': userToken });
  }

  private deviceInfo(): DeviceInfoData {
    const deviceInfo = collectDeviceInfo();
    if (this.appVersion) deviceInfo.appVersion = this.appVersion;
    if (this.appBuild) deviceInfo.appBuild = this.appBuild;
    return deviceInfo;
  }

  /**
   * Get project configuration (status labels, branding settings)
   */
  async getConfig(): Promise<ProjectConfig> {
    return this.request<ProjectConfig>('GET', '/api/public/config');
  }

  /**
   * Get paginated list of feature requests
   */
  async getRequests(
    options: GetRequestsOptions = {}
  ): Promise<PaginatedResponse<FeatureRequest>> {
    const { page = 1, pageSize = 20, filter, submitterIdentifier } = options;
    const queryParams = new URLSearchParams({
      page: page.toString(),
      pageSize: pageSize.toString(),
    });

    if (filter) {
      queryParams.set('filter', filter);
    }

    if (submitterIdentifier) {
      queryParams.set('submitterIdentifier', submitterIdentifier);
    }

    return this.request<PaginatedResponse<FeatureRequest>>(
      'GET',
      `/api/public/requests?${queryParams}`
    );
  }

  /**
   * Create a new feature request
   */
  async createRequest(input: CreateFeatureRequestInput): Promise<FeatureRequest> {
    this.retryIdentify();
    const body = {
      title: input.title,
      description: input.description,
      submitterIdentifier: input.submitterIdentifier,
      ...(input.email ? { email: input.email } : {}),
      deviceInfo: this.deviceInfo(),
    };
    if (!input.attachmentIds?.length) {
      return this.request<FeatureRequest>('POST', '/api/public/requests', body);
    }
    return this.installationRequest<FeatureRequest>('POST', '/api/public/requests', {
      ...body,
      attachmentIds: input.attachmentIds,
    });
  }

  /**
   * Update an existing feature request (only allowed by the original submitter)
   */
  async updateRequest(
    id: string,
    input: UpdateFeatureRequestInput,
    submitterIdentifier: string
  ): Promise<FeatureRequest> {
    const queryParams = new URLSearchParams({
      submitterIdentifier,
    });

    return this.request<FeatureRequest>(
      'PUT',
      `/api/public/requests/${id}?${queryParams}`,
      {
        title: input.title,
        description: input.description,
      }
    );
  }

  /**
   * Vote for a feature request
   */
  async vote(requestId: string, voterIdentifier: string): Promise<FeatureRequest> {
    return this.request<FeatureRequest>(
      'POST',
      `/api/public/requests/${requestId}/vote`,
      { voterIdentifier }
    );
  }

  /**
   * Remove vote from a feature request
   */
  async removeVote(
    requestId: string,
    voterIdentifier: string
  ): Promise<FeatureRequest> {
    return this.request<FeatureRequest>(
      'DELETE',
      `/api/public/requests/${requestId}/vote`,
      { voterIdentifier }
    );
  }

  /**
   * Toggle vote on a feature request
   * If already voted, removes the vote. If not voted, adds a vote.
   * Returns the updated request and whether the user is now voting.
   */
  async toggleVote(
    requestId: string,
    voterIdentifier: string
  ): Promise<ToggleVoteResult> {
    try {
      const request = await this.vote(requestId, voterIdentifier);
      return { request, isVoting: true };
    } catch (error) {
      if (
        error instanceof FeaturamaError &&
        error.code === 'CONFLICT'
      ) {
        // Already voted, so remove the vote
        const request = await this.removeVote(requestId, voterIdentifier);
        return { request, isVoting: false };
      }
      throw error;
    }
  }

  /**
   * Get comments for a feature request
   */
  async getComments(requestId: string, authorIdentifier?: string): Promise<Comment[]> {
    const query = authorIdentifier
      ? `?${new URLSearchParams({ authorIdentifier })}`
      : '';
    return this.request<Comment[]>(
      'GET',
      `/api/public/requests/${requestId}/comments${query}`
    );
  }

  /**
   * Add a comment to a feature request
   */
  async addComment(
    requestId: string,
    input: CreateCommentInput
  ): Promise<Comment> {
    return this.request<Comment>(
      'POST',
      `/api/public/requests/${requestId}/comments`,
      {
        content: input.content,
        authorIdentifier: input.authorIdentifier,
        ...(input.authorName ? { authorName: input.authorName } : {}),
      }
    );
  }

  /**
   * Vote on a comment
   */
  async voteComment(
    requestId: string,
    commentId: string,
    voterIdentifier: string
  ): Promise<Comment> {
    return this.request<Comment>(
      'POST',
      `/api/public/requests/${requestId}/comments/${commentId}/vote`,
      { voterIdentifier }
    );
  }

  /**
   * Remove vote from a comment
   */
  async removeCommentVote(
    requestId: string,
    commentId: string,
    voterIdentifier: string
  ): Promise<Comment> {
    return this.request<Comment>(
      'DELETE',
      `/api/public/requests/${requestId}/comments/${commentId}/vote`,
      { voterIdentifier }
    );
  }

  /**
   * Toggle vote on a comment
   */
  async toggleCommentVote(
    requestId: string,
    commentId: string,
    voterIdentifier: string
  ): Promise<{ comment: Comment; isVoting: boolean }> {
    try {
      const comment = await this.voteComment(requestId, commentId, voterIdentifier);
      return { comment, isVoting: true };
    } catch (error) {
      if (
        error instanceof FeaturamaError &&
        error.code === 'CONFLICT'
      ) {
        const comment = await this.removeCommentVote(requestId, commentId, voterIdentifier);
        return { comment, isVoting: false };
      }
      throw error;
    }
  }

  /**
   * The persisted device ID the bundled screens use as submitter and voter. Pass it to
   * `createRequest` and `toggleVote` in a custom UI, so requests, chat and `identify`
   * belong to the same user.
   */
  getIdentifier(): Promise<string> {
    return getOrCreateVoterId();
  }

  /**
   * Tell the developer who this user is, for example whether they pay. Call it any time.
   * Never rejects: after a network or server failure the data is kept and sent again with the
   * next SDK call. Resolves to the stored user, or null when it is not stored yet.
   */
  identify(user: IdentifyInput): Promise<FeaturamaUser | null> {
    this.pendingUser = { ...this.pendingUser, ...user };
    return this.syncUser();
  }

  private retryIdentify(): void {
    if (this.pendingUser) void this.syncUser();
  }

  private syncUser(): Promise<FeaturamaUser | null> {
    // One after the other, so an older call cannot overwrite a newer one.
    this.userSync = this.userSync.then(async (current) => {
      const user = this.pendingUser;
      if (!user) return current;
      this.pendingUser = null;
      try {
        return await this.installationRequest<FeaturamaUser>('PUT', '/api/public/user', {
          ...user,
          identifier: await this.getIdentifier(),
          deviceInfo: this.deviceInfo(),
        });
      } catch (error) {
        const status = error instanceof FeaturamaError ? error.statusCode ?? 0 : 0;
        if (status < 400 || status === 429 || status >= 500) {
          // Fields set by a call made in the meantime win.
          const newer = this.pendingUser as IdentifyInput | null;
          this.pendingUser = { ...user, ...newer };
        } else if (__DEV__ && !isUnsupported(error)) {
          console.warn('Featurama: identify was rejected.', (error as FeaturamaError).details);
        }
        return null;
      }
    });
    return this.userSync;
  }

  /**
   * Upload a local image file. Pass the returned ID as `attachmentIds` when sending a
   * support message or creating a request.
   */
  async uploadImage(image: { uri: string; contentType: string }): Promise<string> {
    const file = await readLocalFile(image.uri);
    const upload = await this.installationRequest<{
      attachmentId: string;
      uploadUrl: string;
      headers: Record<string, string>;
    }>('POST', '/api/public/uploads', { contentType: image.contentType, sizeBytes: file.size });
    await putFile(upload.uploadUrl, upload.headers, file);
    return upload.attachmentId;
  }

  /**
   * Get the support conversation of this installation. Does not mark anything as read.
   */
  async getSupportConversation(options: { after?: string } = {}): Promise<SupportConversationResult> {
    this.retryIdentify();
    const query = options.after ? `?${new URLSearchParams({ after: options.after })}` : '';
    const result = await this.installationRequest<SupportConversationResult>(
      'GET',
      `/api/public/support/conversation${query}`
    );
    this.support.update({ unreadCount: result.conversation?.unreadCount ?? 0 });
    return result;
  }

  /**
   * Send a support message. Creates the conversation or reopens a closed one.
   */
  async sendSupportMessage(
    input: SendSupportMessageInput
  ): Promise<{ conversation: SupportConversation; message: SupportMessage }> {
    this.retryIdentify();
    return this.installationRequest('POST', '/api/public/support/messages', {
      identifier: await this.getIdentifier(),
      ...(input.content ? { content: input.content } : {}),
      ...(input.attachmentIds?.length ? { attachmentIds: input.attachmentIds } : {}),
      clientMessageId: input.clientMessageId ?? generateUUID(),
      ...(input.email ? { email: input.email } : {}),
      deviceInfo: this.deviceInfo(),
    });
  }

  /**
   * Mark all developer messages as read
   */
  async markSupportRead(): Promise<void> {
    await this.installationRequest('POST', '/api/public/support/read', {});
    this.support.update({ unreadCount: 0 });
  }

  /**
   * Number of developer messages the user has not read. 0 when the server has no support chat.
   */
  async getUnreadSupportCount(): Promise<number> {
    try {
      return (await this.getSupportConversation()).conversation?.unreadCount ?? 0;
    } catch (error) {
      if (isUnsupported(error)) return 0;
      throw error;
    }
  }

  /**
   * Register a push token of this installation. The bundled screens do this themselves unless
   * `push={false}` is set on the provider. Resolves to false when the server has no push support.
   */
  async registerPushToken(input: RegisterPushTokenInput): Promise<boolean> {
    try {
      await this.installationRequest('PUT', '/api/public/push-token', {
        ...input,
        identifier: await this.getIdentifier(),
      });
      return true;
    } catch (error) {
      if (isUnsupported(error)) return false;
      throw error;
    }
  }

  /**
   * Stop push notifications for this installation
   */
  async unregisterPushToken(provider: RegisterPushTokenInput['provider']): Promise<void> {
    try {
      await this.installationRequest('DELETE', '/api/public/push-token', { provider });
    } catch (error) {
      if (!isUnsupported(error)) throw error;
    }
  }
}
