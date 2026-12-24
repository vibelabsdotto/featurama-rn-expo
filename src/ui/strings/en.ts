export interface FeaturamaStrings {
  title: string;
  filterNew: string;
  filterPlanned: string;
  filterInProgress: string;
  filterDone: string;
  titlePlaceholder: string;
  descriptionPlaceholder: string;
  submit: string;
  cancel: string;
  back: string;
  close: string;
  empty: string;
  emptyHint: string;
  emailPlaceholder: string;
  emailEncouragement: string;
  emailRequired: string;
  emailSkipTitle: string;
  emailSkipMessage: string;
  emailSkipConfirm: string;
  emailInvalid: string;
  error: string;
  mutationError: string;
  retry: string;
  comments: string;
  commentsCount: string;
  noComments: string;
  noCommentsHint: string;
  commentPlaceholder: string;
  postComment: string;
  developerBadge: string;
  youBadge: string;
  userBadge: string;
  voteComment: string;
  pendingReview: string;
  badgePlanned: string;
  badgeDeclined: string;
  newRequest: string;
  shippedTitleOwn: string;
  shippedTitleVoted: string;
  /** {title} is replaced with the request title. */
  shippedBody: string;
  rateApp: string;
  rateOpenError: string;
  supportEntry: string;
  supportTitle: string;
  supportEmpty: string;
  supportEmptyHint: string;
  supportPlaceholder: string;
  supportSend: string;
  supportSending: string;
  supportFailed: string;
  supportOffline: string;
  supportUnavailable: string;
  /** {count} is replaced with the number. */
  supportUnread: string;
  today: string;
  yesterday: string;
  addImage: string;
  removeImage: string;
  openImage: string;
  imageError: string;
}

export const defaultStrings: FeaturamaStrings = {
  title: 'Feature Requests',
  filterNew: 'New',
  filterPlanned: 'Planned',
  filterInProgress: 'In Progress',
  filterDone: 'Done',
  titlePlaceholder: 'Feature title',
  descriptionPlaceholder: 'Describe the feature...',
  submit: 'Submit',
  cancel: 'Cancel',
  back: 'Back',
  close: 'Close',
  emailPlaceholder: 'Your email address',
  emailEncouragement: 'Add your email so we can follow up',
  emailRequired: 'Email is required',
  emailSkipTitle: 'Submit without email?',
  emailSkipMessage: "You haven't entered an email. We won't be able to follow up with you.",
  emailSkipConfirm: 'Submit anyway',
  emailInvalid: 'Please enter a valid email address',
  empty: 'No feature requests yet',
  emptyHint: 'Be the first to suggest a feature!',
  error: 'Something went wrong',
  mutationError: 'Could not save the change. Please check your connection and try again.',
  retry: 'Retry',
  comments: 'Comments',
  commentsCount: '{count} comments',
  noComments: 'No comments yet',
  noCommentsHint: 'Be the first to share your thoughts',
  commentPlaceholder: 'Write a comment...',
  postComment: 'Post',
  developerBadge: 'Developer',
  youBadge: 'You',
  userBadge: 'User',
  voteComment: 'Vote for comment',
  pendingReview: 'Pending Review',
  badgePlanned: 'Planned',
  badgeDeclined: 'Declined',
  newRequest: 'New Request',
  shippedTitleOwn: 'Your idea is live',
  shippedTitleVoted: 'An idea you voted for is live',
  shippedBody: '"{title}" is now in the app.',
  rateApp: 'Rate the app',
  rateOpenError: 'Couldn\'t open the store.',
  supportEntry: 'Ask a question or report a problem',
  supportTitle: 'Support',
  supportEmpty: 'How can we help?',
  supportEmptyHint: 'Ask a question or describe a problem. You will get the reply here.',
  supportPlaceholder: 'Write a message...',
  supportSend: 'Send message',
  supportSending: 'Sending...',
  supportFailed: 'Not sent. Tap to try again.',
  supportOffline: 'No connection. Trying again...',
  supportUnavailable: 'Support chat is not available right now.',
  supportUnread: 'Unread messages: {count}',
  today: 'Today',
  yesterday: 'Yesterday',
  addImage: 'Add image',
  removeImage: 'Remove image',
  openImage: 'Open image',
  imageError: 'This image cannot be used. Please choose another one.',
};
