import type { ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { AppText } from '@/components/ui';
import { colors, radius, size, spacing } from '@/theme';

export type InfoRow = { label: string; value: ReactNode };

/** Bordered "label · value" table (Good to know, Getting there, booking details). */
export function InfoTable({ rows, style }: { rows: InfoRow[]; style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[styles.card, style]}>
      {rows.map((r, i) => (
        <View key={r.label} style={[styles.row, i < rows.length - 1 && styles.line]}>
          <AppText variant="body" color="inkMuted">
            {r.label}
          </AppText>
          {typeof r.value === 'string' ? (
            <AppText variant="body" weight="semibold" align="right" style={styles.value}>
              {r.value}
            </AppText>
          ) : (
            <View style={styles.custom}>{r.value}</View>
          )}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderWidth: size.hairline, borderColor: colors.hairline, borderRadius: radius.x4, paddingVertical: spacing.xs, paddingHorizontal: spacing.x2, backgroundColor: colors.surface },
  row: { flexDirection: 'row', justifyContent: 'space-between', gap: spacing.lg, paddingVertical: spacing.lg },
  line: { borderBottomWidth: size.hairline, borderBottomColor: colors.hairline },
  value: { flexShrink: 1 },
  custom: { flexShrink: 1, alignItems: 'flex-end', gap: spacing.xxs },
});
