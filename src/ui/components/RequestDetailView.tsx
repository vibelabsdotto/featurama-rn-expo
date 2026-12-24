import type { JSX } from 'react';
import { useMemo, useRef } from 'react';
import { View, Text, ScrollView, TouchableOpacity, ActivityIndicator, Platform, StyleSheet } from 'react-native';
import { useTheme } from '../theme/ThemeContext';
import { ChevronLeftIcon, ChevronUpIcon } from '../icons';
import { CommentItem } from './CommentItem';
import { AddCommentForm } from './AddCommentForm';
import { AttachmentImages } from './AttachmentImages';
import { useKeyboardOverlap } from '../utils/useKeyboardOverlap';
import type { FeatureRequest, Comment } from '../../types';
import type { FeaturamaStrings } from '../strings/en';
import type { SupportedLocale } from '../utils/locale';

interface RequestDetailViewProps {
  request: FeatureRequest;
  comments: Comment[];
  isLoadingComments: boolean;
  isSubmittingComment: boolean;
  isVotingRequest: boolean;
  commentVotingIds: Set<string>;
  locale: SupportedLocale;
  strings: FeaturamaStrings;
  insetTop: number;
  insetBottom: number;
  keyboardVerticalOffset: number;
  /** False while another screen covers the detail. */
  isVisible: boolean;
  nativeHeader?: boolean;
  onBack: () => void;
  onToggleRequestVote: () => void;
  onToggleCommentVote: (commentId: string) => void;
  onAddComment: (content: string) => Promise<void>;
}


export function RequestDetailView({
  request,
  comments,
  isLoadingComments,
  isSubmittingComment,
  isVotingRequest,
  commentVotingIds,
  locale,
  strings,
  insetTop,
  insetBottom,
  keyboardVerticalOffset,
  isVisible,
  nativeHeader = false,
  onBack,
  onToggleRequestVote,
  onToggleCommentVote,
  onAddComment,
}: RequestDetailViewProps): JSX.Element {
  const theme = useTheme();
  const statusLabels: Record<string, string> = {
    Requested: strings.filterNew,
    Roadmap: strings.filterPlanned,
    InProgress: strings.filterInProgress,
    Done: strings.filterDone,
    Declined: strings.badgeDeclined,
  };
  const hasVoted = request.hasVoted ?? false;
  const voteColor = hasVoted ? theme.accent : theme.textSecondary;
  const voteBg = hasVoted ? theme.accentLight : theme.gray100;
  const orderedComments = useMemo(() => comments
    .map((comment, index) => ({ comment, index, time: Date.parse(comment.createdAt) }))
    .sort((a, b) => {
      const aTime = Number.isNaN(a.time) ? Infinity : a.time;
      const bTime = Number.isNaN(b.time) ? Infinity : b.time;
      return aTime - bTime || a.index - b.index;
    })
    .map(({ comment }) => comment), [comments]);

  const scrollViewRef = useRef<ScrollView>(null);
  const scrollAfterSubmit = useRef(false);
  const handleAddComment = async (content: string) => {
    scrollAfterSubmit.current = true;
    try {
      await onAddComment(content);
    } catch (error) {
      scrollAfterSubmit.current = false;
      throw error;
    }
  };

  const { overlap, onLayout } = useKeyboardOverlap(keyboardVerticalOffset, isVisible);

  return (
    <View style={styles.container} onLayout={onLayout}>
      {/* Header */}
      {!nativeHeader && <View style={[styles.header, { paddingTop: insetTop + 8, backgroundColor: theme.background, borderColor: theme.border }]}>
        <TouchableOpacity onPress={onBack} style={styles.headerButton}
          accessibilityRole="button" accessibilityLabel={strings.back}>
          <ChevronLeftIcon size={22} color={theme.text} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: theme.text }]} numberOfLines={1}>{request.title}</Text>
        <View style={styles.headerButton} />
      </View>}

      {/* Content */}
      <ScrollView
        ref={scrollViewRef}
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        onContentSizeChange={() => {
          if (scrollAfterSubmit.current) {
            scrollAfterSubmit.current = false;
            scrollViewRef.current?.scrollToEnd({ animated: true });
          }
        }}
      >
        {/* Title + status */}
        <Text style={[styles.title, { color: theme.text }]}>{request.title}</Text>
        <View style={styles.badgeRow}>
          <View style={[styles.statusBadge, { backgroundColor: theme.accentLight }]}>
            <Text style={[styles.statusText, { color: theme.accent }]}>
              {statusLabels[request.status] ?? request.status}
            </Text>
          </View>
          {!request.isApproved && (
            <View style={[styles.statusBadge, { backgroundColor: theme.warningLight }]}>
              <Text style={[styles.statusText, { color: theme.warningText }]}>
                {strings.pendingReview}
              </Text>
            </View>
          )}
        </View>

        {/* Description */}
        <Text style={[styles.description, { color: theme.textSecondary }]}>{request.description}</Text>
        {request.attachments && request.attachments.length > 0 && (
          <View style={styles.attachments}>
            <AttachmentImages uris={request.attachments.map(({ url }) => url)} strings={strings} />
          </View>
        )}

        {/* Vote button */}
        <TouchableOpacity
          style={[styles.voteButton, { backgroundColor: voteBg }]}
          onPress={onToggleRequestVote}
          disabled={isVotingRequest || !request.isApproved}
        >
          {isVotingRequest ? (
            <ActivityIndicator size="small" color={voteColor} />
          ) : (
            <>
              <ChevronUpIcon size={18} color={voteColor} />
              <Text style={[styles.voteCount, { color: voteColor }]}>{request.voteCount}</Text>
            </>
          )}
        </TouchableOpacity>

        {/* Divider */}
        <View style={[styles.divider, { backgroundColor: theme.border }]} />

        {/* Comments section */}
        <Text style={[styles.sectionTitle, { color: theme.text }]}>
          {strings.comments} ({comments.length})
        </Text>

        {isLoadingComments ? (
          <ActivityIndicator size="small" color={theme.accent} style={styles.commentsLoading} />
        ) : comments.length === 0 ? (
          <View style={styles.emptyComments}>
            <Text style={[styles.emptyText, { color: theme.textSecondary }]}>{strings.noComments}</Text>
            <Text style={[styles.emptyHint, { color: theme.textSecondary }]}>{strings.noCommentsHint}</Text>
          </View>
        ) : (
          orderedComments.map((comment) => (
            <CommentItem
              key={comment.id}
              comment={comment}
              isOwn={comment.isOwn === true}
              isVoting={commentVotingIds.has(comment.id)}
              locale={locale}
              strings={strings}
              onToggleVote={onToggleCommentVote}
            />
          ))
        )}
      </ScrollView>

      {/* Add comment form */}
      <View style={overlap > 0 ? { marginBottom: overlap } : undefined}>
        <AddCommentForm
          strings={strings}
          isSubmitting={isSubmittingComment}
          safeAreaBottom={Platform.OS === 'ios' && overlap > 0 ? 0 : insetBottom}
          onSubmit={handleAddComment}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingBottom: 8,
    minHeight: 44,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  headerButton: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    flex: 1,
    fontSize: 17,
    fontWeight: '600',
    textAlign: 'center',
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 24,
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
    marginBottom: 8,
  },
  badgeRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 12,
  },
  statusBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 6,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '600',
  },
  description: {
    fontSize: 15,
    lineHeight: 22,
    marginBottom: 16,
  },
  attachments: {
    marginBottom: 16,
  },
  voteButton: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 8,
    gap: 6,
  },
  voteCount: {
    fontSize: 15,
    fontWeight: '700',
  },
  divider: {
    height: 1,
    marginVertical: 20,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 12,
  },
  commentsLoading: {
    marginTop: 16,
  },
  emptyComments: {
    alignItems: 'center',
    paddingVertical: 24,
  },
  emptyText: {
    fontSize: 14,
    fontWeight: '500',
  },
  emptyHint: {
    fontSize: 13,
    marginTop: 4,
  },
});
