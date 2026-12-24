import { useCallback, useMemo, useRef, useState } from 'react';
import { Alert } from 'react-native';
import { useFeaturama } from '../../hooks/useFeaturama';
import { prepareImage, resolveImagePicker, type LocalImage } from '../../uploads';
import type { UploadsConfig } from '../../types';
import type { FeaturamaStrings } from '../strings/en';

export interface ImageAttachments {
  images: LocalImage[];
  /** False without uploads on the server or without a picker. The image button is hidden then. */
  isAvailable: boolean;
  isFull: boolean;
  isPicking: boolean;
  pick: () => Promise<void>;
  remove: (image: LocalImage) => void;
  clear: () => void;
}

export function useImageAttachments(
  uploads: UploadsConfig | null | undefined,
  max: number,
  strings: FeaturamaStrings
): ImageAttachments {
  const { pickImages } = useFeaturama();
  const picker = useMemo(() => resolveImagePicker(pickImages), [pickImages]);
  const [images, setImages] = useState<LocalImage[]>([]);
  const [isPicking, setIsPicking] = useState(false);
  const pickingRef = useRef(false);
  const remaining = max - images.length;

  const pick = useCallback(async () => {
    if (!picker || !uploads || remaining <= 0 || pickingRef.current) return;
    pickingRef.current = true;
    setIsPicking(true);
    let failed = false;
    try {
      const picked = await picker({ limit: remaining });
      for (const image of picked.slice(0, remaining)) {
        try {
          const prepared = await prepareImage(image, uploads);
          setImages((current) => [...current, prepared]);
        } catch {
          failed = true;
        }
      }
    } catch {
      failed = true;
    } finally {
      pickingRef.current = false;
      setIsPicking(false);
    }
    if (failed) Alert.alert(strings.error, strings.imageError);
  }, [picker, uploads, remaining, strings]);

  const remove = useCallback((image: LocalImage) => {
    setImages((current) => current.filter((entry) => entry !== image));
  }, []);
  const clear = useCallback(() => setImages([]), []);

  return {
    images,
    isAvailable: uploads?.enabled === true && picker !== null,
    isFull: remaining <= 0,
    isPicking,
    pick,
    remove,
    clear,
  };
}
