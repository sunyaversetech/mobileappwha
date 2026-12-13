import { useState } from 'react';
import { Linking, ScrollView, StyleSheet, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useSlots } from '@/api/hooks/useBookings';
import { useBiz } from '@/api/hooks/useBiz';
import { useAddBizBooking, useBizBlocks, useBizBooking, useBizBookingAction, useBizCalendar, useBizServices, useBizTeamMembers, useBlockTime, useUnblockTime } from '@/api/hooks/useBizBookings';
import type { ApiEmployee } from '@/api/services/businesses';
import type { BizBooking, BizTag, NewBizBooking } from '@/api/services/bizBookings';
import { ChipGroup } from '@/components/common/ChipGroup';
import { DateBadge } from '@/components/common/DateBadge';
import { DateField } from '@/components/common/DateField';
import { InfoTable } from '@/components/common/InfoTable';
import { LoadState, Spinner } from '@/components/common/LoadState';
import { NAV_CLEARANCE } from '@/components/navigation/FloatingNav';
import { AppText, Avatar, Button, Card, ConfirmSheet, Icon, ProgressBar, Screen, Sheet, TabHeader, Tap, TextField, UnderlineTabs } from '@/components/ui';
import {
  ANYONE,
  BIZ_CANCEL_REASONS,
  BIZ_EVENT,
  BOOKING_TAG,
  EVENT_MESSAGES,
  EVENT_NEW_DATES,
  GUESTS,
  NEW_CLIENT,
  NOW_SLOT,
  QUICK_MESSAGES,
  WALK_IN,
  blockLabel,
  blockOn,
  blockOptions,
  blockSpan,
  bookingDoneNote,
  bookingPrice,
  dayParts,
  fmtIso,
  paymentText,
  requestDoneText,
  requestLines,
  type BlockOption,
} from '@/data/biz';
import { initials } from '@/lib/text';
import { usePullRefresh } from '@/lib/usePullRefresh';
import { addDaysYmd, clockIn, DEFAULT_ZONE } from '@/lib/zone';
import { colors, gutter, radius, size, spacing } from '@/theme';

type Tab = 'appts' | 'events';
type SheetKey = 'det' | 'guests' | 'block' | 'unblock' | 'add' | 'msg' | 'cancel' | 'ev' | 'move';
type EvStep = 'post' | 'cancel' | 'msg' | null;
type AddForm = { c?: string; s?: string; p?: string; t?: string; name?: string; phone?: string };

const DAY_W = 64;
const DAY_H = 76;
const TIME_COL = 56;
/** Free times offered when adding or moving a booking. */
const SLOT_CHIPS = 8;
const ACTIVE: BizTag[] = ['next', 'ok'];
const GONE: BizTag[] = ['cancel', 'noshow', 'bcancel'];
const ALL = 'All';

const memberName = (e: ApiEmployee) => e.full_name;
const unique = (xs: string[]) => [...new Set(xs)];

/** Appointments by day with requests, check-in, no-show, move, message, cancel and blocked time; plus event ticket sales (BizBookings). */
export default function BizBookings() {
  const params = useLocalSearchParams<{ open?: string; block?: string; add?: string }>();
  const { role } = useBiz();
  const manage = role === 'owner' || role === 'admin';
  const cal = useBizCalendar();
  const blocksQ = useBizBlocks();
  const services = useBizServices();
  const team = useBizTeamMembers();
  const refresh = usePullRefresh(cal, blocksQ);

  const [tab, setTab] = useState<Tab>('appts');
  const [day, setDay] = useState(0);
  const [pro, setPro] = useState(ALL);
  const [sheet, setSheet] = useState<SheetKey | null>(null);
  const [curId, setCurId] = useState<string | null>(null);
  const [sent, setSent] = useState<Record<string, string>>({});
  const [reqDone, setReqDone] = useState<string | null>(null);
  const [pick, setPick] = useState<string | null>(null);
  const [a, setA] = useState<AddForm>({});
  const [msg, setMsg] = useState('');
  const [range, setRange] = useState<{ from: string; to: string } | null>(null);
  const [blockId, setBlockId] = useState<string | null>(null);
  const [ev, setEv] = useState<EvStep>(null);
  const [evSt, setEvSt] = useState<string | null>(null);
  const [refunded, setRefunded] = useState<Record<string, boolean>>({});

  const tz = cal.data?.timezone ?? DEFAULT_ZONE;
  const days = cal.data?.days ?? [];
  const items = cal.data?.items ?? [];
  const requests = cal.data?.requests ?? [];
  const today = days[0]?.date ?? '';
  const date = days[day]?.date ?? today;
  const members = (team.data ?? []).filter((e) => e.is_active);
  const proId = members.find((m) => memberName(m) === pro)?._id;
  const list = items.filter((b) => b.date === date && (!proId || b.team_member?.id === proId));
  const dayBlocks = (blocksQ.data ?? []).filter((bl) => blockOn(bl, date, tz) && (!proId || bl.team_members.some((m) => m.id === proId)));
  const req = requests[0];

  const one = useBizBooking(curId);
  const cur: BizBooking | undefined = [...items, ...requests].find((b) => b.id === curId) ?? one.data?.booking;
  const history = one.data?.booking.id === curId ? one.data?.client : undefined;
  const dayLabel = (iso: string) => (iso ? fmtIso(iso) : '');

  // The business's recent customers with an account can be booked again by name.
  const recent = unique([...items, ...requests].filter((b) => b.customer.has_account && b.customer.id).map((b) => b.customer.name)).slice(0, 3);
  const customerId = (name: string) => [...items, ...requests].find((b) => b.customer.has_account && b.customer.name === name)?.customer.id ?? null;
  const svcList = (services.data ?? []).filter((s) => s.is_active);
  const svc = svcList.find((s) => s.name === a.s);
  const svcTeam = svc && svc.service_type === 'employee_based' ? (svc.assigned_employees ?? []).map((e) => (typeof e === 'string' ? members.find((m) => m._id === e) : e)).filter((e): e is ApiEmployee => !!e?.is_active) : [];
  const withId = svcTeam.find((m) => memberName(m) === a.p)?._id;
  const addSlots = useSlots({ serviceId: sheet === 'add' ? (svc?._id ?? '') : '', date, timezone: tz, employeeId: withId });
  const addTimes = [...(day === 0 ? [NOW_SLOT] : []), ...(addSlots.data ?? []).slice(0, SLOT_CHIPS).map((iso) => clockIn(iso, tz))];
  const slotIso = (label?: string) => addSlots.data?.find((iso) => clockIn(iso, tz) === label);

  // Moving offers free times on the booking's day, then the next day.
  const moving = sheet === 'move' && cur;
  const moveA = useSlots({ serviceId: moving ? cur.service.id : '', date: cur?.date ?? '', timezone: tz, employeeId: cur?.team_member?.id });
  const nextDay = cur ? addDaysYmd(cur.date, 1) : '';
  const moveB = useSlots({ serviceId: moving ? cur.service.id : '', date: nextDay, timezone: tz, employeeId: cur?.team_member?.id });
  const moveSlots = [
    ...(moveA.data ?? []).filter((iso) => iso !== cur?.start_time).map((iso) => ({ iso, label: clockIn(iso, tz) })),
    ...(moveB.data ?? []).map((iso) => ({ iso, label: `${dayParts(nextDay).dow} ${clockIn(iso, tz)}` })),
  ].slice(0, SLOT_CHIPS);

  const blockOpts = today ? blockOptions(today, tz) : [];
  const span = pick && today ? blockSpan(pick as BlockOption, today, tz, range ?? { from: today, to: today }) : null;

  const close = () => {
    setSheet(null);
    if (params.open || params.block || params.add) router.setParams({ open: '', block: '', add: '' });
  };
  const open = (k: SheetKey) => {
    setPick(null);
    setSheet(k);
  };
  const openAdd = (form: AddForm = {}) => {
    setA(form);
    setTab('appts');
    setSheet('add');
  };

  const act = useBizBookingAction({
    success: (d) => (d.fee && d.fee.amount > 0 ? `No-show fee of ${bookingPrice({ price: d.fee.amount })} (${d.fee.percent}%) recorded.` : null),
  });
  const add = useAddBizBooking({
    success: (d) => `${d.booking.customer.name} booked for ${d.booking.time_text}.`,
    onSuccess: () => setSheet(null),
  });
  const block = useBlockTime({
    success: (d) => (d.bookings_in_block ? `Time blocked. ${d.bookings_in_block} booked ${d.bookings_in_block === 1 ? 'appointment stays' : 'appointments stay'} as is.` : 'Time blocked.'),
    onSuccess: close,
  });
  const unblock = useUnblockTime({ success: 'Block removed.', onSuccess: close });
  const busy = act.isPending || add.isPending || block.isPending || unblock.isPending;

  const answer = (b: BizBooking, accept: boolean) =>
    act.mutate(accept ? { bookingId: b.id, action: 'accept' } : { bookingId: b.id, action: 'decline' }, {
      onSuccess: () => {
        setReqDone(requestDoneText(b, accept));
        if (sheet === 'det') setSheet(null);
      },
    });
  const setStatus = (action: 'check-in' | 'no-show' | 'complete') => cur && act.mutate({ bookingId: cur.id, action }, { onSuccess: () => setSheet(null) });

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
      const known = recent.includes(params.add) || params.add === WALK_IN;
      openAdd(known ? { c: params.add } : { c: NEW_CLIENT, name: params.add });
    }
  }

  const addOk = !!(a.c && a.s && a.t && (a.c !== NEW_CLIENT || a.name?.trim()) && (a.t === NOW_SLOT || slotIso(a.t)));
  const submitAdd = () => {
    if (!svc || !a.c || !a.t) return;
    const now = a.t === NOW_SLOT;
    const cid = a.c !== WALK_IN && a.c !== NEW_CLIENT ? customerId(a.c) : null;
    const client: NewBizBooking['client'] = cid ? { customer_id: cid } : a.c === NEW_CLIENT ? { name: a.name!.trim(), phone: a.phone?.trim() || undefined } : { name: WALK_IN };
    add.mutate({ service_id: svc._id, start_time: now ? 'now' : slotIso(a.t)!, employee_id: withId, client, source: now || a.c === WALK_IN ? 'walk_in' : 'phone' });
  };

  const curTag = cur?.tag;
  const doneNote = cur && curTag && !ACTIVE.includes(curTag) ? bookingDoneNote(cur) : '';

  return (
    <Screen background={colors.surfaceSoft}>
      <TabHeader
        title="Bookings"
        right={
          <>
            <Button label="+ Add" size="xs" onPress={() => openAdd()} />
            {manage ? <Button label="Block time" icon="clock" variant="outline" size="xs" onPress={() => open('block')} /> : null}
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

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.body} refreshControl={tab === 'appts' ? refresh : undefined}>
        {tab === 'appts' ? (
          <LoadState query={cal} style={styles.empty}>
            {reqDone ? (
              <View accessibilityRole="alert" style={styles.reqDone}>
                <AppText variant="body">{reqDone}</AppText>
              </View>
            ) : null}
            {req ? <RequestCard b={req} more={requests.length - 1} manage={manage} busy={busy} onOpen={() => (setCurId(req.id), setSheet('det'))} onAnswer={(ok) => answer(req, ok)} /> : null}

            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.bleed} contentContainerStyle={styles.days}>
              {days.map((d, i) => {
                const on = day === i;
                const p = dayParts(d.date);
                return (
                  <Tap key={d.date} onPress={() => setDay(i)} accessibilityState={{ selected: on }} accessibilityLabel={`${p.label}, ${d.booked ? `${d.booked} booked` : 'free'}`} style={[styles.day, on && styles.dayOn]}>
                    <AppText variant="caption" weight="semibold" color={on ? 'inkOnDarkMuted' : 'inkSoft'}>
                      {i === 0 ? 'Today' : p.dow}
                    </AppText>
                    <AppText variant="cardTitle" color={on ? 'inkOnDark' : 'ink'}>
                      {p.num}
                    </AppText>
                    <AppText variant="caption" size="eyebrow" weight="semibold" color={on ? 'inkOnDark' : 'ink'}>
                      {d.booked ? `${d.booked} booked` : 'Free'}
                    </AppText>
                  </Tap>
                );
              })}
            </ScrollView>

            {members.length > 1 ? <ChipGroup options={[ALL, ...unique(members.map(memberName))]} value={pro} onChange={setPro} /> : null}
            <AppText variant="bodySm" color="inkMuted">{`${list.length} ${list.length === 1 ? 'booking' : 'bookings'} · ${dayLabel(date)}`}</AppText>

            {dayBlocks.map((bl) => (
              <Tap
                key={bl.id}
                disabled={!manage}
                onPress={() => {
                  setBlockId(bl.id);
                  setSheet('unblock');
                }}
                accessibilityLabel={`Blocked, ${blockLabel(bl, date, tz)}${manage ? '. Remove' : ''}`}
                style={[styles.row, styles.faded]}
              >
                <View style={styles.flex}>
                  <AppText variant="rowTitle">{blockLabel(bl, date, tz)}</AppText>
                  <AppText variant="bodySm" color="inkMuted" numberOfLines={1}>
                    {[bl.reason, bl.team_members.map((m) => m.name).join(', ')].filter(Boolean).join(' · ') || 'Whole team'}
                  </AppText>
                </View>
                <View style={[styles.tag, { backgroundColor: colors.surfaceMuted }]}>
                  <AppText variant="caption" weight="semibold" color="inkSoft">
                    Blocked
                  </AppText>
                </View>
              </Tap>
            ))}

            {list.map((b) => {
              const tag = BOOKING_TAG[b.tag];
              return (
                <Tap
                  key={b.id}
                  onPress={() => {
                    setCurId(b.id);
                    setSheet('det');
                  }}
                  accessibilityLabel={`${b.time_text}, ${b.customer.name}, ${b.service.name}, ${tag.label}`}
                  style={[styles.row, GONE.includes(b.tag) && styles.faded]}
                >
                  <View style={styles.timeCol}>
                    <AppText variant="rowTitle" weight="bold">
                      {b.time_text}
                    </AppText>
                    <AppText variant="caption" color="inkMuted">
                      {b.len_text}
                    </AppText>
                  </View>
                  <View style={styles.flex}>
                    <AppText variant="rowTitle">{b.customer.name}</AppText>
                    <AppText variant="bodySm" color="inkMuted" numberOfLines={1}>
                      {b.service.name}
                    </AppText>
                    <AppText variant="caption" color="inkMuted">
                      {[b.team_member ? `with ${b.team_member.name}` : null, bookingPrice(b)].filter(Boolean).join(' · ')}
                    </AppText>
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
          </LoadState>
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
      <Sheet visible={sheet === 'det'} onClose={close} title={cur?.customer.name ?? ''}>
        {cur ? (
          <>
            <InfoTable
              plain
              rows={[
                { label: 'Service', value: cur.service.name },
                { label: 'When', value: `${dayLabel(cur.date)} · ${cur.time_text} · ${cur.len_text}` },
                ...(cur.team_member ? [{ label: 'Professional', value: cur.team_member.name }] : []),
                { label: 'Payment', value: paymentText(cur) },
                ...(cur.note ? [{ label: 'Note', value: cur.note }] : []),
                ...(history && cur.customer.has_account ? [{ label: 'Client', value: `${history.visits} ${history.visits === 1 ? 'visit' : 'visits'}${history.no_shows ? ` · ${history.no_shows} no-show${history.no_shows === 1 ? '' : 's'}` : ''}` }] : []),
                { label: 'Status', value: BOOKING_TAG[cur.tag].label },
              ]}
            />
            <View style={styles.trio}>
              <Button label="Call" icon="phone" variant="outline" size="sm" flex disabled={!cur.customer.phone} onPress={() => cur.customer.phone && Linking.openURL(`tel:${cur.customer.phone.replace(/\s/g, '')}`)} />
              <Button
                label="Message"
                icon="chat"
                variant="outline"
                size="sm"
                flex
                disabled={!cur.customer.has_account}
                onPress={() => {
                  setMsg('');
                  open('msg');
                }}
              />
              <Button label="Move" icon="calendar" variant="outline" size="sm" flex disabled={!manage || !ACTIVE.includes(cur.tag)} onPress={() => open('move')} />
            </View>
            {cur.tag === 'request' && manage ? (
              <View style={styles.pair}>
                <Button label="Decline" variant="outline" size="md" flex disabled={busy} onPress={() => answer(cur, false)} />
                <Button label="Accept" size="md" flex loading={act.isPending} onPress={() => answer(cur, true)} />
              </View>
            ) : null}
            {ACTIVE.includes(cur.tag) ? (
              <>
                <View style={styles.pair}>
                  <Button label="No-show" variant="outline" size="md" flex disabled={busy} onPress={() => setStatus('no-show')} />
                  <Button label="Check in" size="md" flex loading={act.isPending} onPress={() => setStatus('check-in')} />
                </View>
                {manage ? <Button label="Cancel booking" variant="link" size="xs" onPress={() => open('cancel')} style={styles.center} /> : null}
              </>
            ) : null}
            {cur.tag === 'in' ? <Button label="Mark as done" size="md" block loading={act.isPending} onPress={() => setStatus('complete')} /> : null}
            {sent[cur.id] ? (
              <View accessibilityRole="alert" style={styles.sent}>
                <Icon name="check" size={size.iconSm} color="successStrong" strokeWidth={2.6} />
                <AppText variant="bodySm" weight="semibold" color="successStrong" style={styles.flex}>
                  {sent[cur.id]}
                </AppText>
              </View>
            ) : null}
            {doneNote ? (
              <AppText variant="bodySm" color="inkMuted">
                {doneNote}
              </AppText>
            ) : null}
            {!cur.customer.has_account ? (
              <AppText variant="bodySm" color="inkMuted">
                Booked by you without a WHA account, so they can’t get messages in the app.
              </AppText>
            ) : null}
          </>
        ) : (
          <Spinner />
        )}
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
      <ConfirmSheet
        visible={sheet === 'block'}
        onClose={close}
        title="Block time"
        message={`Customers won’t be able to book these times${proId ? ` with ${pro}` : ''}.`}
        confirmLabel="Block time"
        confirmDisabled={!span || busy}
        onConfirm={() => span && block.mutate({ ...span, employee_ids: proId ? [proId] : undefined })}
      >
        <ChipGroup
          options={blockOpts}
          value={pick}
          onChange={(o) => {
            setPick(o);
            if (o === 'Pick dates' && !range) setRange({ from: today, to: today });
          }}
        />
        {pick === 'Pick dates' && range ? (
          <>
            <DateField label="From" value={range.from} onChange={(from) => setRange({ from, to: range.to < from ? from : range.to })} />
            <DateField label="To" value={range.to} min={range.from} onChange={(to) => setRange({ ...range, to })} />
          </>
        ) : null}
      </ConfirmSheet>

      {/* Remove a block */}
      <ConfirmSheet
        visible={sheet === 'unblock'}
        onClose={close}
        title="Remove this block?"
        message="Customers can book these times again."
        cancelLabel="Keep"
        confirmLabel="Remove block"
        confirmDisabled={busy}
        onConfirm={() => blockId && unblock.mutate(blockId)}
      />

      {/* New booking */}
      <ConfirmSheet visible={sheet === 'add'} onClose={close} title="New booking" message="For walk-ins and phone bookings." confirmLabel="Add booking" confirmDisabled={!addOk || busy} onConfirm={submitAdd}>
        <ChipGroup label="Client" options={[WALK_IN, ...recent, NEW_CLIENT]} value={a.c} onChange={(c) => setA({ ...a, c })} />
        {a.c === NEW_CLIENT ? (
          <>
            <TextField value={a.name ?? ''} onChangeText={(name) => setA({ ...a, name })} placeholder="Name" accessibilityLabel="Client’s name" autoCapitalize="words" />
            <TextField value={a.phone ?? ''} onChangeText={(phone) => setA({ ...a, phone })} placeholder="Phone (optional)" accessibilityLabel="Client’s phone" keyboardType="phone-pad" />
          </>
        ) : null}
        <LoadState query={services}>
          <ChipGroup label="Service" options={unique(svcList.map((s) => s.name))} value={a.s} onChange={(s) => setA({ ...a, s, p: undefined, t: undefined })} />
        </LoadState>
        {svcTeam.length ? <ChipGroup label="With" options={[ANYONE, ...unique(svcTeam.map(memberName))]} value={a.p ?? ANYONE} onChange={(p) => setA({ ...a, p, t: undefined })} /> : null}
        {svc ? (
          addSlots.isPending ? (
            <Spinner />
          ) : addTimes.length ? (
            <ChipGroup label="Time" hint={dayLabel(date)} options={addTimes} value={a.t} onChange={(t) => setA({ ...a, t })} />
          ) : (
            <AppText variant="bodySm" color="inkMuted">{`No free times on ${dayLabel(date)}.`}</AppText>
          )
        ) : null}
      </ConfirmSheet>

      {/* Message */}
      <ConfirmSheet
        visible={sheet === 'msg'}
        onClose={close}
        title={`Message ${cur?.customer.name ?? ''}`}
        confirmLabel="Send"
        confirmDisabled={(!pick && !msg.trim()) || busy}
        onConfirm={() => {
          if (!cur) return;
          const text = msg.trim() || pick || '';
          act.mutate(
            { bookingId: cur.id, action: 'message', text },
            {
              onSuccess: () => {
                setSent({ ...sent, [cur.id]: `Message sent: “${text}”` });
                setSheet('det');
              },
            },
          );
        }}
      >
        <ChipGroup label="Quick message" options={QUICK_MESSAGES} value={pick} onChange={setPick} />
        <TextField multiline value={msg} onChangeText={setMsg} placeholder="Or write your own" accessibilityLabel="Message" maxLength={300} />
        <AppText variant="bodySm" color="inkMuted">
          Sent to their WHA inbox and phone. Replies show in Notifications.
        </AppText>
      </ConfirmSheet>

      {/* Cancel booking */}
      <ConfirmSheet
        visible={sheet === 'cancel'}
        onClose={close}
        title="Cancel this booking?"
        cancelLabel="Keep booking"
        confirmLabel="Cancel booking"
        confirmDisabled={!pick || busy}
        onConfirm={() => cur && act.mutate({ bookingId: cur.id, action: 'cancel', reason: pick ?? undefined }, { onSuccess: () => setSheet('det') })}
      >
        <ChipGroup label="Reason" options={BIZ_CANCEL_REASONS} value={pick} onChange={setPick} />
        {cur ? (
          <View style={styles.note}>
            <AppText variant="body" lineHeight={21}>
              {cur.paid_in_app
                ? `${cur.customer.name} gets a full refund of ${bookingPrice(cur)} automatically and a message with your reason. Cancelling often can lower where you show in Explore.`
                : `${cur.customer.name} gets a message with your reason. Cancelling often can lower where you show in Explore.`}
            </AppText>
          </View>
        ) : null}
      </ConfirmSheet>

      {/* Move booking */}
      <ConfirmSheet
        visible={sheet === 'move'}
        onClose={close}
        title="Move booking"
        message={cur?.customer.has_account ? `We’ll ask ${cur.customer.name} to confirm the new time. Their booking stays as is until they accept.` : 'The booking moves straight away.'}
        confirmLabel={cur?.customer.has_account ? 'Send request' : 'Move booking'}
        confirmDisabled={!pick || busy}
        onConfirm={() => {
          const to = moveSlots.find((s) => s.label === pick);
          if (cur && to) act.mutate({ bookingId: cur.id, action: 'move', start_time: to.iso, employee_id: cur.team_member?.id }, { onSuccess: () => setSheet(null) });
        }}
      >
        {moveA.isPending || moveB.isPending ? (
          <Spinner />
        ) : moveSlots.length ? (
          <ChipGroup options={moveSlots.map((s) => s.label)} value={pick} onChange={setPick} />
        ) : (
          <AppText variant="bodySm" color="inkMuted">
            No free times on these days.
          </AppText>
        )}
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

/** The oldest open booking request, answered here or from its details. */
function RequestCard({ b, more, manage, busy, onOpen, onAnswer }: { b: BizBooking; more: number; manage: boolean; busy: boolean; onOpen: () => void; onAnswer: (accept: boolean) => void }) {
  const l = requestLines(b);
  return (
    <View style={styles.request}>
      <Tap onPress={onOpen} accessibilityLabel={`Booking request from ${b.customer.name}. Details`} style={styles.gap2}>
        <AppText variant="eyebrow" color="link">
          {`Booking request${more > 0 ? ` · ${more} more` : ''} · reply within 24 hrs`}
        </AppText>
        <AppText variant="rowTitleLg" weight="bold">
          {l.who}
        </AppText>
        <AppText variant="bodySm" color="inkMuted">
          {l.line}
        </AppText>
        {l.note ? (
          <AppText variant="bodySm" color="inkSoft">
            {l.note}
          </AppText>
        ) : null}
      </Tap>
      {manage ? (
        <View style={styles.pair}>
          <Button label="Decline" variant="outline" size="sm" flex disabled={busy} onPress={() => onAnswer(false)} />
          <Button label="Accept" size="sm" flex disabled={busy} onPress={() => onAnswer(true)} />
        </View>
      ) : null}
    </View>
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
