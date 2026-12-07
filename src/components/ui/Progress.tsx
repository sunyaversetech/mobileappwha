import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { colors, size, spacing } from '@/theme';

export type ProgressBarProps = {
  /** 0–1. */
  value: number;
  height?: number;
  track?: string;
  fill?: string;
  style?: StyleProp<ViewStyle>;
};

/** Thin rounded progress track (setup checklists, step bars, sold-out meters). */
export function ProgressBar({ value, height = size.progress, track = colors.border, fill = colors.primary, style }: ProgressBarProps) {
  const pct = Math.max(0, Math.min(1, value)) * 100;
  return (
    <View
      accessibilityRole="progressbar"
      accessibilityValue={{ min: 0, max: 100, now: Math.round(pct) }}
      style={[styles.track, { height, borderRadius: height / 2, backgroundColor: track }, style]}
    >
      <View style={[styles.fill, { width: `${pct}%`, borderRadius: height / 2, backgroundColor: fill }]} />
    </View>
  );
}

/** Row of equal step bars ("Step 1 of 2"). */
export function StepBars({ count, current, style }: { count: number; current: number; style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[styles.steps, style]} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {Array.from({ length: count }, (_, i) => (
        <ProgressBar key={i} value={i < current ? 1 : 0} height={size.stepBar} style={styles.flex} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  track: { overflow: 'hidden' },
  fill: { height: '100%' },
  steps: { flexDirection: 'row', gap: spacing.sm },
  flex: { flex: 1 },
});
