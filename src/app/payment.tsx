import { useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { useQueryClient } from '@tanstack/react-query';
import { usePointsBalance } from '@/api/hooks/useAccount';
import { useTicketOrder } from '@/api/hooks/useTicketOrder';
import { errorMessage } from '@/api/errors';
import { eventsApi, followApi, priceAndHold, toCartItems, type TicketPricing } from '@/api/services/events';
import { Artwork } from '@/components/common/Artwork';
import { FlowHeader, HoldExpired } from '@/components/common/FlowHeader';
import { LoadScreen } from '@/components/common/LoadState';
import { FeeRow, PAY_METHODS, PayMethods, PayTotals, pointsEarned, PromoPoints, SecureNote, type AppliedPromo } from '@/components/common/PaySection';
import { AppText, Button, ConfirmSheet, Icon, Screen, ScrollBody, StickyFooter, useToast } from '@/components/ui';
import { fmtDay, fmtTime, monUpper, WEEKDAYS } from '@/data/catalog';
import { fmtMoney, ticketsLabel, type EventInfo } from '@/data/events';
import { presentPayment } from '@/lib/payments';
import { useCountdown } from '@/lib/useCountdown';
import { useApp } from '@/store/AppStore';
import { colors, radius, shadows, size, spacing } from '@/theme';

const THUMB = 84;
const NOTCH = 20;
/** Stripe's smallest charge: points can't take an order below it. */
const MIN_CHARGE = 0.5;

/** What the promo took off: list price less the discounted price, per ticket. */
const promoOff = (p: TicketPricing) => p.items.reduce((a, it) => a + (it.originalPrice - it.unitPrice) * it.quantity, 0);

/** Step 3 of 3: order summary, promo code, points and payment method (Payment). */
export default function Payment() {
  const { event } = useTicketOrder();
  if (!event.data) return <LoadScreen skeleton="form" query={event} title="Payment" />;
  return <PaymentBody info={event.data} />;
}

function PaymentBody({ info }: { info: EventInfo }) {
  const ev = info.ev;
  const { order, setOrder, release } = useTicketOrder();
  const { signedIn, user, complete } = useApp();
  const balance = usePointsBalance();
  const qc = useQueryClient();
  const toast = useToast();
  const hold = useCountdown(order.holdUntil);
  const [method, setMethod] = useState(0);
  const [leave, setLeave] = useState(false);
  const [busy, setBusy] = useState(false);
  // A payment that went through stays paid: if the next step fails, Pay again skips the card sheet.
  const paidSecret = useRef<string | null>(null);

  const pricing = order.pricing;
  if (!pricing || !order.dbId) {
    return <HoldGone onRetry={() => router.dismissTo(`/tickets/${ev.key}`)} />;
  }
  const eventId = order.dbId;
  const items = toCartItems(order.qty);
  const n = items.reduce((a, it) => a + it.quantity, 0);
  const off = promoOff(pricing);
  const promo: AppliedPromo | null = order.promo && pricing.promoApplied ? { code: order.promo, off, title: order.promo } : null;
  const used = pricing.pointsUsed ?? 0;
  const total = fmtMoney(pricing.totalToPay);
  const earn = signedIn ? pointsEarned(pricing.totalToPay) : 0;
  const usable = Math.max(0, Math.min(balance, Math.round((pricing.totalToPay - MIN_CHARGE) * 100)));
  const city = info.placeLine.split(' · ')[0].replace(/ [A-Z]{2,3}$/, '');

  /** Re-prices with a new promo or points choice; the server swaps the hold over. */
  const reprice = async (next: { promo?: string; usePoints?: boolean }) => {
    const promoCode = 'promo' in next ? next.promo : order.promo;
    const usePoints = next.usePoints ?? order.usePoints ?? false;
    const r = await priceAndHold(eventId, items, { promoCode, usePoints, previous: pricing.paymentIntentId });
    setOrder({ ...order, pricing: r.pricing, holdUntil: r.holdUntil, promo: promoCode, usePoints });
    return r.pricing;
  };

  const applyPromo = async (code: string) => {
    try {
      const p = await reprice({ promo: code });
      return p.promoApplied ? null : 'That code doesn’t cover the tickets in your order.';
    } catch (e) {
      return errorMessage(e);
    }
  };
  const run = (fn: () => Promise<unknown>) => {
    setBusy(true);
    fn()
      .catch((e) => toast(errorMessage(e), 'alert'))
      .finally(() => setBusy(false));
  };

  const payNow = () =>
    run(async () => {
      if (paidSecret.current !== pricing.clientSecret) {
        const paid = await presentPayment({ clientSecret: pricing.clientSecret });
        if (!paid) return;
        paidSecret.current = pricing.clientSecret;
      }
      const g = order.guest;
      const guestInfo = !signedIn && g ? { name: `${g.first} ${g.last}`.trim(), email: g.email.trim(), phone: g.phone.trim() } : undefined;
      const res = await eventsApi.purchase(eventId, pricing.paymentIntentId, guestInfo);
      if (signedIn && order.follow && info.organiser.id) followApi.follow(info.organiser.id).catch(() => undefined);
      void qc.invalidateQueries({ queryKey: ['me'] });

      const email = signedIn ? user.email : (g?.email ?? '');
      const toAccount = signedIn || res.signedIn;
      complete(
        {
          heading: 'You’re going!',
          message: `We’ve sent your tickets and receipt to ${email}. Order #${res.invoiceNumber}`,
          day: String(ev.start.getDate()),
          mon: monUpper(ev.start),
          title: ev.title,
          meta: `${WEEKDAYS[ev.start.getDay()].slice(0, 3)} ${fmtTime(ev.start)} · ${info.venue}`,
          line: pricing.items.map((l) => `${l.quantity} × ${l.name}`).join(', '),
          amount: `${total} paid`,
          ctaLabel: toAccount ? 'View my tickets' : order.saveDetails ? 'Create your free account' : 'Back to explore',
          ctaHref: toAccount ? `/ticket/${res.purchaseId}` : order.saveDetails ? { pathname: '/auth', params: { mode: 'signup' } } : '/explore',
          earn,
          used,
          ptsNote: 'Available after the event',
        },
        {
          entry: {
            id: `t-${res.purchaseId}`,
            up: true,
            grp: 'Just booked',
            type: 'Tickets',
            kind: 'Event ticket',
            status: ticketsLabel(n),
            title: ev.title,
            meta: `${fmtDay(ev.start)} · ${fmtTime(ev.start)} · ${info.venue}`,
            img: ev.img,
            focusY: ev.focusY,
            icon: ev.icon,
            href: `/ticket/${res.purchaseId}`,
            when: fmtDay(ev.start),
            cta: 'View tickets',
          },
        },
      );
      setOrder({ eventId: ev.key, qty: {} });
      router.replace('/confirmed');
    });

  return (
    <Screen background={colors.surfaceSoft}>
      <FlowHeader title="Payment" timer={hold.over ? undefined : hold.label} onClose={() => setLeave(true)} step={{ n: 3, of: 3, label: 'Payment' }} />
      <ScrollBody padBottom={spacing.x6} gap={spacing.x3}>
        {hold.over ? <HoldExpired onRetry={() => router.dismissTo(`/tickets/${ev.key}`)} /> : null}

        <View style={styles.summary} accessibilityLabel="Order summary">
          <View style={styles.top}>
            <Artwork img={ev.img} focusY={ev.focusY} icon={ev.icon} iconSize={size.iconXl} radius={radius.x2} width={THUMB} height={THUMB} />
            <View style={styles.flex}>
              <AppText variant="eyebrow" color="link">
                {ev.type}
              </AppText>
              <AppText variant="subTitle" lineHeight={21}>
                {ev.title}
              </AppText>
              <View style={styles.metaRow}>
                <Icon name="calendar" size={size.iconSm + 2} color="inkMuted" />
                <AppText variant="bodySm" color="inkMuted" numberOfLines={1}>
                  {info.longDate}
                </AppText>
              </View>
              <View style={styles.metaRow}>
                <Icon name="pin" size={size.iconSm + 2} color="inkMuted" />
                <AppText variant="bodySm" color="inkMuted" numberOfLines={1} style={styles.flex}>
                  {[info.venue.replace(/^The /, ''), city].filter(Boolean).join(', ')}
                </AppText>
              </View>
            </View>
          </View>
          <View style={styles.perf}>
            <View style={[styles.notch, styles.notchL]} />
            <View style={[styles.notch, styles.notchR]} />
          </View>
          <View style={styles.lines}>
            {pricing.items.map((l) => (
              <View key={l.optionId} style={styles.line}>
                <View style={styles.qty}>
                  <AppText variant="bodySm" weight="bold" color="link">{`${l.quantity}×`}</AppText>
                </View>
                <View style={styles.flex}>
                  <AppText variant="body" weight="semibold">
                    {l.name}
                  </AppText>
                  <AppText variant="caption" color="inkMuted">{`${fmtMoney(l.originalPrice)} each`}</AppText>
                </View>
                <AppText variant="body" weight="semibold">
                  {fmtMoney(l.originalPrice * l.quantity)}
                </AppText>
              </View>
            ))}
            <FeeRow label={`Service fee · ${fmtMoney(n ? pricing.serviceFee / n : 0)} per ticket`} amount={pricing.serviceFee} />
            {pricing.surcharge > 0 ? <FeeRow label="Card surcharge · 2.5%" amount={pricing.surcharge} /> : null}
            <PayTotals promo={promo} used={used} total={total} earn={earn} />
          </View>
        </View>

        <PromoPoints
          promo={promo}
          onApply={applyPromo}
          onRemove={() => run(() => reprice({ promo: undefined }))}
          usePts={!!order.usePoints}
          onUsePts={(v) => run(() => reprice({ usePoints: v }))}
          balance={balance}
          ptsUsable={order.usePoints ? used : usable}
          ptsDisabled={!signedIn}
          ptsNote="Log in to use points"
        />
        <PayMethods value={method} onChange={setMethod} onAddCard={signedIn ? () => router.push('/payment-methods') : undefined} />
        <SecureNote policy={info.refunds} />
      </ScrollBody>

      <StickyFooter>
        <Button label={method === 0 ? `Pay with ${PAY_METHODS[0].name} · ${total}` : `Pay ${total}`} size="md" block flex disabled={hold.over} loading={busy} elevated={method !== 0} onPress={payNow} />
      </StickyFooter>

      <ConfirmSheet
        visible={leave}
        onClose={() => setLeave(false)}
        title="Leave checkout?"
        message="Your details won’t be saved and your held tickets will be released."
        cancelLabel="Keep booking"
        confirmLabel="Leave"
        onConfirm={() => {
          setLeave(false);
          release();
          router.dismissTo(`/event/${ev.key}`);
        }}
      />
    </Screen>
  );
}

/** Opened without a held order (e.g. after the app restarted). */
function HoldGone({ onRetry }: { onRetry: () => void }) {
  return (
    <Screen background={colors.surfaceSoft}>
      <FlowHeader title="Payment" onClose={onRetry} step={{ n: 3, of: 3, label: 'Payment' }} />
      <ScrollBody>
        <HoldExpired onRetry={onRetry} />
      </ScrollBody>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, minWidth: 0, gap: 5 },
  summary: { backgroundColor: colors.surface, borderWidth: size.hairline, borderColor: colors.hairline, borderRadius: radius.x5, overflow: 'hidden', ...shadows.soft },
  top: { flexDirection: 'row', gap: spacing.xl, padding: spacing.xl },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  perf: { height: 0, marginHorizontal: spacing.xl, borderTopWidth: 2, borderTopColor: colors.border, borderStyle: 'dashed' },
  notch: { position: 'absolute', top: -NOTCH / 2 - 1, width: NOTCH, height: NOTCH, borderRadius: NOTCH / 2, backgroundColor: colors.surfaceSoft, borderWidth: size.hairline, borderColor: colors.hairline },
  notchL: { left: -NOTCH - spacing.sm },
  notchR: { right: -NOTCH - spacing.sm },
  lines: { paddingTop: spacing.xl, paddingHorizontal: spacing.x2, paddingBottom: spacing.x2, gap: spacing.ml },
  line: { flexDirection: 'row', alignItems: 'center', gap: spacing.ml },
  qty: { minWidth: 30, height: 26, borderRadius: radius.ml, backgroundColor: colors.surfaceSelected, alignItems: 'center', justifyContent: 'center' },
});
