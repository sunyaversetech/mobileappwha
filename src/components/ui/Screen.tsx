import type { ReactNode } from 'react';
import { KeyboardAvoidingView, StyleSheet, type StyleProp, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { colors, gutter, spacing } from '@/theme';
import { KeyboardScrollView, type KeyboardScrollViewProps } from './KeyboardScroll';

export type ScreenProps = {
  children: ReactNode;
  background?: string;
  statusBar?: 'dark' | 'light';
  /** Move the content up when the keyboard opens (on by default). */
  avoidKeyboard?: boolean;
  style?: StyleProp<ViewStyle>;
};

/**
 * Full-screen container. Children decide their own top spacing (see `useTopInset`).
 * The content shrinks above the keyboard (padding on both platforms: Android is
 * edge-to-edge, so the window itself doesn't resize), keeping footers and fields in view.
 */
export function Screen({ children, background = colors.surface, statusBar = 'dark', avoidKeyboard = true, style }: ScreenProps) {
  return (
    <KeyboardAvoidingView behavior="padding" enabled={avoidKeyboard} style={[styles.root, { backgroundColor: background }, style]}>
      <StatusBar style={statusBar} />
      {children}
    </KeyboardAvoidingView>
  );
}

/** Top padding that clears the status bar like the design's 50–58px headers. */
export function useTopInset(extra: number = spacing.md) {
  const insets = useSafeAreaInsets();
  return insets.top + extra;
}

/** Bottom padding that clears the home indicator. */
export function useBottomInset(extra: number = spacing.x4) {
  const insets = useSafeAreaInsets();
  return Math.max(insets.bottom, spacing.md) + extra;
}

export type ScrollBodyProps = KeyboardScrollViewProps & {
  children: ReactNode;
  /** Horizontal gutter (default 20). Pass 0 for edge-to-edge. */
  padX?: number;
  gap?: number;
  padTop?: number;
  padBottom?: number;
};

/** The scrolling body used under a header on most screens. Keeps the field being typed in above the keyboard. */
export function ScrollBody({ children, padX = gutter, gap, padTop = spacing.x3, padBottom = spacing.x14, contentContainerStyle, ...rest }: ScrollBodyProps) {
  return (
    <KeyboardScrollView
      showsVerticalScrollIndicator={false}
      {...rest}
      style={[styles.flex, rest.style]}
      contentContainerStyle={[{ paddingHorizontal: padX, paddingTop: padTop, paddingBottom: padBottom, gap }, contentContainerStyle]}
    >
      {children}
    </KeyboardScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, overflow: 'hidden' },
  flex: { flex: 1 },
});
