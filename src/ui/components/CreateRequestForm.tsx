import type { JSX } from 'react';
import { useState, useCallback, useRef } from 'react';
import {
  View,
  Text,
  TextInput,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Alert,
  StyleSheet,
} from 'react-native';
import { useTheme } from '../theme/ThemeContext';
import { CloseIcon, ImageIcon } from '../icons';
import { ImageStrip } from './ImageStrip';
import { useImageAttachments } from '../utils/useImageAttachments';
import type { UploadsConfig } from '../../types';
import type { LocalImage } from '../../uploads';
import type { FeaturamaStrings } from '../strings/en';

const MAX_IMAGES = 5;

interface CreateRequestFormProps {
  strings: FeaturamaStrings;
  emailCollection: 'none' | 'optional' | 'required';
  uploads?: UploadsConfig | null;
  insetTop: number;
  insetBottom: number;
  keyboardVerticalOffset: number;
  nativeHeader?: boolean;
  onSubmit: (title: string, description: string, email: string | undefined, images: LocalImage[]) => Promise<void>;
  onCancel: () => void;
}

export function CreateRequestForm({
  strings,
  emailCollection,
  uploads,
  insetTop,
  insetBottom,
  keyboardVerticalOffset,
  nativeHeader = false,
  onSubmit,
  onCancel,
}: CreateRequestFormProps): JSX.Element {
  const theme = useTheme();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [email, setEmail] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [emailTouched, setEmailTouched] = useState(false);
  const { images, isAvailable, isFull, isPicking, pick, remove, clear } = useImageAttachments(uploads, MAX_IMAGES, strings);
  const submittingRef = useRef(false);
  const confirmingRef = useRef(false);

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  const trimmedEmail = email.trim();
  const emailError = emailCollection !== 'none' && trimmedEmail.length > 0 && !emailRegex.test(trimmedEmail)
    ? strings.emailInvalid
    : null;

  const canSubmit = Boolean(
    title.trim() &&
    !isSubmitting &&
    !isPicking &&
    !emailError &&
    (emailCollection !== 'required' || trimmedEmail)
  );

  const doSubmit = useCallback(async () => {
    // A state-only guard still permits two taps before React renders again.
    if (submittingRef.current) return;
    submittingRef.current = true;
    setIsSubmitting(true);
    try {
      await onSubmit(title.trim(), description.trim(), email.trim() || undefined, images);
      setTitle('');
      setDescription('');
      setEmail('');
      setEmailTouched(false);
      clear();
    } catch {
      // Rejection is handled at the event boundary, before any draft reset.
      Alert.alert(strings.error, strings.mutationError);
    } finally {
      submittingRef.current = false;
      setIsSubmitting(false);
    }
  }, [title, description, email, images, clear, onSubmit, strings]);

  const handleSubmit = useCallback(() => {
    if (!canSubmit || submittingRef.current || confirmingRef.current) return;
    if (emailCollection === 'optional' && !trimmedEmail) {
      confirmingRef.current = true;
      Alert.alert(
        strings.emailSkipTitle,
        strings.emailSkipMessage,
        [
          { text: strings.cancel, style: 'cancel', onPress: () => { confirmingRef.current = false; } },
          { text: strings.emailSkipConfirm, onPress: () => {
            confirmingRef.current = false;
            void doSubmit();
          } },
        ],
        { cancelable: true, onDismiss: () => { confirmingRef.current = false; } }
      );
      return;
    }
    void doSubmit();
  }, [canSubmit, emailCollection, trimmedEmail, strings, doSubmit]);

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={keyboardVerticalOffset}
    >
      {/* Header */}
      {!nativeHeader && <View style={[styles.header, { paddingTop: insetTop + 8, borderColor: theme.border }]}>
        <TouchableOpacity onPress={onCancel} style={styles.headerButton}
          accessibilityRole="button" accessibilityLabel={strings.close}>
          <CloseIcon size={22} color={theme.text} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: theme.text }]} numberOfLines={1}>
          {strings.newRequest}
        </Text>
        <TouchableOpacity
          style={[styles.submitButton, { backgroundColor: canSubmit ? theme.accent : theme.accentLight }]}
          onPress={handleSubmit}
          disabled={!canSubmit}
        >
          {isSubmitting ? (
            <ActivityIndicator size="small" color={theme.accentForeground} />
          ) : (
            <Text style={[styles.submitText, { color: canSubmit ? theme.accentForeground : theme.textSecondary }]}>
              {strings.submit}
            </Text>
          )}
        </TouchableOpacity>
      </View>}

      {/* Form body */}
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={[styles.scrollContent, { paddingBottom: insetBottom + 24 }]}
        keyboardShouldPersistTaps="handled"
      >
        <TextInput
          style={[styles.input, { backgroundColor: theme.secondary, color: theme.text }]}
          value={title}
          editable={!isSubmitting}
          onChangeText={setTitle}
          placeholder={strings.titlePlaceholder}
          placeholderTextColor={theme.textSecondary}
          autoFocus
        />
        <TextInput
          style={[styles.input, styles.textArea, { backgroundColor: theme.secondary, color: theme.text }]}
          value={description}
          editable={!isSubmitting}
          onChangeText={setDescription}
          placeholder={strings.descriptionPlaceholder}
          placeholderTextColor={theme.textSecondary}
          multiline
          numberOfLines={5}
          textAlignVertical="top"
        />
        {isAvailable && (
          <View style={styles.images}>
            <ImageStrip images={images} strings={strings} disabled={isSubmitting} onRemove={remove} />
            {!isFull && (
              <TouchableOpacity
                style={styles.addImageButton}
                onPress={() => void pick()}
                disabled={isPicking || isSubmitting}
                accessibilityRole="button"
              >
                {isPicking
                  ? <ActivityIndicator size="small" color={theme.accent} />
                  : <ImageIcon size={20} color={theme.accent} />}
                <Text style={[styles.addImageText, { color: theme.accent }]}>{strings.addImage}</Text>
              </TouchableOpacity>
            )}
          </View>
        )}
        {emailCollection !== 'none' && (
          <View>
            <TextInput
              style={[styles.input, { backgroundColor: theme.secondary, color: theme.text }]}
              value={email}
              editable={!isSubmitting}
              onChangeText={(text) => {
                setEmail(text);
                if (!emailTouched) setEmailTouched(true);
              }}
              placeholder={strings.emailPlaceholder}
              placeholderTextColor={theme.textSecondary}
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
            />
            {emailError && emailTouched ? (
              <Text style={[styles.emailHint, { color: '#ef4444' }]}>
                {emailError}
              </Text>
            ) : (
              <Text style={[styles.emailHint, { color: theme.textSecondary }]}>
                {emailCollection === 'required' ? strings.emailRequired : strings.emailEncouragement}
              </Text>
            )}
          </View>
        )}
        {nativeHeader && (
          <TouchableOpacity
            style={[styles.submitButton, styles.bodySubmitButton, { backgroundColor: canSubmit ? theme.accent : theme.accentLight }]}
            onPress={handleSubmit}
            disabled={!canSubmit}
          >
            {isSubmitting ? <ActivityIndicator size="small" color={theme.accentForeground} /> : (
              <Text style={[styles.submitText, { color: canSubmit ? theme.accentForeground : theme.textSecondary }]}>
                {strings.submit}
              </Text>
            )}
          </TouchableOpacity>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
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
  submitButton: {
    paddingVertical: 6,
    paddingHorizontal: 16,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 32,
    minWidth: 44,
  },
  submitText: {
    fontSize: 14,
    fontWeight: '600',
  },
  bodySubmitButton: {
    minHeight: 48,
    marginTop: 8,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
    gap: 12,
  },
  input: {
    padding: 14,
    borderRadius: 8,
    fontSize: 16,
  },
  textArea: {
    minHeight: 120,
  },
  images: {
    gap: 4,
  },
  addImageButton: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 8,
    minHeight: 44,
  },
  addImageText: {
    fontSize: 15,
    fontWeight: '500',
  },
  emailHint: {
    fontSize: 13,
    marginTop: 4,
  },
});
