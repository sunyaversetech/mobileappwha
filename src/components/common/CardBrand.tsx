import { StyleSheet, View } from 'react-native';
import { AppText } from '@/components/ui';
import { colors, palette, radius } from '@/theme';

export type Brand = 'visa' | 'mastercard' | 'amex' | 'card' | 'applePay' | 'googlePay' | 'venue';

const BRANDS: Record<Brand, { label: string; bg: string; fg: string }> = {
  visa: { label: 'VISA', bg: colors.surfaceSelected, fg: colors.link },
  mastercard: { label: 'MC', bg: colors.surfaceSelected, fg: colors.ink },
  amex: { label: 'AMEX', bg: colors.surfaceSelected, fg: colors.link },
  card: { label: 'CARD', bg: colors.surfaceMuted, fg: colors.ink },
  applePay: { label: 'Pay', bg: palette.black, fg: colors.onPrimary },
  googlePay: { label: 'G Pay', bg: colors.surfaceMuted, fg: colors.ink },
  venue: { label: 'A$', bg: colors.successSoft, fg: colors.successStrong },
};

const NAMES: Record<string, string> = { visa: 'Visa', mastercard: 'Mastercard', amex: 'Amex', discover: 'Discover', diners: 'Diners Club', jcb: 'JCB', unionpay: 'UnionPay' };

/** Stripe's card brand as a chip. */
export const brandOf = (brand: string): Brand => (brand === 'visa' || brand === 'mastercard' || brand === 'amex' ? brand : 'card');

/** "Visa ···· 4242" */
export const cardName = (brand: string, last4: string) => `${NAMES[brand] ?? 'Card'} ···· ${last4}`;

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
