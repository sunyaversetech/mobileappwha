import { useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useMyDeals, usePointsBalance } from '@/api/hooks/useAccount';
import { bookingFailure, bookingKeys } from '@/api/hooks/useBookings';
import { errorMessage } from '@/api/errors';
import { bookingApi, type BookingCheckout } from '@/api/services/businesses';
import { Artwork } from '@/components/common/Artwork';
import { BookingHeader, SlotExpired } from '@/components/common/BookingFlow';
import { ErrorNote, LoadScreen } from '@/components/common/LoadState';
import { Skeleton } from '@/components/common/Skeleton';
import { FeeRow, PAY_AT_VENUE, PAY_METHODS, PayMethods, PayTotals, pointsEarned, PromoPoints, SecureNote } from '@/components/common/PaySection';
import { AppText, Button, Screen, ScrollBody, StickyFooter, useToast } from '@/components/ui';
import { MONTHS } from '@/data/catalog';
import { fmtMoney } from '@/data/events';
import { aud, useBookingInfo, type BookingInfo } from '@/lib/booking';
import { presentPayment } from '@/lib/payments';
import { useCountdown } from '@/lib/useCountdown';
import { useApp } from '@/store/AppStore';
import { colors, radius, shadows, size, spacing } from '@/theme';

const THUMB = 56;
/** Stripe's smallest charge: points leave at least this on the card. */
const MIN_CHARGE = 0.5;

/** Step 5 of 5: summary, promo code, points and how to pay; sends a request for businesses that approve bookings (BookPay). */
export default function BookPay() {
  const { query, b } = useBookingInfo();
  if (!b) return <LoadScreen skeleton="form" query={query} title="Payment" />;
  return <PayBody b={b} />;
}

function PayBody({ b }: { b: BookingInfo }) {
  const { booking, setBooking, user, signedIn, complete } = useApp();
  const qc = useQueryClient();
  const toast = useToast();
  const balance = usePointsBalance();
  const deals = useMyDeals('active');
  const hold = useCountdown(booking.holdUntil);
  // One key per visit, so a retried Pay never books twice.
  const [key] = useState(() => `bk-${Date.now()}-${Math.random().toString(36).slice(2)}`);

  // Card options when the service is paid in the app, plus "Pay at the venue" when allowed.
  const methods = b.payInApp ? PAY_METHODS : [];
  const extra = b.payAtVenue ? [PAY_AT_VENUE] : [];
  const [method, setMethod] = useState(0);
  const atVenue = method >= methods.length;
  const [promo, setPromo] = useState<string | undefined>();
  const [usePts, setUsePts] = useState(false);
  const [busy, setBusy] = useState(false);
  // A payment that went through stays paid: if the next step fails, Pay again skips the card sheet.
  const paidSecret = useRef<string | null>(null);

  const draft = { lockId: booking.lockId ?? '', serviceId: booking.serviceId, start: booking.slot ?? '', employeeId: booking.heldPro, method: atVenue ? ('venue' as const) : ('card' as const) };
  const points = usePts && !atVenue;
  const ckKey = (p?: string) => ['checkout', draft.lockId, draft.method, p ?? '', points] as const;
  // Starting checkout again for the same hold replaces the last one on the server.
  const checkout = useQuery({
    queryKey: ckKey(promo),
    queryFn: async () => {
      const r = await bookingApi.checkout({ ...draft, promo, usePoints: points });
      if (r.checkout) setBooking({ holdUntil: new Date(r.checkout.expires_at).getTime() });
      return r;
    },
    enabled: !!draft.lockId && !!draft.start,
    staleTime: Infinity,
    gcTime: 0,
    retry: false,
  });
  const ck = checkout.data;
  const amounts = ck?.amounts;

  const applyPromo = async (code: string) => {
    try {
      const r = await bookingApi.checkout({ ...draft, promo: code, usePoints: points });
      qc.setQueryData<BookingCheckout>(ckKey(code), r);
      setPromo(code);
      return null;
    } catch (e) {
      return errorMessage(e);
    }
  };

  const due = amounts?.amount_due ?? b.total;
  const total = fmtMoney(due);
  const atDoor = fmtMoney(amounts?.due_at_venue ?? b.total);
  const paidNow = !atVenue && amounts ? amounts.amount_due : 0;
  const earn = signedIn && !atVenue ? pointsEarned(paidNow) : 0;
  const request = !!ck?.request;
  const codes = (deals.data?.items ?? []).filter((d) => d.business?.id === b.p.id).flatMap((d) => (d.code ? [d.code] : []));
  const date = b.date;

  const payNow = async () => {
    if (!ck) return;
    setBusy(true);
    try {
      if (ck.payment && paidSecret.current !== ck.payment.client_secret) {
        const paid = await presentPayment({ clientSecret: ck.payment.client_secret, customerId: ck.payment.customer_id, ephemeralKey: ck.payment.ephemeral_key });
        if (!paid) return;
        paidSecret.current = ck.payment.client_secret;
      }
      const made = await bookingApi.book({ lockId: draft.lockId, serviceId: draft.serviceId, start: draft.start, checkoutId: ck.checkout?.id, key });
      void qc.invalidateQueries({ queryKey: bookingKeys.all });
      void qc.invalidateQueries({ queryKey: ['me', 'points'] });
      const asked = made.is_request;
      complete(
        {
          heading: asked ? 'Request sent!' : 'Booking confirmed!',
          message: asked
            ? `${b.p.name} will confirm your booking.${paidNow ? ' Your card is only charged if they accept.' : ''}`
            : atVenue
              ? `Your time is saved. Pay ${b.p.name} on the day.`
              : `We’ve sent the details to ${user.email}.`,
          day: String(date.getDate()).padStart(2, '0'),
          mon: MONTHS[date.getMonth()].toUpperCase(),
          title: b.item?.name ?? '',
          meta: [`${b.shortDate.split(' ')[0]} ${b.start}`, b.proName, b.where.label].filter(Boolean).join(' · '),
          line: b.svcLabel,
          amount: asked && paidNow ? `${total} on hold` : atVenue ? `${atDoor} to pay at the venue` : `${total} paid`,
          ctaLabel: 'View booking',
          ctaHref: `/booking/${made._id}`,
          earn,
          used: atVenue ? 0 : (amounts?.points_used ?? 0),
          ptsNote: 'Available after your booking is completed',
        },
        {
          entry: {
            id: `b-${made._id}`,
            up: true,
            grp: 'Just booked',
            type: 'Bookings',
            kind: 'Booking',
            status: asked ? 'Waiting for approval' : atVenue ? 'Pay at the venue' : 'Confirmed',
            title: b.item?.name ?? '',
            meta: `${b.shortDate} · ${b.start} · ${b.p.name}`,
            img: b.p.img,
            focusY: b.p.focusY,
            href: `/booking/${made._id}`,
            when: b.shortDate,
            cta: 'View booking',
          },
        },
      );
      setBooking({ lockId: undefined, slot: undefined, holdUntil: undefined });
      router.replace('/confirmed');
    } catch (e) {
      toast(bookingFailure(errorMessage(e)), 'alert');
    } finally {
      setBusy(false);
    }
  };

  const label = request
    ? `Send booking request · ${total}`
    : atVenue
      ? `Confirm · pay ${atDoor} at the venue`
      : ck?.method === 'free'
        ? 'Confirm booking'
        : method === 0
          ? `Pay with ${PAY_METHODS[0].name} · ${total}`
          : `Pay ${total}`;

  return (
    <Screen background={colors.surfaceSoft}>
      <BookingHeader title="Payment" step={5} hold />
      <ScrollBody padTop={spacing.x2} padBottom={spacing.x6} gap={spacing.x3}>
        <SlotExpired />

        <View style={styles.summary} accessibilityLabel="Booking summary">
          <View style={styles.top}>
            <Artwork img={b.p.img} focusY={b.p.focusY} icon="building" iconSize={size.iconLg} radius={radius.xl} width={THUMB} height={THUMB} />
            <View style={styles.flex}>
              <AppText variant="rowTitle" weight="bold">
                {b.p.name}
              </AppText>
              <AppText variant="bodySm" color="inkMuted">
                {b.when}
              </AppText>
              <AppText variant="bodySm" color="inkMuted">
                {[b.range, b.proName].filter(Boolean).join(' · ')}
              </AppText>
            </View>
          </View>
          <View style={styles.lines}>
            {b.lines.map((l) => (
              <View key={l.id} style={styles.kv}>
                <AppText variant="body" color="inkSoft" style={styles.flex}>
                  {l.name}
                </AppText>
                <AppText variant="body">{aud(amounts?.total ?? l.price)}</AppText>
              </View>
            ))}
            {checkout.isPending ? <Skeleton kind="list" count={2} /> : null}
            {checkout.isError ? <ErrorNote error={checkout.error} onRetry={() => checkout.refetch()} /> : null}
            {amounts && !atVenue && amounts.due_at_venue > 0 ? <FeeRow label={amounts.deposit ? 'Rest due at the venue' : 'Due at the venue'} amount={amounts.due_at_venue} /> : null}
            <PayTotals promo={promo && amounts?.promo_discount ? { code: promo, off: amounts.promo_discount, title: promo } : null} used={atVenue ? 0 : (amounts?.points_used ?? 0)} total={total} earn={earn} />
          </View>
        </View>

        <PromoPoints
          promo={promo ? { code: promo, off: amounts?.promo_discount ?? 0, title: promo } : null}
          onApply={applyPromo}
          onRemove={() => setPromo(undefined)}
          suggestions={codes}
          usePts={points}
          onUsePts={setUsePts}
          balance={balance}
          ptsUsable={points ? (amounts?.points_used ?? 0) : Math.min(balance, Math.max(0, Math.round((due - MIN_CHARGE) * 100)))}
          ptsDisabled={atVenue || !signedIn}
          ptsNote={atVenue ? 'Not when paying at the venue' : 'Log in to use points'}
        />
        <PayMethods value={method} onChange={setMethod} methods={methods} extra={extra} onAddCard={b.payInApp ? () => router.push('/payment-methods') : undefined} />
        {request ? (
          <View accessibilityRole="text" style={styles.approve}>
            <AppText variant="bodySm" color="inkSoft" lineHeight={19}>
              {`${b.p.name} approves each booking. ${paidNow ? 'Your card is held, not charged, until they accept. If they decline you pay nothing.' : 'You’ll hear back once they reply.'}`}
            </AppText>
          </View>
        ) : null}
        <SecureNote policy="provider’s cancellation policy" />
      </ScrollBody>

      <StickyFooter>
        <Button label={label} size="md" block flex disabled={hold.over || !ck} loading={busy} elevated={atVenue || method !== 0} onPress={payNow} />
      </StickyFooter>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, minWidth: 0, gap: 3 },
  summary: { backgroundColor: colors.surface, borderWidth: size.hairline, borderColor: colors.hairline, borderRadius: radius.x5, overflow: 'hidden', ...shadows.soft },
  top: { flexDirection: 'row', alignItems: 'center', gap: spacing.lg, padding: spacing.x2, borderBottomWidth: size.hairline, borderBottomColor: colors.hairline },
  lines: { paddingTop: spacing.xl, paddingHorizontal: spacing.x2, paddingBottom: spacing.x2, gap: spacing.ml },
  kv: { flexDirection: 'row', justifyContent: 'space-between', gap: spacing.lg },
  approve: { backgroundColor: colors.surfaceSelected, borderRadius: radius.x2, paddingVertical: spacing.lg, paddingHorizontal: spacing.xl },
});
