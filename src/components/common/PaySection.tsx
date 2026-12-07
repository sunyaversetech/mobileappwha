import { useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';
import { AppText, Button, Icon, IconButton, Radio, Tap, Toggle } from '@/components/ui';
import { allEventDeals } from '@/data/events';
import { promoCheck, type PromoContext } from '@/data/promos';
import { allProviderDeals } from '@/data/providers';
import { MY_DEALS } from '@/data/rewards';
import { useApp } from '@/store/AppStore';
import { colors, fontFamily, fontSize, letterSpacing, palette, radius, shadows, size, spacing } from '@/theme';
import { CardBrand, type Brand } from './CardBrand';

export type AppliedPromo = { code: string; off: number; title: string };

const money = (n: number) => `A$${n.toFixed(2)}`;

/** Points maths shared by Payment and BookPay: 100 pts = A$1, 1 point back per A$1 paid. */
export function payMath(sub: number, points: number, usePts: boolean) {
  const canUse = Math.max(0, Math.min(points, Math.floor(sub * 100)));
  const used = usePts ? canUse : 0;
  const pay = sub - used / 100;
  return { canUse, used, pay, earn: Math.floor(pay), total: money(pay) };
}

/** Promo and points discount rows, the GST total and points earned (bottom of an order summary). */
export function PayTotals({ promo, used, total, earn }: { promo: AppliedPromo | null; used: number; total: string; earn: number }) {
  return (
    <>
      {promo ? (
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
      <AppText variant="caption" weight="semibold" color="success" align="right" style={styles.earn}>
        {`Earns ${earn} points (1% back)`}
      </AppText>
    </>
  );
}

export type PromoPointsProps = {
  ctx: PromoContext;
  promo: AppliedPromo | null;
  onPromo: (p: AppliedPromo | null) => void;
  usePts: boolean;
  onUsePts: (v: boolean) => void;
  /** Points that would be spent right now (0 if none usable). */
  ptsUsable: number;
};

/** Promo code entry (with "From My deals" chips) and the Use points switch (Payment, BookPay). */
export function PromoPoints({ ctx, promo, onPromo, usePts, onUsePts, ptsUsable }: PromoPointsProps) {
  const { points, usedCodes, claimed } = useApp();
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState('');
  const [err, setErr] = useState('');

  const myCodes = [...MY_DEALS.filter((d) => d.st === 'Active').map((d) => d.code), ...[...allEventDeals(), ...allProviderDeals()].filter((d) => claimed[d.id]).map((d) => d.code)];
  const mine = [...new Set(myCodes)].filter((c) => !usedCodes[c] && c !== promo?.code && promoCheck(c, ctx, usedCodes).ok);

  const tryCode = (code: string) => {
    const r = promoCheck(code, ctx, usedCodes);
    if (r.ok) {
      onPromo({ code: r.code, off: r.off, title: r.title });
      setDraft('');
      setErr('');
      setOpen(false);
    } else {
      setDraft(code.toUpperCase());
      setErr(r.msg);
    }
  };

  const ptsShort = points > 0 ? `${usePts && ptsUsable ? `−${money(ptsUsable / 100)} · ` : ''}${points.toLocaleString('en-AU')} pts` : 'No points yet';

  return (
    <View style={styles.box} accessibilityLabel="Promo code and points">
      <View style={[styles.row, !open && styles.line]}>
        <Icon name="tag" size={size.iconMd} color="accent" />
        {promo ? (
          <>
            <AppText variant="rowTitle" numberOfLines={1} style={styles.flex}>
              {promo.code}{' '}
              <AppText variant="rowTitle" color="success">{`−${money(promo.off)}`}</AppText>
            </AppText>
            <IconButton icon="close" size={size.chipMd} iconSize={size.icon} iconColor={colors.inkMuted} accessibilityLabel="Remove promo code" onPress={() => onPromo(null)} style={styles.remove} />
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
            <Button label="Apply" size="sm" variant={draft.trim() ? 'primary' : 'ghost'} disabled={!draft.trim()} onPress={() => tryCode(draft)} />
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
      <Tap accessibilityRole="switch" accessibilityState={{ checked: usePts }} onPress={() => (ptsUsable > 0 || usePts) && onUsePts(!usePts)} style={styles.row}>
        <Icon name="points" size={size.iconMd} color={palette.amber700} strokeWidth={1.8} />
        <AppText variant="rowTitle" numberOfLines={1} style={styles.flex}>
          Use points{' '}
          <AppText variant="bodySm" color="inkMuted">
            {ptsShort}
          </AppText>
        </AppText>
        <Toggle value={usePts} onChange={() => (ptsUsable > 0 || usePts) && onUsePts(!usePts)} accessibilityLabel="Use points" />
      </Tap>
    </View>
  );
}

/* ---------- Pay with ---------- */

export type PayMethod = { brand: Brand; name: string; note: string };

/** Extra option for businesses you visit (BookPay). */
export const PAY_AT_VENUE: PayMethod = { brand: 'venue', name: 'Pay at the venue', note: 'Card or cash on the day · points can’t be used' };

export const PAY_METHODS: PayMethod[] = [
  { brand: 'applePay', name: 'Apple Pay', note: 'Fastest checkout' },
  { brand: 'visa', name: 'Visa ···· 4242', note: 'Saved card' },
  { brand: 'googlePay', name: 'Google Pay', note: 'Pay with your Google account' },
];

/** "Pay with" method cards with radio selection. */
export function PayMethods({ value, onChange, onAddCard, extra = [] }: { value: number; onChange: (i: number) => void; onAddCard?: () => void; extra?: PayMethod[] }) {
  return (
    <View style={styles.methods}>
      <AppText variant="cardTitle">Pay with</AppText>
      {[...PAY_METHODS, ...extra].map((m, i) => {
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
  input: { flex: 1, minWidth: 0, height: '100%', fontFamily: fontFamily.body.semibold, fontSize: fontSize.body, letterSpacing: letterSpacing.label, color: colors.ink },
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
