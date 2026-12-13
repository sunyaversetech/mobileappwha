import { useState } from 'react';
import { Linking, ScrollView, StyleSheet, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { ChipGroup } from '@/components/common/ChipGroup';
import { DateBadge } from '@/components/common/DateBadge';
import { InfoTable } from '@/components/common/InfoTable';
import { NAV_CLEARANCE } from '@/components/navigation/FloatingNav';
import { AppText, Avatar, Button, Card, ConfirmSheet, Icon, ProgressBar, Screen, Sheet, TabHeader, Tap, TextField, UnderlineTabs } from '@/components/ui';
import {
  ADD_CLIENTS,
  ADD_SERVICES,
  ADD_TIMES,
  BIZ_BOOKINGS,
  BIZ_CANCEL_REASONS,
  BIZ_EVENT,
  BIZ_PROS,
  BLOCK_OPTIONS,
  BOOK_DOW,
  BOOK_FIRST_DATE,
  BOOK_MONTH,
  BOOKING_DONE_NOTE,
  BOOKING_REQUEST,
  BOOKING_TAG,
  EVENT_MESSAGES,
  EVENT_NEW_DATES,
  GUESTS,
  MOVE_SLOTS,
  QUICK_MESSAGES,
  WALK_IN_TIME,
  type BizBooking,
  type BizBookingStatus,
} from '@/data/biz';
import { BUSINESS_CONTACT } from '@/data/providers';
import { initials } from '@/lib/text';
import { colors, gutter, radius, size, spacing } from '@/theme';

type Tab = 'appts' | 'events';
type SheetKey = 'det' | 'guests' | 'block' | 'add' | 'msg' | 'cancel' | 'ev' | 'move';
type EvStep = 'post' | 'cancel' | 'msg' | null;

const DAY_W = 64;
const DAY_H = 76;
const TIME_COL = 56;
const ACTIVE: BizBookingStatus[] = ['next', 'ok'];
const GONE: BizBookingStatus[] = ['cancel', 'noshow', 'bcancel'];

/** Appointments by day with check-in, no-show, move, message and cancel; plus event ticket sales (BizBookings). */
export default function BizBookings() {
  const params = useLocalSearchParams<{ open?: string; block?: string; add?: string }>();
  const [tab, setTab] = useState<Tab>('appts');
  const [day, setDay] = useState(0);
  const [pro, setPro] = useState<(typeof BIZ_PROS)[number]>('All');
  const [sheet, setSheet] = useState<SheetKey | null>(null);
  const [curId, setCurId] = useState('b2');
  const [st, setSt] = useState<Record<string, BizBookingStatus>>({});
  const [added, setAdded] = useState<BizBooking[]>([]);
  const [sent, setSent] = useState<Record<string, string>>({});
  const [paid, setPaid] = useState<Record<string, boolean>>({});
  const [req, setReq] = useState<'acc' | 'dec' | null>(null);
  const [pick, setPick] = useState<string | null>(null);
  const [a, setA] = useState<{ c?: string; s?: string; p?: string; t?: string }>({});
  const [msg, setMsg] = useState('');
  const [ev, setEv] = useState<EvStep>(null);
  const [evSt, setEvSt] = useState<string | null>(null);
  const [refunded, setRefunded] = useState<Record<string, boolean>>({});

  // Open a booking, the block-time or the add sheet when Home or Clients links here.
  const [seen, setSeen] = useState({ open: params.open, block: params.block, add: params.add });
  if (params.open !== seen.open || params.block !== seen.block || params.add !== seen.add) {
    setSeen({ open: params.open, block: params.block, add: params.add });
    if (params.open && params.open !== seen.open) {
      setTab('appts');
      setCurId(params.open);
      setSheet('det');
    } else if (params.block && params.block !== seen.block) {
      setPick(null);
      setSheet('block');
    } else if (params.add && params.add !== seen.add) {
      setTab('appts');
      setA({ c: (ADD_CLIENTS as readonly string[]).includes(params.add) ? params.add : undefined });
      setSheet('add');
    }
  }

  const all = [...BIZ_BOOKINGS, ...added, ...(req === 'acc' ? [BOOKING_REQUEST.accepted] : [])];
  const stOf = (b: BizBooking) => st[b.id] ?? b.st;
  const list = all.filter((b) => b.d === day && (pro === 'All' || b.pro === pro));
  const cur = all.find((b) => b.id === curId) ?? all[1];
  const curSt = stOf(cur);
  const dayLabel = (d: number) => `${BOOK_DOW[d]} ${BOOK_FIRST_DATE + d} ${BOOK_MONTH}`;
  const close = () => {
    setSheet(null);
    if (params.open || params.block || params.add) router.setParams({ open: '', block: '', add: '' });
  };
  const setStatus = (v: BizBookingStatus) => {
    setSt({ ...st, [cur.id]: v });
    setSheet(null);
  };
  const open = (k: SheetKey) => {
    setPick(null);
    setSheet(k);
  };
  const addOk = !!(a.c && a.s && a.p && a.t);
  const doneNote =
    curSt === 'in'
      ? cur.venue
        ? paid[cur.id]
          ? 'Checked in and paid.'
          : 'Checked in. Take payment when you’re done.'
        : 'Checked in. Payment is released to you after the appointment.'
      : (BOOKING_DONE_NOTE[curSt] ?? '');

  return (
    <Screen background={colors.surfaceSoft}>
      <TabHeader
        title="Bookings"
        right={
          <>
            <Button
              label="+ Add"
              size="xs"
              onPress={() => {
                setA({});
                setSheet('add');
              }}
            />
            <Button label="Block time" icon="clock" variant="outline" size="xs" onPress={() => open('block')} />
          </>
        }
      >
        <UnderlineTabs
          items={[
            { key: 'appts', label: 'Appointments' },
            { key: 'events', label: 'Event tickets' },
          ]}
          value={tab}
          onChange={setTab}
        />
      </TabHeader>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.body}>
        {tab === 'appts' ? (
          <>
            {req ? (
              <View accessibilityRole="alert" style={styles.reqDone}>
                <AppText variant="body">{req === 'acc' ? BOOKING_REQUEST.acceptedText : BOOKING_REQUEST.declinedText}</AppText>
              </View>
            ) : (
              <View style={styles.request}>
                <AppText variant="eyebrow" color="link">
                  Booking request · reply within 24 hrs
                </AppText>
                <View style={styles.gap2}>
                  <AppText variant="rowTitleLg" weight="bold">
                    {BOOKING_REQUEST.who}
                  </AppText>
                  <AppText variant="bodySm" color="inkMuted">
                    {BOOKING_REQUEST.line}
                  </AppText>
                  <AppText variant="bodySm" color="inkSoft">
                    {BOOKING_REQUEST.note}
                  </AppText>
                </View>
                <View style={styles.pair}>
                  <Button label="Decline" variant="outline" size="sm" flex onPress={() => setReq('dec')} />
                  <Button label="Accept" size="sm" flex onPress={() => setReq('acc')} />
                </View>
              </View>
            )}

            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.bleed} contentContainerStyle={styles.days}>
              {BOOK_DOW.map((dow, i) => {
                const n = all.filter((b) => b.d === i && stOf(b) !== 'cancel' && stOf(b) !== 'bcancel').length;
                const on = day === i;
                return (
                  <Tap key={dow} onPress={() => setDay(i)} accessibilityState={{ selected: on }} accessibilityLabel={`${dayLabel(i)}, ${n ? `${n} booked` : 'free'}`} style={[styles.day, on && styles.dayOn]}>
                    <AppText variant="caption" weight="semibold" color={on ? 'inkOnDarkMuted' : 'inkSoft'}>
                      {i === 0 ? 'Today' : dow}
                    </AppText>
                    <AppText variant="cardTitle" color={on ? 'inkOnDark' : 'ink'}>
                      {String(BOOK_FIRST_DATE + i)}
                    </AppText>
                    <AppText variant="caption" size="eyebrow" weight="semibold" color={on ? 'inkOnDark' : 'ink'}>
                      {n ? `${n} booked` : 'Free'}
                    </AppText>
                  </Tap>
                );
              })}
            </ScrollView>

            <ChipGroup options={BIZ_PROS} value={pro} onChange={setPro} />
            <AppText variant="bodySm" color="inkMuted">{`${list.length} ${list.length === 1 ? 'booking' : 'bookings'} · ${dayLabel(day)}`}</AppText>

            {list.map((b) => {
              const s = stOf(b);
              const tag = BOOKING_TAG[s];
              return (
                <Tap
                  key={b.id}
                  onPress={() => {
                    setCurId(b.id);
                    setSheet('det');
                  }}
                  accessibilityLabel={`${b.time}, ${b.who}, ${b.what}, ${tag.label}`}
                  style={[styles.row, GONE.includes(s) && styles.faded]}
                >
                  <View style={styles.timeCol}>
                    <AppText variant="rowTitle" weight="bold">
                      {b.time}
                    </AppText>
                    <AppText variant="caption" color="inkMuted">
                      {b.len}
                    </AppText>
                  </View>
                  <View style={styles.flex}>
                    <AppText variant="rowTitle">{b.who}</AppText>
                    <AppText variant="bodySm" color="inkMuted" numberOfLines={1}>
                      {b.what}
                    </AppText>
                    <AppText variant="caption" color="inkMuted">{`with ${b.pro} · ${b.price}`}</AppText>
                  </View>
                  <View style={[styles.tag, { backgroundColor: tag.bg }]}>
                    <AppText variant="caption" weight="semibold" color={tag.fg}>
                      {tag.label}
                    </AppText>
                  </View>
                </Tap>
              );
            })}
            {list.length === 0 ? (
              <AppText variant="body" color="inkMuted" align="center" style={styles.empty}>
                No bookings for this day yet.
              </AppText>
            ) : null}
          </>
        ) : (
          <Card gap={spacing.lg}>
            <View style={styles.evHead}>
              <DateBadge day={BIZ_EVENT.day} mon={BIZ_EVENT.mon} />
              <View style={styles.flex}>
                <AppText variant="rowTitleLg" weight="bold">
                  {BIZ_EVENT.title}
                </AppText>
                {evSt ? (
                  <AppText variant="caption" weight="bold" color="warningStrong">
                    {evSt}
                  </AppText>
                ) : null}
                <AppText variant="bodySm" color="inkMuted">
                  {BIZ_EVENT.when}
                </AppText>
              </View>
            </View>
            <View style={styles.evStats}>
              {[
                ['Sold', `${BIZ_EVENT.sold} / ${BIZ_EVENT.cap}`],
                ['Checked in', String(BIZ_EVENT.checkedIn)],
                ['Revenue', BIZ_EVENT.revenue],
              ].map(([k, v]) => (
                <View key={k} style={styles.evStat}>
                  <AppText variant="caption" color="inkMuted">
                    {k}
                  </AppText>
                  <AppText variant="rowTitleLg" weight="bold">
                    {v}
                  </AppText>
                </View>
              ))}
            </View>
            <ProgressBar value={BIZ_EVENT.sold / BIZ_EVENT.cap} track={colors.surfaceSelected} />
            <View style={styles.pair}>
              <Button
                label="Manage"
                variant="outline"
                size="sm"
                onPress={() => {
                  setEv(null);
                  open('ev');
                }}
              />
              <Button label="Guest list" variant="outline" size="sm" flex onPress={() => setSheet('guests')} />
              <Button label="Check in" icon="qr" size="sm" flex onPress={() => router.navigate('/scan')} />
            </View>
          </Card>
        )}
      </ScrollView>

      {/* Booking details */}
      <Sheet visible={sheet === 'det'} onClose={close} title={cur.who}>
        <InfoTable
          plain
          rows={[
            { label: 'Service', value: cur.what },
            { label: 'When', value: `${dayLabel(cur.d)} · ${cur.time} · ${cur.len}` },
            { label: 'Professional', value: cur.pro },
            { label: 'Payment', value: `${cur.price} · ${paid[cur.id] ? 'Paid at the venue' : (cur.note ?? 'Paid in app')}` },
            { label: 'Status', value: BOOKING_TAG[curSt].label },
          ]}
        />
        <View style={styles.trio}>
          <Button label="Call" icon="phone" variant="outline" size="sm" flex onPress={() => Linking.openURL(`tel:${BUSINESS_CONTACT.phone.replace(/\s/g, '')}`)} />
          <Button
            label="Message"
            icon="chat"
            variant="outline"
            size="sm"
            flex
            onPress={() => {
              setMsg('');
              open('msg');
            }}
          />
          <Button label="Move" icon="calendar" variant="outline" size="sm" flex onPress={() => open('move')} />
        </View>
        {ACTIVE.includes(curSt) ? (
          <>
            <View style={styles.pair}>
              <Button label="No-show" variant="outline" size="md" flex onPress={() => setStatus('noshow')} />
              <Button label="Check in" size="md" flex onPress={() => setStatus('in')} />
            </View>
            <Button label="Cancel booking" variant="link" size="xs" onPress={() => open('cancel')} style={styles.center} />
          </>
        ) : null}
        {curSt === 'in' && cur.venue && !paid[cur.id] ? <Button label={`Mark ${cur.price} as paid`} size="md" block onPress={() => setPaid({ ...paid, [cur.id]: true })} /> : null}
        {sent[cur.id] ? (
          <View accessibilityRole="alert" style={styles.sent}>
            <Icon name="check" size={size.iconSm} color="successStrong" strokeWidth={2.6} />
            <AppText variant="bodySm" weight="semibold" color="successStrong" style={styles.flex}>
              {sent[cur.id]}
            </AppText>
          </View>
        ) : null}
        {!ACTIVE.includes(curSt) && doneNote ? (
          <AppText variant="bodySm" color="inkMuted">
            {doneNote}
          </AppText>
        ) : null}
      </Sheet>

      {/* Guest list */}
      <Sheet visible={sheet === 'guests'} onClose={close} title="Guest list" subtitle={`${BIZ_EVENT.title} · ${BIZ_EVENT.sold} tickets sold`} gap={spacing.none}>
        {GUESTS.map((g) => {
          const status = refunded[g.name] ? 'Refunded' : g.in ? 'Checked in' : 'Not yet';
          return (
            <View key={g.name} style={styles.guest}>
              <Avatar initials={initials(g.name)} size={size.avatarSm} />
              <View style={styles.flex}>
                <AppText variant="body" weight="semibold">
                  {g.name}
                </AppText>
                <AppText variant="caption" color="inkMuted">
                  {g.type}
                </AppText>
              </View>
              <AppText variant="caption" weight="semibold" color={g.in ? 'success' : 'inkFaint'}>
                {status}
              </AppText>
              {!g.in && !refunded[g.name] ? <Button label="Refund" variant="outline" size="xs" accessibilityLabel={`Refund ${g.name}`} onPress={() => setRefunded({ ...refunded, [g.name]: true })} /> : null}
            </View>
          );
        })}
      </Sheet>

      {/* Block time */}
      <ConfirmSheet visible={sheet === 'block'} onClose={close} title="Block time" message="Customers won’t be able to book these times." confirmLabel="Block time" confirmDisabled={!pick} onConfirm={close}>
        <ChipGroup options={BLOCK_OPTIONS} value={pick} onChange={setPick} />
      </ConfirmSheet>

      {/* New booking */}
      <ConfirmSheet
        visible={sheet === 'add'}
        onClose={close}
        title="New booking"
        message="For walk-ins and phone bookings."
        confirmLabel="Add booking"
        confirmDisabled={!addOk}
        onConfirm={() => {
          if (!a.c || !a.s || !a.p || !a.t) return;
          const svc = ADD_SERVICES[a.s];
          const now = a.t === 'Now';
          setAdded([...added, { id: `n${added.length}`, d: day, time: now ? WALK_IN_TIME : a.t, len: svc.len, who: a.c, what: a.s, pro: a.p, price: svc.price, st: now ? 'in' : 'ok', note: 'Pays at the venue', venue: true }]);
          setSheet(null);
        }}
      >
        <ChipGroup label="Client" options={ADD_CLIENTS} value={a.c} onChange={(c) => setA({ ...a, c })} />
        <ChipGroup label="Service" options={Object.keys(ADD_SERVICES)} value={a.s} onChange={(s) => setA({ ...a, s })} />
        <ChipGroup label="With" options={BIZ_PROS.slice(1)} value={a.p} onChange={(p) => setA({ ...a, p })} />
        <ChipGroup label="Time" options={ADD_TIMES} value={a.t} onChange={(t) => setA({ ...a, t })} />
      </ConfirmSheet>

      {/* Message */}
      <ConfirmSheet
        visible={sheet === 'msg'}
        onClose={close}
        title={`Message ${cur.who}`}
        confirmLabel="Send"
        confirmDisabled={!pick && !msg.trim()}
        onConfirm={() => {
          setSent({ ...sent, [cur.id]: `Message sent: “${msg.trim() || pick}”` });
          setSheet('det');
        }}
      >
        <ChipGroup label="Quick message" options={QUICK_MESSAGES} value={pick} onChange={setPick} />
        <TextField multiline value={msg} onChangeText={setMsg} placeholder="Or write your own" accessibilityLabel="Message" />
        <AppText variant="bodySm" color="inkMuted">
          Sent in the WHA app and by SMS. Replies show in Notifications.
        </AppText>
      </ConfirmSheet>

      {/* Cancel booking */}
      <ConfirmSheet
        visible={sheet === 'cancel'}
        onClose={close}
        title="Cancel this booking?"
        cancelLabel="Keep booking"
        confirmLabel="Cancel booking"
        confirmDisabled={!pick}
        onConfirm={() => {
          setSt({ ...st, [cur.id]: 'bcancel' });
          setSheet('det');
        }}
      >
        <ChipGroup label="Reason" options={BIZ_CANCEL_REASONS} value={pick} onChange={setPick} />
        <View style={styles.note}>
          <AppText variant="body" lineHeight={21}>{`${cur.who} gets a full refund of ${cur.price} automatically and a message with your reason. Cancelling often can lower where you show in Explore.`}</AppText>
        </View>
      </ConfirmSheet>

      {/* Move booking */}
      <ConfirmSheet
        visible={sheet === 'move'}
        onClose={close}
        title="Move booking"
        message={`We’ll ask ${cur.who} to confirm the new time. Their booking stays as is until they accept.`}
        confirmLabel="Send request"
        confirmDisabled={!pick}
        onConfirm={() => setStatus('moved')}
      >
        <ChipGroup options={MOVE_SLOTS} value={pick} onChange={setPick} />
      </ConfirmSheet>

      {/* Manage event */}
      <ConfirmSheet
        visible={sheet === 'ev' && !!ev}
        onClose={close}
        title="Manage event"
        subtitle={`${BIZ_EVENT.title} · ${BIZ_EVENT.sold} tickets sold`}
        cancelLabel="Back"
        onCancel={() => setEv(null)}
        confirmLabel={ev === 'cancel' ? 'Cancel & refund' : ev === 'post' ? 'Move event' : `Send to ${BIZ_EVENT.sold} guests`}
        confirmDisabled={ev !== 'cancel' && !pick}
        onConfirm={() => {
          setEvSt(ev === 'cancel' ? `Cancelled · ${BIZ_EVENT.sold} refunds sent` : ev === 'post' ? `Moved to ${pick} · guests told` : `Message sent to ${BIZ_EVENT.sold} guests`);
          setEv(null);
          setSheet(null);
        }}
      >
        {ev === 'post' ? (
          <>
            <ChipGroup label="New date" options={EVENT_NEW_DATES} value={pick} onChange={setPick} />
            <AppText variant="bodySm" color="inkMuted" lineHeight={19}>
              Guests keep their tickets for the new date. Anyone who can’t make it can ask for a full refund until 48 hours before.
            </AppText>
          </>
        ) : null}
        {ev === 'cancel' ? (
          <View style={styles.note}>
            <AppText variant="body" lineHeight={21}>{`All ${BIZ_EVENT.sold} ticket holders get a full refund (${BIZ_EVENT.revenue}) and a message. The event is removed from Explore. This can’t be undone.`}</AppText>
          </View>
        ) : null}
        {ev === 'msg' ? (
          <>
            <ChipGroup label="Message" options={EVENT_MESSAGES} value={pick} onChange={setPick} />
            <AppText variant="bodySm" color="inkMuted">{`Goes to all ${BIZ_EVENT.sold} ticket holders by push and email.`}</AppText>
          </>
        ) : null}
      </ConfirmSheet>
      <Sheet visible={sheet === 'ev' && !ev} onClose={close} title="Manage event" subtitle={`${BIZ_EVENT.title} · ${BIZ_EVENT.sold} tickets sold`} gap={spacing.md}>
        {(
          [
            ['msg', 'Message all guests', 'Updates, parking, what to bring'],
            ['pause', evSt === 'Sales paused' ? 'Resume ticket sales' : 'Pause ticket sales', 'Stop new sales. Existing tickets stay valid'],
            ['post', 'Change the date', 'Postpone and keep everyone’s tickets'],
            ['cancel', 'Cancel event', 'Refund everyone automatically'],
          ] as const
        ).map(([k, label, sub]) => (
          <Tap
            key={k}
            onPress={() => {
              if (k === 'pause') {
                setEvSt(evSt === 'Sales paused' ? null : 'Sales paused');
                setSheet(null);
                return;
              }
              setPick(null);
              setEv(k);
            }}
            style={styles.evAct}
          >
            <AppText variant="rowTitle">{label}</AppText>
            <AppText variant="bodySm" color="inkMuted">
              {sub}
            </AppText>
          </Tap>
        ))}
      </Sheet>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, minWidth: 0, gap: spacing.xxs },
  gap2: { gap: spacing.xxs },
  body: { paddingTop: spacing.xl, paddingHorizontal: gutter, paddingBottom: NAV_CLEARANCE, gap: spacing.xl },
  request: { marginTop: spacing.lg, borderRadius: radius.x4, borderWidth: size.border, borderColor: colors.primary, backgroundColor: colors.surface, padding: spacing.xl, gap: spacing.ml },
  reqDone: { marginTop: spacing.lg, paddingVertical: spacing.lg, paddingHorizontal: spacing.xl, borderRadius: radius.x2, backgroundColor: colors.surfaceTint },
  pair: { flexDirection: 'row', gap: spacing.ml },
  trio: { flexDirection: 'row', gap: spacing.md, marginTop: spacing.xs },
  bleed: { marginHorizontal: -gutter, flexGrow: 0 },
  days: { paddingHorizontal: gutter, gap: spacing.md },
  day: { width: DAY_W, height: DAY_H, borderRadius: radius.x4, borderWidth: size.hairline, borderColor: colors.border, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center', gap: spacing.hair },
  dayOn: { backgroundColor: colors.primary, borderColor: colors.primary },
  row: { backgroundColor: colors.surface, borderWidth: size.hairline, borderColor: colors.hairline, borderRadius: radius.x4, padding: spacing.xl, flexDirection: 'row', alignItems: 'center', gap: spacing.lg },
  faded: { opacity: 0.6 },
  timeCol: { width: TIME_COL },
  tag: { height: size.tag, paddingHorizontal: spacing.ml, borderRadius: size.tag / 2, justifyContent: 'center' },
  empty: { paddingVertical: spacing.x14 },
  evHead: { flexDirection: 'row', alignItems: 'center', gap: spacing.lg },
  evStats: { flexDirection: 'row', gap: spacing.md },
  evStat: { flex: 1, minWidth: 0, backgroundColor: colors.surfaceSoft, borderRadius: radius.xl, padding: spacing.ml, gap: spacing.xxs },
  center: { alignSelf: 'center' },
  sent: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  guest: { flexDirection: 'row', alignItems: 'center', gap: spacing.lg, paddingVertical: spacing.ml, borderBottomWidth: size.hairline, borderBottomColor: colors.hairline },
  note: { paddingVertical: spacing.lg, paddingHorizontal: spacing.xl, borderRadius: radius.x2, backgroundColor: colors.surfaceTint },
  evAct: { padding: spacing.xl, borderRadius: radius.x2, borderWidth: size.hairline, borderColor: colors.border, backgroundColor: colors.surface, gap: spacing.xxs },
});
