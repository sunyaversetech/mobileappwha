import { useState } from 'react';
import { Platform, StyleSheet, TextInput, View } from 'react-native';
import { AppText, Button, Icon, IconButton, Radio, Tap, Toggle } from '@/components/ui';
import { colors, fontFamily, fontSize, letterSpacing, noFocusRing, palette, radius, shadows, size, spacing } from '@/theme';
import { CardBrand, type Brand } from './CardBrand';

/** A promo code the server accepted, and what it took off. */
export type AppliedPromo = { code: string; off: number; title: string };

const money = (n: number) => `A$${n.toFixed(2)}`;

/** Points earned on a card payment: 1 point per A$1 paid. */
export const pointsEarned = (paid: number) => Math.floor(paid);

/** A label and amount line in an order summary (fees, surcharges). Negative amounts read as discounts. */
export function FeeRow({ label, amount }: { label: string; amount: number }) {
  const off = amount < 0;
  return (
    <View style={styles.kv}>
      <AppText variant="body" color={off ? 'success' : 'inkSoft'}>
        {label}
      </AppText>
      <AppText variant="body" color={off ? 'success' : 'inkSoft'} weight={off ? 'semibold' : undefined}>
        {off ? `−${money(-amount)}` : money(amount)}
      </AppText>
    </View>
  );
}

/** Promo and points discount rows, the GST total and points earned (bottom of an order summary). */
export function PayTotals({ promo, used, total, earn }: { promo: AppliedPromo | null; used: number; total: string; earn: number }) {
  return (
    <>
      {promo && promo.off > 0 ? (
        <View style={styles.kv}>
          <AppText variant="body" color="success">{`Promo (${promo.code})`}</AppText>
          <AppText variant="body" weight="semibold" color="success">{`−${money(promo.off)}`}</AppText>
        </View>
      ) : null}
      {used > 0 ? (
        <View style={styles.kv}>
          <AppText variant="body" color="success">{`Points (${used.toLocaleString('en-AU')} pts)`}</AppText>
          <AppText variant="body" weight="semibold" color="success">{`−${money(used / 100)}`}</AppText>
        </View>
      ) : null}
      <View style={styles.totalRow}>
        <View>
          <AppText variant="rowTitle">Total</AppText>
          <AppText variant="caption" color="inkMuted">
            Includes GST
          </AppText>
        </View>
        <AppText variant="title">{total}</AppText>
      </View>
      {earn > 0 ? (
        <AppText variant="caption" weight="semibold" color="success" align="right" style={styles.earn}>
          {`Earns ${earn} points (1% back)`}
        </AppText>
      ) : null}
    </>
  );
}

export type PromoPointsProps = {
  promo: AppliedPromo | null;
  /** Checks a code with the server; resolves to an error message, or null when applied. */
  onApply: (code: string) => Promise<string | null>;
  onRemove: () => void;
  /** Claimed codes offered as one-tap chips ("From My deals"). */
  suggestions?: string[];
  usePts: boolean;
  onUsePts: (v: boolean) => void;
  /** The person's points balance. */
  balance: number;
  /** Points that would be spent right now (0 if none usable). */
  ptsUsable: number;
  /** Points can't be used here (signed out, or paying at the venue). */
  ptsDisabled?: boolean;
  /** Why points can't be used. */
  ptsNote?: string;
};

/** Promo code entry (with "From My deals" chips) and the Use points switch (Payment, BookPay). */
export function PromoPoints({ promo, onApply, onRemove, suggestions = [], usePts, onUsePts, balance, ptsUsable, ptsDisabled, ptsNote }: PromoPointsProps) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState('');
  const [err, setErr] = useState('');
  const [checking, setChecking] = useState(false);

  const mine = [...new Set(suggestions)].filter((c) => c !== promo?.code);

  const tryCode = async (code: string) => {
    const c = code.trim().toUpperCase();
    if (!c) return;
    setDraft(c);
    setChecking(true);
    const msg = await onApply(c);
    setChecking(false);
    if (msg) setErr(msg);
    else {
      setDraft('');
      setErr('');
      setOpen(false);
    }
  };

  const canToggle = !ptsDisabled && (ptsUsable > 0 || usePts);
  const ptsShort = ptsDisabled
    ? (ptsNote ?? 'Not available')
    : balance > 0
      ? `${usePts && ptsUsable ? `−${money(ptsUsable / 100)} · ` : ''}${balance.toLocaleString('en-AU')} pts`
      : 'No points yet';

  return (
    <View style={styles.box} accessibilityLabel="Promo code and points">
      <View style={[styles.row, !open && styles.line]}>
        <Icon name="tag" size={size.iconMd} color="accent" />
        {promo ? (
          <>
            <AppText variant="rowTitle" numberOfLines={1} style={styles.flex}>
              {promo.code}{' '}
              {promo.off > 0 ? <AppText variant="rowTitle" color="success">{`−${money(promo.off)}`}</AppText> : null}
            </AppText>
            <IconButton icon="close" size={size.chipMd} iconSize={size.icon} iconColor={colors.inkMuted} accessibilityLabel="Remove promo code" onPress={onRemove} style={styles.remove} />
          </>
        ) : (
          <>
            <AppText variant="rowTitle" style={styles.flex}>
              Promo code
            </AppText>
            <Tap
              accessibilityState={{ expanded: open }}
              onPress={() => {
                setOpen(!open);
                setErr('');
                setDraft('');
              }}
              style={styles.add}
            >
              <AppText variant="body" weight="semibold" color="link">
                {open ? 'Cancel' : 'Add'}
              </AppText>
            </Tap>
          </>
        )}
      </View>
      {open && !promo ? (
        <View style={[styles.entry, styles.line]}>
          <View style={styles.inputRow}>
            <View style={[styles.inputWrap, err ? styles.inputErr : null]}>
              <TextInput
                value={draft}
                onChangeText={(t) => {
                  setDraft(t.toUpperCase());
                  setErr('');
                }}
                onSubmitEditing={() => tryCode(draft)}
                placeholder="Enter promo code"
                placeholderTextColor={colors.inkFaint}
                autoCapitalize="characters"
                autoCorrect={false}
                accessibilityLabel="Promo code"
                style={styles.input}
              />
              {draft ? <IconButton icon="close" size={size.chipSm} iconSize={size.iconSm} iconColor={colors.inkMuted} accessibilityLabel="Clear promo code" onPress={() => setDraft('')} /> : null}
            </View>
            <Button label="Apply" size="sm" variant={draft.trim() ? 'primary' : 'ghost'} disabled={!draft.trim()} loading={checking} onPress={() => tryCode(draft)} />
          </View>
          {err ? (
            <View accessibilityRole="alert" style={styles.err}>
              <Icon name="info" size={size.iconSm + 2} />
              <AppText variant="bodySm" style={styles.flex}>
                {err}
              </AppText>
            </View>
          ) : null}
          {mine.length ? (
            <View style={styles.mine}>
              <AppText variant="bodySm" color="inkMuted">
                From My deals:
              </AppText>
              {mine.map((c) => (
                <Tap key={c} accessibilityLabel={`Use code ${c}`} onPress={() => tryCode(c)} style={styles.codeChip}>
                  <Icon name="tag" size={13} color="accent" />
                  <AppText variant="bodySm" weight="bold" style={styles.codeText}>
                    {c}
                  </AppText>
                </Tap>
              ))}
            </View>
          ) : null}
        </View>
      ) : null}
      <Tap accessibilityRole="switch" accessibilityState={{ checked: usePts, disabled: !canToggle }} onPress={() => canToggle && onUsePts(!usePts)} style={styles.row}>
        <Icon name="points" size={size.iconMd} color={palette.amber700} strokeWidth={1.8} />
        <AppText variant="rowTitle" numberOfLines={1} style={styles.flex}>
          Use points{' '}
          <AppText variant="bodySm" color="inkMuted">
            {ptsShort}
          </AppText>
        </AppText>
        <Toggle value={usePts} onChange={() => canToggle && onUsePts(!usePts)} accessibilityLabel="Use points" />
      </Tap>
    </View>
  );
}

/* ---------- Pay with ---------- */

export type PayMethod = { brand: Brand; name: string; note: string };

/** Extra option for businesses you visit (BookPay). */
export const PAY_AT_VENUE: PayMethod = { brand: 'venue', name: 'Pay at the venue', note: 'Card or cash on the day · points can’t be used' };

/** This platform's wallet, then card entry; both open the secure payment sheet. */
export const PAY_METHODS: PayMethod[] = [
  Platform.OS === 'android' ? { brand: 'googlePay', name: 'Google Pay', note: 'Fastest checkout' } : { brand: 'applePay', name: 'Apple Pay', note: 'Fastest checkout' },
  { brand: 'visa', name: 'Credit or debit card', note: 'Visa, Mastercard or Amex' },
];

/** "Pay with" method cards with radio selection. */
export function PayMethods({
  value,
  onChange,
  onAddCard,
  methods = PAY_METHODS,
  extra = [],
}: {
  value: number;
  onChange: (i: number) => void;
  onAddCard?: () => void;
  methods?: PayMethod[];
  extra?: PayMethod[];
}) {
  return (
    <View style={styles.methods}>
      <AppText variant="cardTitle">Pay with</AppText>
      {[...methods, ...extra].map((m, i) => {
        const on = value === i;
        return (
          <Tap key={m.name} accessibilityState={{ selected: on }} onPress={() => onChange(i)} style={[styles.method, on && styles.methodOn]}>
            <CardBrand brand={m.brand} small />
            <View style={styles.flex}>
              <AppText variant="rowTitle">{m.name}</AppText>
              <AppText variant="bodySm" color="inkMuted">
                {m.note}
              </AppText>
            </View>
            <Radio selected={on} size={20} />
          </Tap>
        );
      })}
      {onAddCard ? (
        <Tap onPress={onAddCard} style={styles.addCard}>
          <AppText variant="body" weight="semibold" color="link">
            + Add a new card
          </AppText>
        </Tap>
      ) : null}
    </View>
  );
}

/** Lock note under the pay methods. */
export function SecureNote({ policy }: { policy: string }) {
  return (
    <View style={styles.secure}>
      <Icon name="lock" size={size.iconSm + 2} color="inkMuted" />
      <AppText variant="caption" color="inkMuted" lineHeight={18} style={styles.flex}>
        {`Payments are encrypted. By paying you agree to the ${policy} and `}
        <AppText variant="caption" color="link">
          Terms
        </AppText>
        .
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, minWidth: 0 },
  box: { borderWidth: size.hairline, borderColor: colors.border, borderRadius: radius.x3, backgroundColor: colors.surface, overflow: 'hidden' },
  row: { minHeight: 54, paddingHorizontal: spacing.xl, flexDirection: 'row', alignItems: 'center', gap: spacing.lg },
  line: { borderBottomWidth: size.hairline, borderBottomColor: colors.hairline },
  remove: { marginRight: -spacing.md },
  add: { minHeight: size.touch, justifyContent: 'center' },
  entry: { paddingHorizontal: spacing.xl, paddingBottom: spacing.lg, gap: spacing.md },
  inputRow: { flexDirection: 'row', gap: spacing.md },
  inputWrap: { flex: 1, minWidth: 0, height: size.touch, borderWidth: size.border, borderColor: colors.border, borderRadius: size.touch / 2, paddingLeft: spacing.lg, paddingRight: spacing.xs, flexDirection: 'row', alignItems: 'center' },
  inputErr: { borderColor: colors.ink },
  input: { flex: 1, minWidth: 0, height: '100%', fontFamily: fontFamily.body.semibold, fontSize: fontSize.body, letterSpacing: letterSpacing.label, color: colors.ink, ...noFocusRing },
  err: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm },
  mine: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: spacing.md },
  codeChip: { height: size.chipSm, paddingHorizontal: spacing.lg, borderRadius: size.chipSm / 2, borderWidth: 1, borderStyle: 'dashed', borderColor: palette.blue300, backgroundColor: colors.surfaceSelected, flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  codeText: { letterSpacing: letterSpacing.wide },
  methods: { gap: spacing.ml },
  method: { minHeight: 64, borderRadius: radius.x3, backgroundColor: colors.surface, paddingVertical: spacing.ml, paddingHorizontal: spacing.xl, flexDirection: 'row', alignItems: 'center', gap: spacing.lg, borderWidth: 2, borderColor: colors.hairline },
  methodOn: { borderColor: colors.primary, ...shadows.soft },
  addCard: { alignSelf: 'flex-start', minHeight: size.touch, justifyContent: 'center' },
  secure: { flexDirection: 'row', gap: spacing.md },
  kv: { flexDirection: 'row', justifyContent: 'space-between', gap: spacing.lg },
  totalRow: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', paddingTop: spacing.lg, borderTopWidth: size.hairline, borderTopColor: colors.hairline },
  earn: { marginTop: -spacing.xs },
});
