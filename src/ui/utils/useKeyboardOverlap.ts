import { useCallback, useEffect, useRef, useState } from 'react';
import { Dimensions, Keyboard, Platform, TurboModuleRegistry } from 'react-native';
import type { KeyboardEvent, LayoutChangeEvent } from 'react-native';
import type { Spec } from '../../NativeFeaturamaInsets';

/**
 * Space a bottom-anchored composer must leave for the keyboard.
 * Attach `onLayout` to the container that fills the screen.
 * Pass `isActive: false` while another screen covers the composer.
 */
export function useKeyboardOverlap(keyboardVerticalOffset: number, isActive: boolean): {
  overlap: number;
  onLayout: (event: LayoutChangeEvent) => void;
} {
  // On Android, manually track keyboard height instead of using KeyboardAvoidingView
  // which doesn't properly reset after keyboard dismissal.
  const [androidKeyboardHeight, setAndroidKeyboardHeight] = useState(0);
  useEffect(() => {
    if (Platform.OS !== 'android') return;
    const showSub = Keyboard.addListener('keyboardDidShow', (e) => {
      setAndroidKeyboardHeight(e.endCoordinates.height);
    });
    const hideSub = Keyboard.addListener('keyboardDidHide', () => {
      setAndroidKeyboardHeight(0);
    });
    return () => { showSub.remove(); hideSub.remove(); };
  }, []);

  // A window that is not edge-to-edge can shrink by exactly the keyboard height, for example
  // the one of an RN Modal. The last container heights, newest last, show this no matter
  // whether the layout or the keyboard event arrives first.
  const [androidHeights, setAndroidHeights] = useState([0]);
  const handleAndroidLayout = useCallback((event: LayoutChangeEvent) => {
    const { height } = event.nativeEvent.layout;
    setAndroidHeights((heights) => [...heights.filter((h) => h !== height), height].slice(-8));
  }, []);
  const androidHeight = androidHeights[androidHeights.length - 1];
  const isResizedByHost = androidHeights.some((h) => Math.abs(h - androidHeight - androidKeyboardHeight) <= 1);

  // With `adjustPan` the system would move the window on top of the margin set here.
  useEffect(() => {
    if (Platform.OS !== 'android' || !isActive) return;
    const native = TurboModuleRegistry.get<Spec>('FeaturamaInsets');
    // Missing in Expo Go and in binaries built before 0.2.0.
    if (!native?.setComposerActive) return;
    native.setComposerActive(true);
    return () => native.setComposerActive(false);
  }, [isActive]);

  const isIOS = Platform.OS === 'ios';
  const keyboardHeight = useRef(0);
  const containerLayout = useRef({ width: 0, height: 0, restingHeight: 0 });
  const [keyboardOverlap, setKeyboardOverlap] = useState(0);
  const updateKeyboardOverlap = useCallback(() => {
    // The composer is bottom-anchored. Fabric's measureInWindow can omit a
    // native sheet's translation, so use keyboard height, not absolute view Y.
    const { height, restingHeight } = containerLayout.current;
    const resizedByHost = Math.max(0, restingHeight - height);
    setKeyboardOverlap(keyboardHeight.current === 0 ? 0
      : Math.max(0, keyboardHeight.current - resizedByHost + keyboardVerticalOffset));
  }, [keyboardVerticalOffset]);

  const handleContainerLayout = useCallback((event: LayoutChangeEvent) => {
    const { width, height } = event.nativeEvent.layout;
    const previous = containerLayout.current;
    // A width change starts a new orientation/layout baseline.
    const restingHeight = keyboardHeight.current === 0 || width !== previous.width
      ? height : previous.restingHeight;
    containerLayout.current = { width, height, restingHeight };
    updateKeyboardOverlap();
  }, [updateKeyboardOverlap]);

  useEffect(() => {
    if (!isIOS) return;
    const update = (event: KeyboardEvent) => {
      const { screenY, height } = event.endCoordinates;
      keyboardHeight.current = screenY >= Dimensions.get('window').height ? 0 : height;
      updateKeyboardOverlap();
    };
    const hide = () => {
      keyboardHeight.current = 0;
      setKeyboardOverlap(0);
    };
    const metrics = Keyboard.metrics();
    keyboardHeight.current = metrics?.height ?? 0;
    updateKeyboardOverlap();
    const change = Keyboard.addListener('keyboardWillChangeFrame', update);
    const changed = Keyboard.addListener('keyboardDidChangeFrame', update);
    const shown = Keyboard.addListener('keyboardDidShow', update);
    const hiding = Keyboard.addListener('keyboardWillHide', hide);
    const hidden = Keyboard.addListener('keyboardDidHide', hide);
    return () => { change.remove(); shown.remove(); hiding.remove(); hidden.remove(); changed.remove(); };
  }, [isIOS, updateKeyboardOverlap]);

  return isIOS
    ? { overlap: keyboardOverlap, onLayout: handleContainerLayout }
    : { overlap: isResizedByHost ? 0 : androidKeyboardHeight, onLayout: handleAndroidLayout };
}
