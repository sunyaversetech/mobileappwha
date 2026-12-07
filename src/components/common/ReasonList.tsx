import { StyleSheet, View } from 'react-native';
import { AppText, Radio, Tap } from '@/components/ui';
import { colors, size, spacing } from '@/theme';

const DOT = 22;

/** Single-choice list with radios on the right (refund, report and cancel reasons). */
export function ReasonList({ options, value, onChange }: { options: string[]; value: number | null; onChange: (i: number) => void }) {
  return (
    <View accessibilityRole="radiogroup">
      {options.map((label, i) => (
        <Tap key={label} accessibilityRole="radio" accessibilityState={{ checked: value === i }} onPress={() => onChange(i)} style={styles.row}>
          <AppText variant="bodyLg" weight="medium" style={styles.flex}>
            {label}
          </AppText>
          <Radio selected={value === i} size={DOT} />
        </Tap>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { minHeight: size.input, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.lg, paddingVertical: spacing.lg, borderBottomWidth: size.hairline, borderBottomColor: colors.hairline },
  flex: { flex: 1 },
});
