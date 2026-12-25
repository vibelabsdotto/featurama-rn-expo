import type { ComponentType, JSX, ReactNode } from 'react';
import { useEffect } from 'react';
import { Platform, StyleSheet } from 'react-native';
import type { ViewProps } from 'react-native';
import { loadSafeAreaContext } from '../utils/safeAreaContext';

interface SafeAreaContext {
  SafeAreaProvider: ComponentType<ViewProps & { children?: ReactNode }>;
  useSafeAreaInsets: () => { bottom: number };
}

interface BottomInsetProbeProps {
  onChange: (bottom: number) => void;
}

const safeArea: SafeAreaContext | null = Platform.OS === 'ios' ? loadSafeAreaContext() : null;

/**
 * Reports how much of the bottom of its parent the system covers. A native iOS tab bar lies on top
 * of the screen and is only part of the safe area of the views below it, not of the window.
 * Render it last: react-native-screens looks for a tab's scroll view along the first children.
 */
export function BottomInsetProbe({ onChange }: BottomInsetProbeProps): JSX.Element | null {
  if (!safeArea) return null;
  const { SafeAreaProvider } = safeArea;
  return (
    <SafeAreaProvider style={StyleSheet.absoluteFill} pointerEvents="none">
      <InsetReader context={safeArea} onChange={onChange} />
    </SafeAreaProvider>
  );
}

function InsetReader({ context, onChange }: BottomInsetProbeProps & { context: SafeAreaContext }): null {
  const { bottom } = context.useSafeAreaInsets();
  useEffect(() => onChange(bottom), [bottom, onChange]);
  return null;
}
