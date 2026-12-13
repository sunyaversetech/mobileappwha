import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { AppText, Icon, Radio, Sheet, Tap } from '@/components/ui';
import { bizToday, fmtIso, toIso } from '@/data/biz';
import { colors, radius, size, spacing } from '@/theme';

const DAYS_AHEAD = 28;

/** Labelled field that opens a list of the next four weeks (pause dates, block time). */
export function DateField({ label, value, onChange, min }: { label: string; value: string; onChange: (iso: string) => void; min?: string }) {
  const [open, setOpen] = useState(false);
  const [today] = useState(bizToday);
  const days = Array.from({ length: DAYS_AHEAD }, (_, i) => toIso(new Date(today.getFullYear(), today.getMonth(), today.getDate() + i))).filter((d) => !min || d >= min);
  return (
    <View style={styles.wrap}>
      <AppText variant="body" weight="semibold">
        {label}
      </AppText>
      <Tap onPress={() => setOpen(true)} accessibilityLabel={`${label}, ${fmtIso(value)}. Change`} style={styles.field}>
        <AppText variant="bodyLg" style={styles.flex}>
          {fmtIso(value)}
        </AppText>
        <Icon name="calendar" size={size.icon} color="inkMuted" />
      </Tap>
      <Sheet visible={open} onClose={() => setOpen(false)} title={label} gap={spacing.none}>
        <View accessibilityRole="radiogroup">
          {days.map((d) => (
            <Tap
              key={d}
              accessibilityRole="radio"
              accessibilityState={{ checked: d === value }}
              onPress={() => {
                onChange(d);
                setOpen(false);
              }}
              style={styles.row}
            >
              <AppText variant="rowTitle" style={styles.flex}>
                {fmtIso(d)}
              </AppText>
              <Radio selected={d === value} size={size.iconLg} />
            </Tap>
          ))}
        </View>
      </Sheet>
    </View>
  );
}

/** From / To pair; keeps To on or after From. */
export function DateRangeFields({ from, to, onChange }: { from: string; to: string; onChange: (from: string, to: string) => void }) {
  return (
    <View style={styles.pair}>
      <View style={styles.flex}>
        <DateField label="From" value={from} onChange={(f) => onChange(f, to < f ? f : to)} />
      </View>
      <View style={styles.flex}>
        <DateField label="To" value={to} min={from} onChange={(t) => onChange(from, t)} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: spacing.sm },
  flex: { flex: 1, minWidth: 0 },
  field: { height: size.field, borderRadius: radius.x2, borderWidth: size.border, borderColor: colors.border, paddingHorizontal: spacing.xl, flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  row: { minHeight: size.input, flexDirection: 'row', alignItems: 'center', gap: spacing.lg, borderBottomWidth: size.hairline, borderBottomColor: colors.hairline },
  pair: { flexDirection: 'row', gap: spacing.ml },
});
