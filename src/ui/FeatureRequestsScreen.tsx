import type { JSX } from 'react';
import { useState, useCallback, useEffect, useMemo, useRef } from 'react';
import { Alert, Platform, View, StyleSheet } from 'react-native';
import { useFeaturama } from '../hooks/useFeaturama';
import { useRequests } from '../hooks/useRequests';
import { useUnreadSupportCount } from '../hooks/useUnreadSupportCount';
import { enablePush } from '../push';
import { sendWithImages, type LocalImage } from '../uploads';
import { useAutoInsets } from './utils/useAutoInsets';
import { createTheme } from './theme/createTheme';
import { ThemeContext } from './theme/ThemeContext';
import { getStringsForLocale } from './strings';
import { getDeviceLocale } from './utils/locale';
import { getOrCreateVoterId } from './utils/voterId';
import { useProjectConfig } from './utils/useProjectConfig';
import { findRequest } from './utils/findRequest';
import { useIsAppActive } from './utils/useSupportChat';
import {
  findShippedRequest, markShippedRequestShown, storeReviewUrl, type ShippedRequest,
} from './utils/shippedReview';
import { BottomInsetProbe } from './components/BottomInsetProbe';
import { Header } from './components/Header';
import { FilterTabs } from './components/FilterTabs';
import { CreateRequestForm } from './components/CreateRequestForm';
import { RequestList } from './components/RequestList';
import { RequestDetailView } from './components/RequestDetailView';
import { Branding } from './components/Branding';
import { ShippedReviewCard } from './components/ShippedReviewCard';
import { Fab } from './components/Fab';
import { SupportChat } from './components/SupportChat';
import { SupportEntry } from './components/SupportEntry';
import type { FeatureRequestsScreenInternalProps } from './types';
import type { RequestFilter, FeatureRequest, Comment } from '../types';

export function FeatureRequestsScreen({
  colorScheme,
  accentColor,
  locale: appLocale,
  onClose,
  safeAreaTop,
  safeAreaBottom,
  keyboardVerticalOffset,
  nativeHeader = false,
  onNavigationChange,
  theme: themeOverrides,
  onRequestShipped,
  initialRequestId,
  initialFilter = 'new',
  isActive = true,
}: FeatureRequestsScreenInternalProps): JSX.Element {
  const theme = useMemo(
    () => ({ ...createTheme(accentColor, colorScheme), ...themeOverrides }),
    [accentColor, colorScheme, themeOverrides]
  );

  const [coveredBottom, setCoveredBottom] = useState(0);
  const insets = useAutoInsets(safeAreaTop, safeAreaBottom, coveredBottom);
  const effectiveKeyboardOffset = keyboardVerticalOffset ?? 0;

  const { client, push = 'expo' } = useFeaturama();

  const { config, isSettled: configSettled } = useProjectConfig(client);
  const [shipped, setShipped] = useState<ShippedRequest | null>(null);
  const onRequestShippedRef = useRef(onRequestShipped);
  onRequestShippedRef.current = onRequestShipped;
  const notifiedShippedIdRef = useRef<string | null>(null);
  const isAppActive = useIsAppActive();
  const [activeFilter, setActiveFilter] = useState<RequestFilter>(initialFilter);
  const [isAdding, setIsAdding] = useState(false);
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [voterId, setVoterId] = useState<string | null>(null);
  const [voterIdError, setVoterIdError] = useState<Error | null>(null);
  const [identityAttempt, setIdentityAttempt] = useState(0);
  const [votingIds, setVotingIds] = useState<Set<string>>(new Set());
  const votingIdsRef = useRef(new Set<string>());

  // Detail view state
  const [selectedRequest, setSelectedRequest] = useState<FeatureRequest | null>(null);
  const [comments, setComments] = useState<Comment[]>([]);
  const [isLoadingComments, setIsLoadingComments] = useState(false);
  const [isSubmittingComment, setIsSubmittingComment] = useState(false);
  const [commentVotingIds, setCommentVotingIds] = useState<Set<string>>(new Set());
  const commentVotingIdsRef = useRef(new Set<string>());

  const locale = useMemo(() => appLocale ?? getDeviceLocale(), [appLocale]);
  const strings = useMemo(() => getStringsForLocale(locale), [locale]);

  const showBranding = config ? config.branding.showBranding : true;
  const emailCollection = config?.emailCollection ?? 'none';
  const isSupportEnabled = config?.support?.enabled === true;
  const unreadCount = useUnreadSupportCount({ enabled: isSupportEnabled && isActive && !isChatOpen });

  const { data, isLoading, error, refetch } = useRequests({
    pageSize: 50,
    filter: activeFilter,
    submitterIdentifier: voterId ?? undefined,
    enabled: voterId !== null,
  });

  useEffect(() => {
    let active = true;
    getOrCreateVoterId().then((id) => {
      if (active) setVoterId(id);
    }).catch((err: unknown) => {
      if (active) {
        setVoterIdError(err instanceof Error ? err : new Error('Unable to load device identity'));
      }
    });
    return () => { active = false; };
  }, [identityAttempt]);

  const storeUrl = storeReviewUrl(config?.reviewLinks, Platform.OS);
  const hasCallback = onRequestShipped !== undefined;

  const notifyShipped = useCallback((request: FeatureRequest) => {
    if (notifiedShippedIdRef.current === request.id) return;
    notifiedShippedIdRef.current = request.id;
    markShippedRequestShown(request.id).catch(() => {
      // Without storage the request is offered again on the next visit.
    });
    onRequestShippedRef.current?.(request);
  }, []);

  // Runs once per board visit, after identity and config are known.
  useEffect(() => {
    setShipped(null);
    if (voterId === null || !configSettled) return;
    let active = true;
    findShippedRequest(client, voterId, storeUrl !== null || hasCallback).then((result) => {
      if (!active || !result) return;
      setShipped(result);
      // With a store link, this waits until the card is on screen.
      if (storeUrl === null) notifyShipped(result.request);
    }).catch(() => {
      // The review card is optional. Storage or network failures must not affect the board.
    });
    return () => { active = false; };
    // storeUrl and hasCallback are read once per visit on purpose.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [client, voterId, configSettled]);

  const handleRefetch = useCallback(async () => {
    if (voterId === null) {
      setVoterIdError(null);
      setIdentityAttempt((attempt) => attempt + 1);
      return;
    }
    await refetch();
  }, [voterId, refetch]);

  const handleSubmit = useCallback(
    async (title: string, description: string, email: string | undefined, images: LocalImage[]) => {
      if (!voterId) throw new Error('Request author is not ready');
      await sendWithImages(client, images, (attachmentIds) => client.createRequest({
        title,
        description,
        submitterIdentifier: voterId,
        ...(email ? { email } : {}),
        attachmentIds,
      }));
      setIsAdding(false);
      void enablePush(client, push, locale);
      await refetch();
    },
    [voterId, client, push, locale, refetch]
  );

  const handleToggleVote = useCallback(
    async (requestId: string) => {
      if (!voterId || votingIdsRef.current.has(requestId)) return;

      // Block voting on pending requests
      const request = data?.items.find((r) => r.id === requestId);
      if (request && !request.isApproved) return;

      votingIdsRef.current.add(requestId);
      setVotingIds((prev) => new Set(prev).add(requestId));
      try {
        await client.toggleVote(requestId, voterId);
        await refetch();
      } catch {
        Alert.alert(strings.error, strings.mutationError);
      } finally {
        votingIdsRef.current.delete(requestId);
        setVotingIds((prev) => {
          const next = new Set(prev);
          next.delete(requestId);
          return next;
        });
      }
    },
    [voterId, client, refetch, data, strings]
  );

  // Detail view handlers
  const handleRequestPress = useCallback(
    async (request: FeatureRequest) => {
      setSelectedRequest(request);
      setComments([]);
      setIsLoadingComments(true);
      try {
        let authorIdentifier = voterId;
        if (!authorIdentifier) {
          try {
            authorIdentifier = await getOrCreateVoterId();
          } catch {
            // Comments remain readable even if local identity storage fails.
          }
        }
        const result = await client.getComments(request.id, authorIdentifier ?? undefined);
        setComments(result);
      } catch {
        // Silently fail — show empty comments
      } finally {
        setIsLoadingComments(false);
      }
    },
    [client, voterId]
  );

  useEffect(() => {
    if (!initialRequestId || voterId === null) return;
    let active = true;
    findRequest(client, initialRequestId, voterId).then((request) => {
      if (active && request) void handleRequestPress(request);
    }).catch(() => {
      // Stay on the board when the request cannot be loaded.
    });
    return () => { active = false; };
  }, [client, voterId, initialRequestId, handleRequestPress]);

  const handleBack = useCallback(() => {
    setSelectedRequest(null);
    setComments([]);
    refetch(); // Refresh list to get updated commentCount
  }, [refetch]);

  useEffect(() => {
    if (!nativeHeader || !onNavigationChange) return;
    onNavigationChange(selectedRequest
      ? { screen: 'detail', title: selectedRequest.title, onBack: handleBack }
      : isAdding
        ? { screen: 'create', title: strings.newRequest, onBack: () => setIsAdding(false) }
        : isChatOpen
          ? { screen: 'support', title: strings.supportTitle, onBack: () => setIsChatOpen(false) }
          : { screen: 'list', title: strings.title, onBack: onClose ?? (() => {}) });
  }, [nativeHeader, onNavigationChange, selectedRequest, isAdding, isChatOpen, strings, handleBack, onClose]);

  const handleAddComment = useCallback(
    async (content: string) => {
      if (!voterId || !selectedRequest) throw new Error('Comment author is not ready');
      setIsSubmittingComment(true);
      try {
        const comment = await client.addComment(selectedRequest.id, {
          content,
          authorIdentifier: voterId,
        });
        setComments((prev) => [...prev, { ...comment, isOwn: true }]);
        // Update local request commentCount
        setSelectedRequest((prev) =>
          prev ? { ...prev, commentCount: (prev.commentCount ?? 0) + 1 } : null
        );
      } finally {
        setIsSubmittingComment(false);
      }
    },
    [voterId, selectedRequest, client]
  );

  const handleToggleCommentVote = useCallback(
    async (commentId: string) => {
      if (!voterId || !selectedRequest || commentVotingIdsRef.current.has(commentId)) return;

      commentVotingIdsRef.current.add(commentId);
      setCommentVotingIds((prev) => new Set(prev).add(commentId));
      try {
        const { comment: updated } = await client.toggleCommentVote(
          selectedRequest.id,
          commentId,
          voterId
        );
        setComments((prev) =>
          prev.map((c) => (c.id === commentId
            ? { ...updated, isOwn: updated.isOwn ?? c.isOwn }
            : c))
        );
      } catch {
        Alert.alert(strings.error, strings.mutationError);
      } finally {
        commentVotingIdsRef.current.delete(commentId);
        setCommentVotingIds((prev) => {
          const next = new Set(prev);
          next.delete(commentId);
          return next;
        });
      }
    },
    [voterId, selectedRequest, client, strings]
  );

  const handleToggleRequestVoteInDetail = useCallback(async () => {
    if (!voterId || !selectedRequest || votingIdsRef.current.has(selectedRequest.id)) return;
    if (!selectedRequest.isApproved) return;

    const requestId = selectedRequest.id;
    votingIdsRef.current.add(requestId);
    setVotingIds((prev) => new Set(prev).add(requestId));
    try {
      const { request: updated, isVoting } = await client.toggleVote(requestId, voterId);
      setSelectedRequest((current) => current?.id === requestId ? { ...updated, hasVoted: isVoting } : current);
    } catch {
      Alert.alert(strings.error, strings.mutationError);
    } finally {
      votingIdsRef.current.delete(requestId);
      setVotingIds((prev) => {
        const next = new Set(prev);
        next.delete(requestId);
        return next;
      });
    }
  }, [voterId, selectedRequest, client, strings]);

  return (
    <ThemeContext.Provider value={theme}>
      <View style={[styles.container, { backgroundColor: theme.background }]}>
        {selectedRequest ? (
          <RequestDetailView
            request={selectedRequest}
            comments={comments}
            isLoadingComments={isLoadingComments}
            isSubmittingComment={isSubmittingComment}
            isVotingRequest={votingIds.has(selectedRequest.id)}
            commentVotingIds={commentVotingIds}
            locale={locale}
            strings={strings}
            insetTop={insets.top}
            insetBottom={insets.bottom}
            keyboardVerticalOffset={effectiveKeyboardOffset}
            isVisible={isActive}
            nativeHeader={nativeHeader}
            onBack={handleBack}
            onToggleRequestVote={handleToggleRequestVoteInDetail}
            onToggleCommentVote={handleToggleCommentVote}
            onAddComment={handleAddComment}
          />
        ) : isAdding ? (
          <CreateRequestForm
            strings={strings}
            emailCollection={emailCollection}
            uploads={config?.uploads}
            insetTop={insets.top}
            insetBottom={insets.bottom}
            keyboardVerticalOffset={effectiveKeyboardOffset}
            nativeHeader={nativeHeader}
            onSubmit={handleSubmit}
            onCancel={() => setIsAdding(false)}
          />
        ) : isChatOpen ? (
          <>
            {!nativeHeader && (
              <Header title={strings.supportTitle} strings={strings}
                onBack={() => setIsChatOpen(false)} insetTop={insets.top} />
            )}
            <SupportChat
              config={config}
              isVisible={isActive}
              locale={locale}
              strings={strings}
              insetBottom={insets.bottom}
              keyboardVerticalOffset={effectiveKeyboardOffset}
            />
          </>
        ) : (
          <>
            {!nativeHeader && <Header strings={strings} onClose={onClose} insetTop={insets.top} />}
            {isSupportEnabled && (
              <SupportEntry unreadCount={unreadCount} strings={strings} onPress={() => setIsChatOpen(true)} />
            )}
            <FilterTabs
              activeFilter={activeFilter}
              onFilterChange={setActiveFilter}
              strings={strings}
            />
            <RequestList
              data={data}
              isLoading={voterId === null ? voterIdError === null : isLoading}
              error={voterIdError ?? error}
              votingIds={votingIds}
              strings={strings}
              safeAreaBottom={insets.bottom}
              onToggleVote={handleToggleVote}
              onRefetch={handleRefetch}
              onRequestPress={handleRequestPress}
              header={shipped && storeUrl ? (
                <ShippedReviewCard
                  request={shipped.request}
                  isOwn={shipped.isOwn}
                  storeUrl={storeUrl}
                  strings={strings}
                  isVisible={isActive && isAppActive}
                  onShown={notifyShipped}
                  onPress={handleRequestPress}
                  onDismiss={() => setShipped(null)}
                />
              ) : null}
            />
            {showBranding && <Branding safeAreaBottom={insets.bottom} />}
            <Fab strings={strings} onPress={() => setIsAdding(true)} safeAreaBottom={insets.bottom} />
          </>
        )}
        {safeAreaBottom === undefined && <BottomInsetProbe onChange={setCoveredBottom} />}
      </View>
    </ThemeContext.Provider>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
});
