import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, View, type ScrollViewProps, type StyleProp, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { colors, gutter, spacing } from '@/theme';

export type ScreenProps = {
  children: ReactNode;
  background?: string;
  statusBar?: 'dark' | 'light';
  style?: StyleProp<ViewStyle>;
};

/** Full-screen container. Children decide their own top spacing (see `useTopInset`). */
export function Screen({ children, background = colors.surface, statusBar = 'dark', style }: ScreenProps) {
  return (
    <View style={[styles.root, { backgroundColor: background }, style]}>
      <StatusBar style={statusBar} />
      {children}
    </View>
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

export type ScrollBodyProps = ScrollViewProps & {
  children: ReactNode;
  /** Horizontal gutter (default 20). Pass 0 for edge-to-edge. */
  padX?: number;
  gap?: number;
  padTop?: number;
  padBottom?: number;
};

/** The scrolling body used under a header on most screens. */
export function ScrollBody({ children, padX = gutter, gap, padTop = spacing.x3, padBottom = spacing.x14, contentContainerStyle, ...rest }: ScrollBodyProps) {
  return (
    <ScrollView
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
      {...rest}
      style={[styles.flex, rest.style]}
      contentContainerStyle={[{ paddingHorizontal: padX, paddingTop: padTop, paddingBottom: padBottom, gap }, contentContainerStyle]}
    >
      {children}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, overflow: 'hidden' },
  flex: { flex: 1 },
});
