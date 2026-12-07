import { StyleSheet, View } from 'react-native';
import { CardBrand, type Brand } from '@/components/common/CardBrand';
import { AppText, Header, Icon, Pill, Screen, ScrollBody, Tap } from '@/components/ui';
import { colors, palette, size, spacing } from '@/theme';

const CARDS: { brand: Brand; name: string; note: string; isDefault?: boolean; editable?: boolean }[] = [
  { brand: 'visa', name: 'Visa ···· 4242', note: 'Expires 08/28', isDefault: true },
  { brand: 'mastercard', name: 'Mastercard ···· 8810', note: 'Expires 08/28', editable: true },
  { brand: 'applePay', name: 'Apple Pay', note: 'Available on this device' },
];

/** Saved cards and wallets (PaymentMethods). */
export default function PaymentMethods() {
  return (
    <Screen>
      <Header title="Payment methods" large />
      <ScrollBody padTop={spacing.x4} padBottom={spacing.x10} gap={spacing.x3}>
        <View>
          {CARDS.map((c) => (
            <View key={c.name} style={styles.row}>
              <CardBrand brand={c.brand} />
              <View style={styles.text}>
                <AppText variant="rowTitle">{c.name}</AppText>
                <AppText variant="bodySm" color="inkMuted">
                  {c.note}
                </AppText>
              </View>
              {c.isDefault ? <Pill label="Default" tone="ice" /> : null}
              {c.editable ? (
                <Tap style={styles.edit}>
                  <AppText variant="bodySm" weight="semibold" color="link">
                    Edit
                  </AppText>
                </Tap>
              ) : null}
            </View>
          ))}
        </View>
        <Tap style={styles.add}>
          <AppText variant="rowTitle">+ Add a card</AppText>
        </Tap>
        <View style={styles.note}>
          <Icon name="lock" size={size.iconSm + 2} color="inkMuted" />
          <AppText variant="caption" color="inkMuted" lineHeight={18} style={styles.text}>
            Card details are stored securely by our payment provider. WHA never sees your full card number.
          </AppText>
        </View>
      </ScrollBody>
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.lg, paddingVertical: spacing.xl, borderBottomWidth: size.hairline, borderBottomColor: colors.hairline },
  text: { flex: 1, minWidth: 0, gap: spacing.xxs },
  edit: { height: size.chipMd, paddingHorizontal: spacing.lg, justifyContent: 'center' },
  add: { height: size.input, borderRadius: size.input / 2, borderWidth: size.border, borderStyle: 'dashed', borderColor: palette.gray400, alignItems: 'center', justifyContent: 'center' },
  note: { flexDirection: 'row', gap: spacing.md },
});
