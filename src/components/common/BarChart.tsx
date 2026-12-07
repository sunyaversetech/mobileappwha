import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { AppText, Tap } from '@/components/ui';
import { colors, radius, size, spacing } from '@/theme';

export type BarDatum = { label: string; value: number; /** Spoken text for the bar. */ aria?: string };

export type BarChartProps = {
  data: BarDatum[];
  /** Height of the tallest bar. */
  height: number;
  /** Highlighted bar. */
  active?: number;
  /** Makes each bar a button that picks it. */
  onPick?: (i: number) => void;
  color?: string;
  activeColor?: string;
  /** Hairline under the bars (reports). */
  baseline?: boolean;
  gap?: number;
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
};

const MIN_PCT = 2;

/** Simple vertical bar chart with a label under each bar (earnings by day, report trends). */
export function BarChart({ data, height, active, onPick, color = colors.chartBarSoft, activeColor = colors.chartBarOn, baseline, gap = spacing.md, accessibilityLabel, style }: BarChartProps) {
  const max = Math.max(1, ...data.map((d) => d.value));
  return (
    <View accessibilityLabel={accessibilityLabel} style={[styles.wrap, style]}>
      <View style={[styles.bars, { height, gap }, baseline && styles.baseline]}>
        {data.map((d, i) => {
          const bar = <View style={[styles.bar, { height: `${Math.max(MIN_PCT, Math.round((d.value / max) * 100))}%`, backgroundColor: i === active ? activeColor : color }]} />;
          return onPick ? (
            <Tap key={d.label + i} onPress={() => onPick(i)} accessibilityLabel={d.aria ?? d.label} accessibilityState={{ selected: i === active }} style={styles.col}>
              {bar}
            </Tap>
          ) : (
            <View key={d.label + i} style={styles.col}>
              {bar}
            </View>
          );
        })}
      </View>
      <View style={[styles.labels, { gap }]}>
        {data.map((d, i) => (
          <AppText key={d.label + i} variant="caption" size="micro" color="inkMuted" align="center" numberOfLines={1} style={styles.label}>
            {d.label}
          </AppText>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: spacing.sm },
  bars: { flexDirection: 'row', alignItems: 'flex-end' },
  baseline: { borderBottomWidth: size.hairline, borderBottomColor: colors.border },
  col: { flex: 1, minWidth: 0, height: '100%', justifyContent: 'flex-end' },
  bar: { width: '100%', borderTopLeftRadius: radius.sm, borderTopRightRadius: radius.sm, borderBottomLeftRadius: radius.xxs, borderBottomRightRadius: radius.xxs },
  labels: { flexDirection: 'row' },
  label: { flex: 1, minWidth: 0 },
});
