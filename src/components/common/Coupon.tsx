import type { ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { AppText, Tap } from '@/components/ui';
import { colors, radius, size, spacing } from '@/theme';

export type CouponProps = {
  /** Big value on the stub, e.g. "20%". */
  big: string;
  /** Small caption under it, e.g. "off". */
  small: string;
  children: ReactNode;
  /** `rail` = slim 74px stub used in feed rails; `card` = 86px stub used in lists. */
  variant?: 'card' | 'rail' | 'manage';
  stubColor?: string;
  dimmed?: boolean;
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
};

const STUB_W = { card: 86, rail: 74, manage: 78 } as const;

/** Ticket-stub deal card with a dashed perforation (deals, catalog, deal editor). */
export function Coupon({ big, small, children, variant = 'card', stubColor = colors.surfaceSelected, dimmed, onPress, style }: CouponProps) {
  const rail = variant === 'rail';
  const body = (
    <>
      <View style={[styles.stub, { width: STUB_W[variant], backgroundColor: stubColor }, variant === 'card' && styles.stubCard]}>
        <AppText variant={variant === 'card' ? 'stat' : 'sectionTitle'} size={variant === 'card' ? 'h2' : 'h4'} lineHeight={variant === 'card' ? 28 : 24} align="center">
          {big}
        </AppText>
        {rail ? (
          <AppText variant="caption" weight="semibold" color="inkSoft">
            {small}
          </AppText>
        ) : (
          <AppText variant="eyebrow" tracking="label" color="link" align="center">
            {small}
          </AppText>
        )}
      </View>
      <View style={[styles.body, rail && styles.bodyRail]}>{children}</View>
    </>
  );
  const frame = [styles.frame, variant === 'card' ? styles.frameCard : styles.frameRail, dimmed && styles.dim, style];
  return onPress ? (
    <Tap onPress={onPress} style={frame}>
      {body}
    </Tap>
  ) : (
    <View style={frame}>{body}</View>
  );
}

const styles = StyleSheet.create({
  frame: { flexDirection: 'row', overflow: 'hidden', backgroundColor: colors.surface, borderWidth: size.hairline, borderColor: colors.border },
  frameCard: { borderRadius: radius.x4 },
  frameRail: { borderRadius: radius.x3 },
  dim: { opacity: 0.55 },
  stub: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xxs,
    paddingVertical: spacing.ml,
    paddingHorizontal: spacing.xs,
    borderRightWidth: 2,
    borderRightColor: colors.borderBlue,
    borderStyle: 'dashed',
  },
  stubCard: { paddingVertical: spacing.xl },
  body: { flex: 1, minWidth: 0, padding: spacing.xl, gap: spacing.xs },
  bodyRail: { paddingVertical: spacing.ml, paddingHorizontal: spacing.lg, gap: spacing.xxs },
});
