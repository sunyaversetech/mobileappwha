import { useState } from 'react';
import { Share, StyleSheet, View } from 'react-native';
import { Redirect, router, useLocalSearchParams } from 'expo-router';
import * as Clipboard from 'expo-clipboard';
import { useQueryClient } from '@tanstack/react-query';
import { useApiMutation } from '@/api/hooks/useApiMutation';
import { bookingKeys, useBookingPass } from '@/api/hooks/useBookings';
import { useBusiness } from '@/api/hooks/useBusiness';
import { myBookingsApi, type BookingPassApi } from '@/api/services/bookings';
import { Artwork } from '@/components/common/Artwork';
import { LoadScreen } from '@/components/common/LoadState';
import { CALENDAR_ACCOUNTS, CalendarSheet, ContactSheet, DirectionsSheet, InvoiceSheet, OptionSheet } from '@/components/common/DetailSheets';
import { DoneCircle, PassCard, PassDetails, PassFields, PassLayout, PassLink } from '@/components/common/PassLayout';
import { TileRow } from '@/components/common/TileRow';
import { FeeRow } from '@/components/common/PaySection';
import { AppText, Button, ConfirmSheet, Screen, afterSheetsClose, useToast } from '@/components/ui';
import { dayOffset } from '@/data/catalog';
import { fmtMoney } from '@/data/events';
import { aud } from '@/lib/booking';
import { fromYmd } from '@/lib/zone';
import { useApp } from '@/store/AppStore';
import { colors, radius, size, spacing } from '@/theme';

type Tab = 'Booking' | 'Details' | 'Payment' | 'Help';
type SheetKey = 'contact' | 'loc' | 'cal' | 'calRemove' | 'share' | 'inv' | 'resched' | 'cancel';

const HEAD_H = 96;
const THUMB = 44;
const STAMP_TOP = 70;

const ENDED: BookingPassApi['status'][] = ['cancelled', 'refunded', 'no_show'];
const shortDate = (iso: string) => new Date(iso).toLocaleDateString('en-AU', { day: 'numeric', month: 'short', year: 'numeric' });

/** What cancelling now costs, from the booking's terms. */
function cancelTerms(policy: BookingPassApi['policy']) {
  if (policy.free_until && new Date(policy.free_until).getTime() > Date.now()) {
    const until = new Date(policy.free_until).toLocaleString('en-AU', { weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });
    return `It’s free to cancel until ${until}.`;
  }
  return policy.cancel_fee_percent ? `It’s past the free window, so ${policy.cancel_fee_percent}% of the booking is kept.` : 'Cancelling is free.';
}

/** A service booking: pass, details, payment and help, with cancel, move and suggested times. */
export default function BookingView() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { signedIn } = useApp();
  const q = useBookingPass(id);
  if (!signedIn) return <Redirect href="/auth" />;
  if (!q.data) return <LoadScreen query={q} title="Booking" />;
  return <BookingBody d={q.data} />;
}

function BookingBody({ d }: { d: BookingPassApi }) {
  const { calendars, setCalendar, startBooking, user } = useApp();
  const toast = useToast();
  const qc = useQueryClient();
  const biz = useBusiness(d.business?.id);
  const name = d.business?.name ?? 'the business';
  const img = d.business?.image ?? null;
  const home = d.where.label === 'At your place';
  const where = { label: d.where.label ?? name, sub: d.where.sub ?? '' };
  const [timeStart, end] = d.time_text.split(/\s*–\s*/);
  const days = dayOffset(fromYmd(d.date));
  const when = days <= 0 ? 'Today' : days === 1 ? 'Tomorrow' : `In ${days} days`;
  const cancelled = ENDED.includes(d.status);
  const pro = d.team_member?.name ?? 'Any professional';
  const service = biz.data?.services.find((s) => s.name === d.service_name);
  const calKey = `booking-${d.id}`;
  const calName = calendars[calKey];
  const pay = d.payment;
  const paid = pay?.amount_paid ?? 0;
  // A booking request paid by card: the amount is held, and charged when the business accepts.
  const held = d.payment_status === 'authorized';

  const [tab, setTab] = useState<Tab>('Booking');
  const [sheet, setSheet] = useState<SheetKey | null>(null);
  const [dlC, setDlC] = useState(false);
  const [dlI, setDlI] = useState(false);
  const close = () => setSheet(null);
  const share = `${d.service_name} with ${name} · ${d.date_text} · ${d.time_text} · ${where.sub}`;
  const toBusiness = () => d.business && router.push({ pathname: '/provider/[id]', params: { id: d.business.id } });
  const refresh = (b: BookingPassApi) => {
    qc.setQueryData(bookingKeys.one(d.id), b);
    void qc.invalidateQueries({ queryKey: bookingKeys.all });
  };
  const cancel = useApiMutation(() => myBookingsApi.cancel(d.id), {
    success: (r) => (r.fee.charged ? `Booking cancelled · ${fmtMoney(r.fee.amount)} late fee kept` : 'Booking cancelled'),
    onSuccess: (r) => refresh(r.booking),
  });
  const answer = useApiMutation((accept: boolean) => myBookingsApi.answerProposal(d.id, accept), {
    success: (_, accept) => (accept ? 'Booking moved to the new time' : 'Kept your original time'),
    onSuccess: refresh,
  });
  const cancelNote = cancelTerms(d.policy);

  return (
    <Screen background={colors.surfaceSoft}>
      <PassLayout
        refLabel={`Booking ref #${d.ref}`}
        status={cancelled || d.status === 'completed' ? d.status_label : `${d.status_label} · ${when}`}
        statusOk={!cancelled}
        title={d.service_name}
        sub={`${d.date_text} · ${d.time_text}`}
        actions={[
          { label: 'Contact', icon: 'phone', onPress: () => setSheet('contact') },
          { label: home ? 'Address' : 'Directions', icon: home ? 'home' : 'directions', onPress: () => setSheet('loc') },
          { label: calName ? 'Added' : 'Calendar', icon: 'calendar', on: !!calName, onPress: () => setSheet(calName ? 'calRemove' : 'cal') },
          { label: 'Share', icon: 'share', onPress: () => setSheet('share') },
        ]}
        tabs={(['Booking', 'Details', 'Payment', 'Help'] as Tab[]).map((t) => ({ key: t, label: t }))}
        tab={tab}
        onTab={setTab}
      >
        {tab === 'Booking' ? (
          <>
            {d.proposal && !cancelled ? (
              <View style={styles.card}>
                <AppText variant="cardTitle">{`${name} suggested a new time`}</AppText>
                <AppText variant="body" color="inkSoft">{`${d.proposal.date_text} · ${d.proposal.time_text}`}</AppText>
                {d.proposal.note ? (
                  <AppText variant="bodySm" color="inkMuted">
                    {d.proposal.note}
                  </AppText>
                ) : null}
                <View style={styles.pair}>
                  <Button label="Keep my time" variant="outline" size="sm" flex disabled={answer.isPending} onPress={() => answer.mutate(false)} />
                  <Button label="Accept" size="sm" flex loading={answer.isPending} onPress={() => answer.mutate(true)} />
                </View>
              </View>
            ) : null}
            <PassCard
              headHeight={HEAD_H}
              stamp={cancelled ? { label: 'CANCELLED', top: STAMP_TOP } : undefined}
              style={cancelled && styles.faded}
              head={
                <View style={styles.head}>
                  <Artwork img={img} icon="building" iconSize={size.icon} radius={radius.xl} width={THUMB} height={THUMB} />
                  <View style={styles.flex}>
                    <View style={styles.between}>
                      <AppText variant="label" weight="bold" tracking="caps" color="link">
                        APPOINTMENT
                      </AppText>
                      <AppText variant="eyebrow" color="inkFaint">{`#${d.ref}`}</AppText>
                    </View>
                    <AppText variant="railTitle" numberOfLines={1}>
                      {name}
                    </AppText>
                    <AppText variant="caption" color="inkMuted" numberOfLines={1}>
                      {d.service_name}
                    </AppText>
                  </View>
                </View>
              }
            >
              <View style={styles.time}>
                <AppText variant="caption" weight="semibold" color="inkMuted">
                  {d.date_text}
                </AppText>
                <AppText variant="hero" size="hero" lineHeight={44} tracking="tighter">
                  {/am|pm/.test(timeStart) ? timeStart : `${timeStart} ${/am|pm/.exec(d.time_text)?.[0] ?? ''}`}
                </AppText>
                <AppText variant="caption" color="inkFaint">{`until ${end ?? ''} · ${d.duration_text}`}</AppText>
              </View>
              <PassFields
                center
                fields={[
                  ['BOOKED BY', `${user.first} ${user.last}`],
                  ['WITH', pro],
                  ['WHERE', home ? 'Your place' : where.label],
                ]}
              />
            </PassCard>
            <View style={styles.pair}>
              <Button label="Reschedule" icon="refresh" variant="secondary" size="md" flex disabled={cancelled || !d.policy.can_move || !service} onPress={() => setSheet('resched')} />
              <Button label="Book again" icon="plus" size="md" flex disabled={!d.business} onPress={toBusiness} />
            </View>
            {d.notes ? (
              <View style={styles.block}>
                <AppText variant="cardTitle">Your notes</AppText>
                <AppText variant="body" color="inkSoft" lineHeight={21}>
                  {d.notes}
                </AppText>
              </View>
            ) : null}
          </>
        ) : null}

        {tab === 'Details' ? (
          <>
            <PassLink img={img} icon="building" title={name} sub={biz.data ? `${biz.data.rating} ★ · View business` : 'View business'} onPress={toBusiness} />
            <PassDetails
              rows={[
                { icon: 'calendar', title: d.date_text, sub: `${d.time_text} · ${d.duration_text}` },
                { icon: 'user', title: pro, sub: d.team_member?.job_title ?? (d.team_member ? 'Your professional' : 'Assigned before the day') },
                { icon: 'pin', title: where.label, sub: where.sub },
              ]}
            />
            <View style={styles.card}>
              <AppText variant="cardTitle">Services</AppText>
              {d.items.map((it) => (
                <View key={it.name}>
                  <AppText variant="rowTitle">{it.name}</AppText>
                  <AppText variant="bodySm" color="inkMuted">
                    {it.sub}
                  </AppText>
                </View>
              ))}
            </View>
          </>
        ) : null}

        {tab === 'Payment' ? (
          <>
            <View style={styles.card}>
              <AppText variant="cardTitle">Payment summary</AppText>
              {d.items.map((it) => (
                <View key={it.name} style={styles.between}>
                  <View style={styles.flex}>
                    <AppText variant="rowTitle">{it.name}</AppText>
                    <AppText variant="bodySm" color="inkMuted">
                      {it.sub}
                    </AppText>
                  </View>
                  <AppText variant="rowTitle">{aud(it.price)}</AppText>
                </View>
              ))}
              <View style={styles.totals}>
                {pay?.promo_discount ? <FeeRow label={`Promo (${pay.promo_code ?? 'code'})`} amount={-pay.promo_discount} /> : null}
                {pay?.points_used ? <FeeRow label={`Points (${pay.points_used.toLocaleString('en-AU')} pts)`} amount={-pay.points_used / 100} /> : null}
                {pay?.due_at_venue ? <FeeRow label="Due at the venue" amount={pay.due_at_venue} /> : null}
                {pay?.refunded_amount ? <FeeRow label="Refunded" amount={-pay.refunded_amount} /> : null}
                <View style={[styles.between, styles.baseline]}>
                  <AppText variant="rowTitle" weight="bold">
                    {held ? 'On hold' : d.paid_in_app ? 'Paid' : 'To pay'}
                  </AppText>
                  <AppText variant="headerTitle">{fmtMoney(held || d.paid_in_app ? paid : d.total)}</AppText>
                </View>
                <AppText variant="bodySm" color="inkMuted">
                  {held ? `Held on your card · charged only if ${name} accepts` : d.paid_in_app ? `Paid in the app · ${d.date_text}` : `Pay ${name} at the venue`}
                </AppText>
              </View>
            </View>
            <View style={styles.list}>
              <TileRow icon="checkSquare" title="Booking confirmation" sub="PDF · date, time, address and services" chevron={false} onPress={() => setDlC(true)} right={<DoneCircle on={dlC} />} />
              <TileRow icon="document" title="Tax invoice" sub="PDF · incl. GST · ABN shown" chevron={false} last onPress={() => setSheet('inv')} right={<DoneCircle on={dlI} />} />
            </View>
          </>
        ) : null}

        {tab === 'Help' ? (
          <>
            <View style={styles.block}>
              <AppText variant="cardTitle">Cancellation policy</AppText>
              <AppText variant="body" color="inkMuted" lineHeight={21}>
                {d.policy.text}
              </AppText>
            </View>
            <View style={styles.list}>
              <TileRow icon="phone" title={`Contact ${name}`} sub="Call or email about this booking" onPress={() => setSheet('contact')} />
              <TileRow icon="help" title="WHA support" sub="Payments, refunds or a problem" last onPress={() => router.push('/help')} />
            </View>
            {cancelled || !d.policy.can_cancel ? null : <Button label="Cancel booking" variant="secondary" size="ml" block loading={cancel.isPending} onPress={() => setSheet('cancel')} />}
          </>
        ) : null}
      </PassLayout>

      <ContactSheet visible={sheet === 'contact'} onClose={close} name={name} phone={d.business_phone ?? biz.data?.phone ?? ''} email={biz.data?.email ?? ''} subject={`Booking #${d.ref}`} />
      {home ? (
        <OptionSheet
          visible={sheet === 'loc'}
          onClose={close}
          title="Service address"
          intro={`${where.label} · ${where.sub}`}
          options={[
            {
              label: 'Copy address',
              sub: where.sub,
              icon: 'copy',
              onPress: async () => {
                close();
                await Clipboard.setStringAsync(where.sub);
                toast('Address copied', 'copy');
              },
            },
          ]}
        />
      ) : (
        <DirectionsSheet visible={sheet === 'loc'} onClose={close} place={where.label} address={where.sub} />
      )}
      <CalendarSheet
        visible={sheet === 'cal'}
        onClose={close}
        when={`${d.date_text} · ${d.time_text}`}
        options={CALENDAR_ACCOUNTS}
        onPick={(name) => {
          setCalendar(calKey, name);
          close();
        }}
      />
      <ConfirmSheet
        visible={sheet === 'calRemove'}
        onClose={close}
        title="Remove from your calendar?"
        message={`We’ll remove this booking from ${calName ?? 'your calendar'}.`}
        cancelLabel="Keep it"
        confirmLabel="Remove"
        onConfirm={() => {
          setCalendar(calKey, null);
          close();
        }}
      />
      <OptionSheet
        visible={sheet === 'share'}
        onClose={close}
        title="Share booking"
        intro="Send the booking details to someone, like a family member who’ll be home."
        options={[
          { label: 'Messages', sub: 'Send date, time and address', icon: 'mail', onPress: () => (close(), afterSheetsClose(() => void Share.share({ message: share }))) },
          { label: 'WhatsApp', sub: 'Send date, time and address', icon: 'chat', onPress: () => (close(), afterSheetsClose(() => void Share.share({ message: share }))) },
          {
            label: 'Copy details',
            sub: 'Paste anywhere',
            icon: 'copy',
            onPress: async () => {
              close();
              await Clipboard.setStringAsync(share);
              toast('Booking details copied', 'copy');
            },
          },
        ]}
      />
      <InvoiceSheet visible={sheet === 'inv'} onClose={close} refNo={d.ref} total={aud(d.total)} issued={shortDate(d.start_time)} billedTo={`${user.first} ${user.last}`} email={user.email} onDone={() => setDlI(true)} />
      <ConfirmSheet
        visible={sheet === 'resched'}
        onClose={close}
        title="Reschedule this booking?"
        message={`Pick a new time with ${name}. Your payment moves to the new time, no extra charge.`}
        cancelLabel="Keep current time"
        confirmLabel="Choose a new time"
        onConfirm={() => {
          close();
          if (!d.business || !service) return;
          startBooking(d.business.id, service._id, d.id);
          router.push('/book/time');
        }}
      />
      <ConfirmSheet
        visible={sheet === 'cancel'}
        onClose={close}
        title="Cancel this booking?"
        message={`${cancelNote} ${d.paid_in_app ? 'Refunds go back to your card in 3–5 business days.' : ''}`.trim()}
        cancelLabel="Keep booking"
        confirmLabel="Yes, cancel booking"
        onConfirm={() => {
          close();
          cancel.mutate();
        }}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, minWidth: 0, gap: spacing.xs },
  head: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.lg },
  between: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.md },
  baseline: { alignItems: 'baseline' },
  faded: { opacity: 0.6 },
  void: { opacity: 0.15 },
  checkIn: { marginTop: -spacing.sm },
  time: { alignItems: 'center', gap: spacing.xxs, paddingTop: spacing.sm, paddingBottom: spacing.xxs },
  pair: { flexDirection: 'row', gap: spacing.ml },
  block: { gap: spacing.sm, paddingHorizontal: spacing.xs },
  card: { backgroundColor: colors.surface, borderWidth: size.hairline, borderColor: colors.hairline, borderRadius: radius.x4, padding: spacing.x2, gap: spacing.lg },
  totals: { gap: spacing.sm, paddingTop: spacing.lg, borderTopWidth: size.hairline, borderTopColor: colors.hairline },
  list: { backgroundColor: colors.surface, borderWidth: size.hairline, borderColor: colors.hairline, borderRadius: radius.x4, paddingVertical: spacing.xs, paddingHorizontal: spacing.x2 },
});
