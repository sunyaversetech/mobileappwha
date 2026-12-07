import type { ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { colors, gutter, shadows, size, spacing } from '@/theme';
import { AppText } from './AppText';
import { useBottomInset } from './Screen';

export type StickyFooterProps = {
  children: ReactNode;
  /** Optional summary on the left (e.g. "A$90 · 2 tickets"). */
  summary?: string;
  summarySub?: string;
  shadow?: boolean;
  style?: StyleProp<ViewStyle>;
};

/** Bottom action bar with hairline, used by checkout and booking steps. */
export function StickyFooter({ children, summary, summarySub, shadow, style }: StickyFooterProps) {
  const bottom = useBottomInset(spacing.md);
  return (
    <View style={[styles.bar, { paddingBottom: bottom }, shadow && shadows.sheet, style]}>
      {summary ? (
        <View style={styles.summary}>
          <AppText variant="cardTitle" numberOfLines={1}>
            {summary}
          </AppText>
          {summarySub ? (
            <AppText variant="bodySm" color="inkMuted" numberOfLines={1}>
              {summarySub}
            </AppText>
          ) : null}
        </View>
      ) : null}
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.lg,
    paddingHorizontal: gutter,
    paddingTop: spacing.lg,
    backgroundColor: colors.surface,
    borderTopWidth: size.hairline,
    borderTopColor: colors.hairline,
  },
  summary: { flex: 1, minWidth: 0, gap: spacing.xxs },
});
