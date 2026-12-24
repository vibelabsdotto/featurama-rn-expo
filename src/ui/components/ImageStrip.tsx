import type { JSX } from 'react';
import { Image, ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native';
import { useTheme } from '../theme/ThemeContext';
import { CloseIcon } from '../icons';
import type { LocalImage } from '../../uploads';
import type { FeaturamaStrings } from '../strings/en';

interface ImageStripProps {
  images: LocalImage[];
  strings: FeaturamaStrings;
  disabled?: boolean;
  onRemove: (image: LocalImage) => void;
}

/** Chosen images that are not sent yet. */
export function ImageStrip({ images, strings, disabled = false, onRemove }: ImageStripProps): JSX.Element | null {
  const theme = useTheme();
  if (images.length === 0) return null;

  return (
    <ScrollView
      horizontal
      style={styles.strip}
      contentContainerStyle={styles.content}
      showsHorizontalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
    >
      {images.map((image) => (
        <View key={image.uri}>
          <Image source={{ uri: image.uri }} style={[styles.image, { backgroundColor: theme.gray100 }]} />
          <TouchableOpacity
            style={[styles.removeButton, { backgroundColor: theme.text }]}
            hitSlop={12}
            disabled={disabled}
            onPress={() => onRemove(image)}
            accessibilityRole="button"
            accessibilityLabel={strings.removeImage}
          >
            <CloseIcon size={14} color={theme.background} />
          </TouchableOpacity>
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  strip: {
    flexGrow: 0,
  },
  content: {
    gap: 10,
    paddingTop: 8,
    paddingRight: 8,
  },
  image: {
    width: 64,
    height: 64,
    borderRadius: 10,
  },
  removeButton: {
    position: 'absolute',
    top: -8,
    right: -8,
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
