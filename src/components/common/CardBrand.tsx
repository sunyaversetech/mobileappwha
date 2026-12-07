import { StyleSheet, View } from 'react-native';
import { AppText } from '@/components/ui';
import { colors, palette, radius } from '@/theme';

export type Brand = 'visa' | 'mastercard' | 'applePay' | 'googlePay' | 'venue';

const BRANDS: Record<Brand, { label: string; bg: string; fg: string }> = {
  visa: { label: 'VISA', bg: colors.surfaceSelected, fg: colors.link },
  mastercard: { label: 'MC', bg: colors.surfaceSelected, fg: colors.ink },
  applePay: { label: 'Pay', bg: palette.black, fg: colors.onPrimary },
  googlePay: { label: 'G Pay', bg: colors.surfaceMuted, fg: colors.ink },
  venue: { label: 'A$', bg: colors.successSoft, fg: colors.successStrong },
};

/** Small payment-brand chip (VISA, MC, Apple Pay, Google Pay). */
export function CardBrand({ brand, small }: { brand: Brand; small?: boolean }) {
  const b = BRANDS[brand];
  return (
    <View style={[styles.chip, small ? styles.sm : styles.md, { backgroundColor: b.bg }]}>
      <AppText variant="caption" weight="bold" color={b.fg}>
        {b.label}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  chip: { borderRadius: radius.md, alignItems: 'center', justifyContent: 'center' },
  md: { width: 48, height: 32 },
  sm: { width: 44, height: 30 },
});
