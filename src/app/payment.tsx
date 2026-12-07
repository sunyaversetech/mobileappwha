import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { Artwork } from '@/components/common/Artwork';
import { FlowHeader, HoldExpired } from '@/components/common/FlowHeader';
import { PayMethods, PromoPoints, SecureNote, type AppliedPromo } from '@/components/common/PaySection';
import { AppText, Button, ConfirmSheet, Icon, Screen, ScrollBody, StickyFooter } from '@/components/ui';
import { eventById, events, fmtDay, fmtTime, groupIcon, monUpper, WEEKDAYS } from '@/data/catalog';
import { BOOKING_FEE, cartLines, eventInfo, fmtMoney, ticketCount, ticketsLabel } from '@/data/events';
import { useCountdown } from '@/lib/useCountdown';
import { useApp } from '@/store/AppStore';
import { colors, radius, shadows, size, spacing } from '@/theme';

const THUMB = 84;
const NOTCH = 20;

/** Step 3 of 3: order summary, promo code, points and payment method (Payment). */
export default function Payment() {
  const { order, setOrder, points, user, complete } = useApp();
  const ev = eventById(order.eventId) ?? events[0];
  const info = eventInfo(ev);
  const lines = cartLines(info, order.qty);
  const hold = useCountdown(order.holdUntil);
  const [promo, setPromo] = useState<AppliedPromo | null>(null);
  const [usePts, setUsePts] = useState(false);
  const [method, setMethod] = useState(0);
  const [leave, setLeave] = useState(false);

  const n = ticketCount(order.qty);
  const fee = Math.round(n * BOOKING_FEE * 100) / 100;
  const items = lines.reduce((a, l) => a + l.amt, 0);
  const off = promo?.off ?? 0;
  const sub = items - off + fee;
  const canUse = Math.min(points, Math.floor(sub * 100));
  const used = usePts ? canUse : 0;
  const pay = sub - used / 100;
  const earn = Math.floor(pay);
  const total = fmtMoney(pay);
  const city = info.placeLine.split(' · ')[0].replace(/ [A-Z]{2,3}$/, '');

  const payNow = () => {
    const meta = `${WEEKDAYS[ev.start.getDay()].slice(0, 3)} ${fmtTime(ev.start)} · ${info.venue}`;
    complete(
      {
        heading: 'You’re going!',
        message: `We’ve sent your tickets and receipt to ${user.email}. Order #WHA-30915`,
        day: String(ev.start.getDate()),
        mon: monUpper(ev.start),
        title: ev.title,
        meta,
        line: lines.map((l) => `${l.n} × ${l.name}`).join(', '),
        amount: `${total} paid`,
        ctaLabel: 'View my tickets',
        ctaHref: `/ticket/${ev.id}`,
        earn,
        used,
        ptsNote: 'Available after the event',
      },
      {
        code: promo?.code,
        entry: {
          id: `t-${ev.id}-new`,
          up: true,
          grp: 'Just booked',
          type: 'Tickets',
          kind: 'Event ticket',
          status: ticketsLabel(n),
          title: ev.title,
          meta: `${fmtDay(ev.start)} · ${fmtTime(ev.start)} · ${info.venue}`,
          img: ev.img,
          focusY: ev.focusY,
          icon: groupIcon[ev.group],
          href: `/ticket/${ev.id}`,
          when: fmtDay(ev.start),
          cta: 'View tickets',
        },
      },
    );
    router.replace('/confirmed');
  };

  return (
    <Screen background={colors.surfaceSoft}>
      <FlowHeader title="Payment" timer={hold.over ? undefined : hold.label} onClose={() => setLeave(true)} step={{ n: 3, of: 3, label: 'Payment' }} />
      <ScrollBody padBottom={spacing.x6} gap={spacing.x3}>
        {hold.over ? <HoldExpired onRetry={() => router.dismissTo(`/tickets/${ev.id}`)} /> : null}

        <View style={styles.summary} accessibilityLabel="Order summary">
          <View style={styles.top}>
            <Artwork img={ev.img} focusY={ev.focusY} icon={groupIcon[ev.group] ?? 'ticket'} iconSize={size.iconXl} radius={radius.x2} width={THUMB} height={THUMB} />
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
                  {`${info.venue.replace(/^The /, '')}, ${city}`}
                </AppText>
              </View>
            </View>
          </View>
          <View style={styles.perf}>
            <View style={[styles.notch, styles.notchL]} />
            <View style={[styles.notch, styles.notchR]} />
          </View>
          <View style={styles.lines}>
            {lines.map((l) => (
              <View key={l.id} style={styles.line}>
                <View style={styles.qty}>
                  <AppText variant="bodySm" weight="bold" color="link">{`${l.n}×`}</AppText>
                </View>
                <View style={styles.flex}>
                  <AppText variant="body" weight="semibold">
                    {l.name}
                  </AppText>
                  <AppText variant="caption" color="inkMuted">{`${fmtMoney(l.each)} each`}</AppText>
                </View>
                <AppText variant="body" weight="semibold">
                  {fmtMoney(l.amt)}
                </AppText>
              </View>
            ))}
            <View style={styles.kv}>
              <AppText variant="body" color="inkSoft">{`Booking fee · ${fmtMoney(BOOKING_FEE)} per ticket`}</AppText>
              <AppText variant="body" color="inkSoft">
                {fmtMoney(fee)}
              </AppText>
            </View>
            {promo ? (
              <View style={styles.kv}>
                <AppText variant="body" color="success">{`Promo (${promo.code})`}</AppText>
                <AppText variant="body" weight="semibold" color="success">{`−${fmtMoney(off)}`}</AppText>
              </View>
            ) : null}
            {used > 0 ? (
              <View style={styles.kv}>
                <AppText variant="body" color="success">{`Points (${used.toLocaleString('en-AU')} pts)`}</AppText>
                <AppText variant="body" weight="semibold" color="success">{`−${fmtMoney(used / 100)}`}</AppText>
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
          </View>
        </View>

        <PromoPoints ctx={{ biz: `ev-${ev.id}`, items, ga: order.qty.ga ?? 0 }} promo={promo} onPromo={setPromo} usePts={usePts} onUsePts={setUsePts} ptsUsable={canUse} />
        <PayMethods value={method} onChange={setMethod} onAddCard={() => router.push('/payment-methods')} />
        <SecureNote policy={info.refunds} />
      </ScrollBody>

      <StickyFooter>
        <Button label={method === 0 ? `Pay with Apple Pay · ${total}` : `Pay ${total}`} size="md" block flex disabled={hold.over} elevated={method !== 0} onPress={payNow} />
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
          setOrder({ ...order, holdUntil: undefined });
          router.dismissTo(`/event/${ev.id}`);
        }}
      />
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
  kv: { flexDirection: 'row', justifyContent: 'space-between', gap: spacing.lg },
  totalRow: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', paddingTop: spacing.lg, borderTopWidth: size.hairline, borderTopColor: colors.hairline },
  earn: { marginTop: -spacing.xs },
});
