import type { JSX } from 'react';
import { Image, Modal, Platform, ScrollView, StatusBar, StyleSheet, TouchableOpacity, View, useWindowDimensions } from 'react-native';
import { CloseIcon } from '../icons';
import { useAutoInsets } from '../utils/useAutoInsets';
import type { FeaturamaStrings } from '../strings/en';

const FALLBACK_TOP = Platform.OS === 'ios' ? 44 : StatusBar.currentHeight ?? 24;

interface ImagePreviewProps {
  uri: string | null;
  strings: FeaturamaStrings;
  onClose: () => void;
}

export function ImagePreview({ uri, strings, onClose }: ImagePreviewProps): JSX.Element {
  const { width, height } = useWindowDimensions();
  const { top } = useAutoInsets();

  return (
    <Modal
      visible={uri !== null}
      transparent
      statusBarTranslucent
      animationType="fade"
      supportedOrientations={['portrait', 'landscape']}
      onRequestClose={onClose}
    >
      <View style={styles.background}>
        {uri !== null && (
          <ScrollView
            maximumZoomScale={4}
            centerContent
            showsHorizontalScrollIndicator={false}
            showsVerticalScrollIndicator={false}
          >
            <Image
              source={{ uri }}
              style={{ width, height }}
              resizeMode="contain"
              accessible
              accessibilityRole="image"
              accessibilityLabel={strings.openImage}
            />
          </ScrollView>
        )}
        <TouchableOpacity
          onPress={onClose}
          style={[styles.closeButton, { top: Math.max(top, FALLBACK_TOP) + 8 }]}
          accessibilityRole="button"
          accessibilityLabel={strings.close}
        >
          <CloseIcon size={22} color="#ffffff" />
        </TouchableOpacity>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  background: {
    flex: 1,
    backgroundColor: '#000000',
  },
  closeButton: {
    position: 'absolute',
    right: 16,
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(60, 60, 67, 0.7)',
  },
});
