import type { JSX } from 'react';
import { useState } from 'react';
import { Image, StyleSheet, TouchableOpacity, View } from 'react-native';
import { useTheme } from '../theme/ThemeContext';
import { ImagePreview } from './ImagePreview';
import type { FeaturamaStrings } from '../strings/en';

interface AttachmentImagesProps {
  uris: string[];
  strings: FeaturamaStrings;
  alignRight?: boolean;
}

/** Image thumbnails that open a full-screen preview. */
export function AttachmentImages({ uris, strings, alignRight = false }: AttachmentImagesProps): JSX.Element {
  const theme = useTheme();
  const [previewUri, setPreviewUri] = useState<string | null>(null);

  return (
    <View style={[styles.container, alignRight && styles.alignRight]}>
      {uris.map((uri, index) => (
        <TouchableOpacity
          key={index}
          activeOpacity={0.8}
          onPress={() => setPreviewUri(uri)}
          accessibilityRole="imagebutton"
          accessibilityLabel={strings.openImage}
        >
          <Image
            source={{ uri }}
            style={[
              uris.length === 1 ? styles.single : styles.thumbnail,
              { backgroundColor: theme.gray100, borderColor: theme.border },
            ]}
          />
        </TouchableOpacity>
      ))}
      <ImagePreview uri={previewUri} strings={strings} onClose={() => setPreviewUri(null)} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  alignRight: {
    justifyContent: 'flex-end',
  },
  single: {
    width: 200,
    height: 200,
    borderRadius: 15,
    borderWidth: StyleSheet.hairlineWidth,
  },
  thumbnail: {
    width: 104,
    height: 104,
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
  },
});
