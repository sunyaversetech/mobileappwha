import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { AppText, Icon, IconButton, Tap, useTopInset } from '@/components/ui';
import { colors, gutter, radius, size, spacing } from '@/theme';

export type FlowHeaderProps = {
  title: string;
  onBack?: () => void;
  /** Close (×) action; usually asks before leaving. */
  onClose?: () => void;
  /** "mm:ss" while tickets are held. */
  timer?: string;
  /** Progress segments: current step (1-based), total and label. */
  step?: { n: number; of: number; label: string };
  /** Extra content under the progress (event summary). */
  children?: ReactNode;
};

/** White header for checkout and booking steps: back, title, hold timer, close and step progress. */
export function FlowHeader({ title, onBack, onClose, timer, step, children }: FlowHeaderProps) {
  const top = useTopInset(spacing.xs);
  return (
    <View style={[styles.wrap, { paddingTop: top }]}>
      <View style={styles.row}>
        <IconButton icon="chevronLeft" iconSize={size.iconLg} accessibilityLabel="Back" onPress={onBack ?? (() => router.back())} style={styles.left} />
        <AppText variant="headerTitle" numberOfLines={1} style={styles.title}>
          {title}
        </AppText>
        {timer ? (
          <View accessibilityRole="timer" accessibilityLabel={`Tickets held for ${timer}`} style={styles.timer}>
            <Icon name="timer" size={15} />
            <AppText variant="body" weight="bold" style={styles.tabular}>
              {timer}
            </AppText>
          </View>
        ) : null}
        {onClose ? <IconButton icon="close" iconSize={size.iconLg} accessibilityLabel="Close" onPress={onClose} style={styles.right} /> : null}
      </View>
      {step ? (
        <View style={styles.step}>
          <View style={styles.bars}>
            {Array.from({ length: step.of }, (_, i) => (
              <View key={i} style={[styles.seg, i < step.n && styles.segOn]} />
            ))}
          </View>
          <AppText variant="bodySm" weight="semibold" color="inkMuted">{`Step ${step.n} of ${step.of} · ${step.label}`}</AppText>
        </View>
      ) : null}
      {children}
    </View>
  );
}

/** "Time's up" banner shown when held tickets or a held time slot are released. */
export function HoldExpired({ onRetry, message = 'Time’s up, so your tickets were released.' }: { onRetry: () => void; message?: string }) {
  return (
    <View accessibilityRole="alert" style={styles.expired}>
      <Icon name="alert" size={size.icon} />
      <AppText variant="bodySm" style={styles.flex}>
        {message}
      </AppText>
      <Tap onPress={onRetry}>
        <AppText variant="bodySm" weight="bold">
          Choose again
        </AppText>
      </Tap>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { backgroundColor: colors.surface, borderBottomWidth: size.hairline, borderBottomColor: colors.border, paddingHorizontal: gutter, paddingBottom: spacing.xl, gap: spacing.xl },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  left: { marginLeft: -spacing.ml },
  right: { marginRight: -spacing.ml },
  title: { flex: 1, minWidth: 0 },
  timer: { height: size.chipSm, paddingHorizontal: spacing.lg, borderRadius: size.chipSm / 2, backgroundColor: colors.surfaceSelected, flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  tabular: { fontVariant: ['tabular-nums'] },
  step: { gap: spacing.md, marginTop: -spacing.xs },
  bars: { flexDirection: 'row', gap: spacing.sm },
  seg: { flex: 1, height: spacing.xs, borderRadius: radius.xxs, backgroundColor: colors.border },
  segOn: { backgroundColor: colors.primary },
  expired: { flexDirection: 'row', alignItems: 'center', gap: spacing.ml, backgroundColor: colors.surfaceSelected, borderRadius: radius.x2, paddingVertical: spacing.lg, paddingHorizontal: spacing.xl },
  flex: { flex: 1 },
});
