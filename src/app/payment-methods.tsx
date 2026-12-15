import { useState } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { Redirect } from 'expo-router';
import { useQueryClient } from '@tanstack/react-query';
import { accountKeys, useSavedCards } from '@/api/hooks/useAccount';
import { useApiMutation } from '@/api/hooks/useApiMutation';
import { accountApi, type SavedCard } from '@/api/services/account';
import { CardBrand, brandOf, cardName } from '@/components/common/CardBrand';
import { LoadState } from '@/components/common/LoadState';
import { AppText, ConfirmSheet, Header, Icon, Pill, Screen, ScrollBody, Tap } from '@/components/ui';
import { paymentsAvailable, presentPayment } from '@/lib/payments';
import { useApp } from '@/store/AppStore';
import { colors, palette, size, spacing } from '@/theme';

const expiry = (c: SavedCard) => `Expires ${String(c.exp_month).padStart(2, '0')}/${String(c.exp_year).slice(-2)}`;

/** Saved cards and wallets (PaymentMethods). */
export default function PaymentMethods() {
  const { signedIn } = useApp();
  const cards = useSavedCards();
  const qc = useQueryClient();
  const [edit, setEdit] = useState<SavedCard | null>(null);
  const keep = (list: SavedCard[]) => qc.setQueryData(accountKeys.cards, list);

  const add = useApiMutation(
    async () => {
      const s = await accountApi.setupCard();
      return presentPayment({ clientSecret: s.setup_intent_client_secret, mode: 'setup', customerId: s.customer_id, ephemeralKey: s.ephemeral_key });
    },
    { invalidate: [accountKeys.cards], success: (saved) => (saved ? 'Card saved' : '') },
  );
  const makeDefault = useApiMutation((id: string) => accountApi.makeDefault(id), { success: 'Default card updated', onSuccess: keep });
  const remove = useApiMutation((id: string) => accountApi.removeCard(id), { success: 'Card removed', onSuccess: keep });

  if (!signedIn) return <Redirect href="/auth" />;

  return (
    <Screen>
      <Header title="Payment methods" large />
      <ScrollBody padTop={spacing.x4} padBottom={spacing.x10} gap={spacing.x3}>
        <LoadState skeleton="list" skeletonCount={3} query={cards}>
          <View>
            {(cards.data ?? []).map((c) => (
              <View key={c.id} style={styles.row}>
                <CardBrand brand={brandOf(c.brand)} />
                <View style={styles.text}>
                  <AppText variant="rowTitle">{cardName(c.brand, c.last4)}</AppText>
                  <AppText variant="bodySm" color="inkMuted">
                    {expiry(c)}
                  </AppText>
                </View>
                {c.default ? <Pill label="Default" tone="ice" /> : null}
                <Tap onPress={() => setEdit(c)} accessibilityLabel={`Edit ${cardName(c.brand, c.last4)}`} style={styles.edit}>
                  <AppText variant="bodySm" weight="semibold" color="link">
                    Edit
                  </AppText>
                </Tap>
              </View>
            ))}
            {Platform.OS === 'android' ? (
              <View style={styles.row}>
                <CardBrand brand="googlePay" />
                <View style={styles.text}>
                  <AppText variant="rowTitle">Google Pay</AppText>
                  <AppText variant="bodySm" color="inkMuted">
                    Available at checkout
                  </AppText>
                </View>
              </View>
            ) : null}
          </View>
          {paymentsAvailable ? (
            <Tap onPress={() => add.mutate()} disabled={add.isPending} style={styles.add}>
              <AppText variant="rowTitle">{add.isPending ? 'Opening…' : '+ Add a card'}</AppText>
            </Tap>
          ) : null}
        </LoadState>
        <View style={styles.note}>
          <Icon name="lock" size={size.iconSm + 2} color="inkMuted" />
          <AppText variant="caption" color="inkMuted" lineHeight={18} style={styles.text}>
            Card details are stored securely by our payment provider. WHA never sees your full card number.
          </AppText>
        </View>
      </ScrollBody>

      <ConfirmSheet
        visible={!!edit}
        onClose={() => setEdit(null)}
        title={edit ? cardName(edit.brand, edit.last4) : ''}
        message={edit ? `${expiry(edit)}.${edit.default ? ' This is the card used first when you pay.' : ''}` : ''}
        cancelLabel={edit?.default ? 'Cancel' : 'Make default'}
        onCancel={() => {
          if (edit && !edit.default) makeDefault.mutate(edit.id);
          setEdit(null);
        }}
        confirmLabel="Remove card"
        onConfirm={() => {
          if (edit) remove.mutate(edit.id);
          setEdit(null);
        }}
      />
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
