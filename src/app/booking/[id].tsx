import { useState } from 'react';
import { Share, StyleSheet, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import * as Clipboard from 'expo-clipboard';
import { Artwork } from '@/components/common/Artwork';
import { CALENDAR_ACCOUNTS, CalendarSheet, ContactSheet, DirectionsSheet, InvoiceSheet, OptionSheet } from '@/components/common/DetailSheets';
import { DoneCircle, PassCard, PassDetails, PassFields, PassLayout, PassLink } from '@/components/common/PassLayout';
import { QrCode } from '@/components/common/QrCode';
import { TileRow } from '@/components/common/TileRow';
import { AppText, Button, ConfirmSheet, Screen, Sheet, TextField, useToast } from '@/components/ui';
import { BOOKINGS } from '@/data/bookings';
import { BUSINESS_CONTACT, providerFor } from '@/data/providers';
import { aud, bookingInfo, passFromDraft } from '@/lib/booking';
import { useApp } from '@/store/AppStore';
import { colors, radius, size, spacing } from '@/theme';

type Tab = 'Booking' | 'Details' | 'Payment' | 'Help';
type SheetKey = 'contact' | 'loc' | 'notes' | 'cal' | 'calRemove' | 'share' | 'inv' | 'resched' | 'cancel';

const HEAD_H = 96;
const THUMB = 44;
const QR = 180;
const STAMP_TOP = 70;

/** A confirmed service booking or class: pass, details, payment and help (Booking ssa | clean | barber | class). */
export default function BookingView() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { booking, calendars, setCalendar, startBooking, user } = useApp();
  const toast = useToast();
  const d = id === 'new' ? passFromDraft(bookingInfo(booking), booking.note) : (BOOKINGS[id ?? 'ssa'] ?? BOOKINGS.ssa);
  const { p } = providerFor(d.serviceId);
  const home = d.where.label === 'At your home';
  const [start, end] = d.timeRange.split(/\s*–\s*/);
  const ampm = /am|pm/.exec(d.timeRange)?.[0] ?? '';
  const timeStart = /am|pm/.test(start) ? start : `${start} ${ampm}`;
  const calKey = `booking-${id}`;
  const calName = calendars[calKey];

  const [tab, setTab] = useState<Tab>('Booking');
  const [sheet, setSheet] = useState<SheetKey | null>(null);
  const [cancelled, setCancelled] = useState(false);
  const [notes, setNotes] = useState(d.notes);
  const [draft, setDraft] = useState('');
  const [dlC, setDlC] = useState(false);
  const [dlI, setDlI] = useState(false);
  const close = () => setSheet(null);
  const share = `${d.headline} with ${p.name} · ${d.dateLong} · ${d.timeRange} · ${d.where.sub}`;
  const toBusiness = () => router.push({ pathname: '/provider/[id]', params: { id: d.serviceId } });

  return (
    <Screen background={colors.surfaceSoft}>
      <PassLayout
        refLabel={`Booking ref #${d.ref}`}
        status={cancelled ? 'Cancelled' : `Confirmed · ${d.when}`}
        statusOk={!cancelled}
        title={d.headline}
        sub={`${d.dateLong} · ${d.timeRange}`}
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
            <PassCard
              headHeight={HEAD_H}
              stamp={cancelled ? { label: 'CANCELLED', top: STAMP_TOP } : undefined}
              style={cancelled && styles.faded}
              head={
                <View style={styles.head}>
                  <Artwork img={p.img} focusY={p.focusY} icon="building" iconSize={size.icon} radius={radius.xl} width={THUMB} height={THUMB} />
                  <View style={styles.flex}>
                    <View style={styles.between}>
                      <AppText variant="label" weight="bold" tracking="caps" color="link">
                        {d.group ? 'GROUP CLASS' : 'APPOINTMENT'}
                      </AppText>
                      <AppText variant="eyebrow" color="inkFaint">{`#${d.ref}`}</AppText>
                    </View>
                    <AppText variant="railTitle" numberOfLines={1}>
                      {p.name}
                    </AppText>
                    <AppText variant="caption" color="inkMuted" numberOfLines={1}>
                      {d.headline}
                    </AppText>
                  </View>
                </View>
              }
            >
              {d.group ? (
                <>
                  <View style={cancelled && styles.void}>
                    <QrCode value={d.ref} size={QR} />
                  </View>
                  <AppText variant="caption" color="inkFaint" style={styles.checkIn}>
                    {`Show at check-in · ${/\d+ player/.exec(d.items[0]?.sub ?? '')?.[0] ?? '1 player'}`}
                  </AppText>
                </>
              ) : (
                <View style={styles.time}>
                  <AppText variant="caption" weight="semibold" color="inkMuted">
                    {d.dateLong}
                  </AppText>
                  <AppText variant="hero" size="hero" lineHeight={44} tracking="tighter">
                    {timeStart}
                  </AppText>
                  <AppText variant="caption" color="inkFaint">{`until ${end ?? ''} · ${d.duration}`}</AppText>
                </View>
              )}
              <PassFields
                center
                fields={[
                  d.group ? ['WHEN', `${d.dateLong.replace(/^(\w{3})\w*, (\d+) (\w{3})\w*/, '$1 $2 $3')} · ${timeStart}`] : ['BOOKED BY', `${user.first} ${user.last}`],
                  [d.group ? 'COACH' : 'WITH', d.pro],
                  ['WHERE', home ? 'Your home' : d.where.label],
                ]}
              />
            </PassCard>
            <View style={styles.pair}>
              <Button label="Reschedule" icon="refresh" variant="secondary" size="md" flex disabled={cancelled} onPress={() => setSheet('resched')} />
              <Button label="Book again" icon="plus" size="md" flex onPress={toBusiness} />
            </View>
            <View style={styles.block}>
              <AppText variant="cardTitle">Your notes</AppText>
              <AppText variant="body" color="inkSoft" lineHeight={21}>
                {notes}
              </AppText>
            </View>
          </>
        ) : null}

        {tab === 'Details' ? (
          <>
            <PassLink img={p.img} focusY={p.focusY} icon="building" title={p.name} sub={`${p.rating} ★ · View business`} onPress={toBusiness} />
            <PassDetails
              rows={[
                { icon: 'calendar', title: d.dateLong, sub: `${d.timeRange} · ${d.duration}` },
                { icon: 'user', title: d.pro, sub: d.proNote },
                { icon: 'pin', title: d.where.label, sub: d.where.sub },
              ]}
            />
            <View style={styles.card}>
              <AppText variant="cardTitle">{d.itemsTitle}</AppText>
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
                <View style={[styles.between, styles.baseline]}>
                  <AppText variant="rowTitle" weight="bold">
                    Paid
                  </AppText>
                  <AppText variant="headerTitle">{aud(d.total)}</AppText>
                </View>
                <AppText variant="bodySm" color="inkMuted">{`Visa ···· 4242 · ${d.paidOn}`}</AppText>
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
                {d.policy}
              </AppText>
            </View>
            <View style={styles.list}>
              <TileRow icon="phone" title={`Contact ${p.name}`} sub="Call or email about this booking" onPress={() => setSheet('contact')} />
              <TileRow icon="help" title="WHA support" sub="Payments, refunds or a problem" last onPress={() => router.push('/help')} />
            </View>
            {cancelled ? null : <Button label="Cancel booking" variant="secondary" size="ml" block onPress={() => setSheet('cancel')} />}
          </>
        ) : null}
      </PassLayout>

      <ContactSheet visible={sheet === 'contact'} onClose={close} name={p.name} phone={BUSINESS_CONTACT.phone} email={BUSINESS_CONTACT.email} subject={`Booking #${d.ref}`} />
      {home ? (
        <OptionSheet
          visible={sheet === 'loc'}
          onClose={close}
          title="Service address"
          intro={`${d.where.label} · ${d.where.sub}`}
          options={[
            {
              label: 'Copy address',
              sub: d.where.sub,
              icon: 'copy',
              onPress: async () => {
                close();
                await Clipboard.setStringAsync(d.where.sub);
                toast('Address copied', 'copy');
              },
            },
            {
              label: 'Update access notes',
              sub: 'Parking, keys, pets',
              icon: 'document',
              onPress: () => {
                setDraft(notes);
                setSheet('notes');
              },
            },
          ]}
        />
      ) : (
        <DirectionsSheet visible={sheet === 'loc'} onClose={close} place={d.where.label} address={d.where.sub} />
      )}
      <Sheet
        visible={sheet === 'notes'}
        onClose={close}
        title="Access notes"
        footer={
          <Button
            label="Save notes"
            size="md"
            block
            disabled={!draft.trim()}
            onPress={() => {
              setNotes(draft.trim());
              close();
              toast('Notes sent to the business', 'check');
            }}
          />
        }
      >
        <TextField multiline value={draft} onChangeText={setDraft} placeholder="Parking, keys, pets…" accessibilityLabel="Access notes" />
      </Sheet>
      <CalendarSheet
        visible={sheet === 'cal'}
        onClose={close}
        when={`${d.dateLong} · ${d.timeRange}`}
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
          { label: 'Messages', sub: 'Send date, time and address', icon: 'mail', onPress: () => (close(), Share.share({ message: share })) },
          { label: 'WhatsApp', sub: 'Send date, time and address', icon: 'chat', onPress: () => (close(), Share.share({ message: share })) },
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
      <InvoiceSheet visible={sheet === 'inv'} onClose={close} refNo={d.ref} total={aud(d.total)} issued={d.paidOn.replace('paid ', '')} billedTo={`${user.first} ${user.last}`} email={user.email} onDone={() => setDlI(true)} />
      <ConfirmSheet
        visible={sheet === 'resched'}
        onClose={close}
        title="Reschedule this booking?"
        message={`Pick a new time with ${p.name}. Your payment moves to the new booking, no extra charge.`}
        cancelLabel="Keep current time"
        confirmLabel="Choose a new time"
        onConfirm={() => {
          close();
          startBooking(d.serviceId, d.services);
          router.push('/book/time');
        }}
      />
      <ConfirmSheet
        visible={sheet === 'cancel'}
        onClose={close}
        title="Cancel this booking?"
        message={`You paid ${aud(d.total)}. Refund: a full refund, based on ${p.name}’s cancellation policy. Refunds take 3–5 business days.`}
        cancelLabel="Keep booking"
        confirmLabel="Yes, cancel booking"
        onConfirm={() => {
          setCancelled(true);
          close();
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
