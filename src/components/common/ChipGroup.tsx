import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { AppText, Chip } from '@/components/ui';
import { spacing } from '@/theme';

export type ChipGroupProps<T extends string> = {
  /** Bold label above the chips. */
  label?: string;
  /** Grey line under the label. */
  hint?: string;
  options: readonly T[];
  value?: string | null;
  /** Multi-select: the chips that are on (onChange then toggles one). */
  multi?: readonly string[];
  onChange: (v: T) => void;
  style?: StyleProp<ViewStyle>;
};

/** Labelled, wrapping row of chips, single- or multi-select (quick replies, reasons, slots, durations). */
export function ChipGroup<T extends string>({ label, hint, options, value, multi, onChange, style }: ChipGroupProps<T>) {
  return (
    <View style={[styles.wrap, style]}>
      {label ? (
        <View style={styles.head}>
          <AppText variant="body" weight="bold">
            {label}
          </AppText>
          {hint ? (
            <AppText variant="caption" color="inkMuted">
              {hint}
            </AppText>
          ) : null}
        </View>
      ) : null}
      <View accessibilityRole={multi ? undefined : 'radiogroup'} accessibilityLabel={label} style={styles.chips}>
        {options.map((o) => (
          <Chip key={o} label={o} tone="medium" selected={multi ? multi.includes(o) : value === o} onPress={() => onChange(o)} />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: spacing.md },
  head: { gap: spacing.xxs },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md },
});
