import { StyleSheet, View } from 'react-native';
import { AppText, Tap } from '@/components/ui';
import { colors, radius, size, spacing } from '@/theme';

export type StepperProps = {
  value: number;
  onChange: (v: number) => void;
  min?: number;
  max?: number;
  /** Disable "+" even below max (e.g. order limit reached). */
  canAdd?: boolean;
  decLabel: string;
  incLabel: string;
};

/** − value + quantity control (tickets, people, guests). */
export function Stepper({ value, onChange, min = 0, max = 99, canAdd = true, decLabel, incLabel }: StepperProps) {
  const dec = value > min;
  const inc = value < max && canAdd;
  return (
    <View style={styles.wrap}>
      <Tap disabled={!dec} accessibilityLabel={decLabel} onPress={() => onChange(value - 1)} style={[styles.btn, dec ? styles.on : styles.off]}>
        <AppText variant="title" size="h4" lineHeight={22} color={dec ? 'onPrimary' : 'inkFaint'}>
          −
        </AppText>
      </Tap>
      <AppText variant="subTitle" align="center" accessibilityLiveRegion="polite" style={styles.n}>
        {String(value)}
      </AppText>
      <Tap disabled={!inc} accessibilityLabel={incLabel} onPress={() => onChange(value + 1)} style={[styles.btn, inc ? styles.on : styles.off]}>
        <AppText variant="title" size="h4" lineHeight={22} color={inc ? 'onPrimary' : 'inkFaint'}>
          +
        </AppText>
      </Tap>
    </View>
  );
}

const BTN = size.chip;
const styles = StyleSheet.create({
  wrap: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs, backgroundColor: colors.surfaceSoft, borderRadius: radius.x2, padding: spacing.xs },
  btn: { width: BTN, height: BTN, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  on: { backgroundColor: colors.primary },
  off: { backgroundColor: colors.surface, borderWidth: size.hairline, borderColor: colors.border },
  n: { minWidth: spacing.x6 },
});
