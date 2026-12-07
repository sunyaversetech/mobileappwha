import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { Artwork } from '@/components/common/Artwork';
import { BookingHeader, SlotExpired } from '@/components/common/BookingFlow';
import { PAY_AT_VENUE, PayMethods, payMath, PayTotals, PromoPoints, SecureNote, type AppliedPromo } from '@/components/common/PaySection';
import { AppText, Button, Screen, ScrollBody, StickyFooter } from '@/components/ui';
import { MONTHS } from '@/data/catalog';
import { aud, bookingInfo } from '@/lib/booking';
import { useCountdown } from '@/lib/useCountdown';
import { useApp } from '@/store/AppStore';
import { colors, radius, shadows, size, spacing } from '@/theme';

const THUMB = 56;
const VENUE_METHOD = 3;

/** Step 5 of 5: summary, promo code, points and how to pay; sends a request for businesses that approve bookings (BookPay). */
export default function BookPay() {
  const { booking, points, user, complete } = useApp();
  const b = bookingInfo(booking);
  const hold = useCountdown(booking.holdUntil);
  const [promo, setPromo] = useState<AppliedPromo | null>(null);
  const [usePts, setUsePts] = useState(false);
  const [method, setMethod] = useState(0);

  const atVenue = b.venuePay && method === VENUE_METHOD;
  const sub = b.total - (promo?.off ?? 0);
  const { canUse, used, earn, total } = payMath(sub, points, usePts && !atVenue);
  const start = booking.time ?? '';
  const addons = b.lines.filter((l) => l.addOn).map((l) => l.name);
  const main = b.group ? (b.cls?.name ?? '') : b.lines[0]?.name ?? '';

  const payNow = () => {
    const pro = b.proName === 'Any professional' ? b.p.name : b.proName;
    complete(
      {
        heading: b.approval ? 'Request sent!' : b.group ? 'You’re in the class!' : 'Booking confirmed!',
        message: b.approval
          ? `${b.p.name} usually replies within 24 hours. Your card is only charged if they accept.`
          : atVenue
            ? `Your time is saved. Pay ${b.p.name} on the day by card or cash.`
            : b.group
              ? `Your spot is saved. We’ll remind you the day before. Details sent to ${user.email}.`
              : `We’ve sent the details to ${user.email}. ${b.doneNote}`.trim(),
        day: String(b.date.getDate()).padStart(2, '0'),
        mon: MONTHS[b.date.getMonth()].toUpperCase(),
        title: main,
        meta: [`${b.shortDate.split(' ')[0]} ${start}`, pro, b.group ? '' : b.where.label].filter(Boolean).join(' · '),
        line: b.group ? `${b.playersLabel} · ${b.term ? 'full term' : 'single class'}` : b.svcLabel,
        amount: b.approval ? `${total} on hold` : atVenue ? `${total} to pay at the venue` : `${total} paid`,
        ctaLabel: 'View my bookings',
        ctaHref: '/activity',
        earn: atVenue ? 0 : earn,
        used,
        ptsNote: 'Available after your booking is completed',
      },
      {
        code: promo?.code,
        entry: {
          id: `b-${booking.serviceId}-new`,
          up: true,
          grp: 'Just booked',
          type: b.group ? 'Classes' : 'Bookings',
          kind: b.group ? 'Group class' : 'Booking',
          status: b.approval ? 'Waiting for approval' : atVenue ? 'Pay at the venue' : b.group ? b.playersLabel : 'Confirmed',
          title: main,
          meta: `${b.shortDate} · ${start} · ${b.p.name}`,
          img: b.p.img,
          focusY: b.p.focusY,
          href: '/booking/new',
          when: b.shortDate,
          cta: 'View booking',
        },
      },
    );
    router.replace('/confirmed');
  };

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
                {[b.range, b.group ? b.cls?.name : '', b.proName].filter(Boolean).join(' · ')}
              </AppText>
            </View>
          </View>
          <View style={styles.lines}>
            {b.lines.map((l) => (
              <View key={l.id} style={styles.kv}>
                <AppText variant="body" color="inkSoft" style={styles.flex}>
                  {l.name}
                </AppText>
                <AppText variant="body">{aud(l.price)}</AppText>
              </View>
            ))}
            <PayTotals promo={promo} used={used} total={total} earn={atVenue ? 0 : earn} />
          </View>
        </View>

        <PromoPoints ctx={{ biz: b.kind, items: b.total, addons }} promo={promo} onPromo={setPromo} usePts={usePts && !atVenue} onUsePts={setUsePts} ptsUsable={atVenue ? 0 : canUse} />
        <PayMethods value={method} onChange={setMethod} onAddCard={() => router.push('/payment-methods')} extra={b.venuePay ? [PAY_AT_VENUE] : []} />
        {b.approval ? (
          <View accessibilityRole="text" style={styles.approve}>
            <AppText variant="bodySm" color="inkSoft" lineHeight={19}>
              {`${b.p.name} approves each booking. Your card is held, not charged, until they accept. If they decline you pay nothing.`}
            </AppText>
          </View>
        ) : null}
        <SecureNote policy="provider’s cancellation policy" />
      </ScrollBody>

      <StickyFooter>
        <Button
          label={b.approval ? `Send booking request · ${total}` : atVenue ? `Confirm · pay ${total} at the venue` : method === 0 ? `Pay with Apple Pay · ${total}` : `Pay ${total}`}
          size="md"
          block
          flex
          disabled={hold.over}
          elevated={method !== 0}
          onPress={payNow}
        />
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
