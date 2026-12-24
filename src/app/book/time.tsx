import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { useQueryClient } from '@tanstack/react-query';
import { useApiMutation } from '@/api/hooks/useApiMutation';
import { bookingKeys, useSlots } from '@/api/hooks/useBookings';
import { bookingApi } from '@/api/services/businesses';
import { myBookingsApi } from '@/api/services/bookings';
import { BookingHeader } from '@/components/common/BookingFlow';
import { ErrorNote, LoadScreen } from '@/components/common/LoadState';
import { Skeleton } from '@/components/common/Skeleton';
import { AppText, Button, Dot, Icon, IconButton, Screen, Sheet, StickyFooter, Tap } from '@/components/ui';
import { dayOffset, MONTHS, MONTHS_LONG, WEEKDAYS } from '@/data/catalog';
import { HOLD_MS, holdDeadline } from '@/data/events';
import { aud, useBookingInfo, type BookingInfo } from '@/lib/booking';
import { clockIn, ymd, ymdIn } from '@/lib/zone';
import { useApp } from '@/store/AppStore';
import { alpha, colors, gutter, radius, size, spacing } from '@/theme';

const STRIP = 7;
const DAY_CIRCLE = size.buttonMd;
const CELL = 46;
const DOW = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

/** Today where the business is, as a local midnight: the slot finder refuses days before its today. */
const todayIn = (tz: string) => {
  const [y, m, d] = ymdIn(new Date(), tz).split('-').map(Number);
  return new Date(y, m - 1, d);
};
const addDays = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);

/** Step 3 of 5: day strip, month calendar and the free start times (TeamTime). */
export default function BookTime() {
  const { query, b } = useBookingInfo();
  if (!b) return <LoadScreen skeleton="blocks" query={query} title="Select time" />;
  return <TimeBody b={b} />;
}

function TimeBody({ b }: { b: BookingInfo }) {
  const { booking, setBooking, signedIn } = useApp();
  const qc = useQueryClient();
  const base = todayIn(b.tz);
  const picked = booking.date ? Math.max(0, dayOffset(b.date, base)) : 0;
  const [start, setStart] = useState(picked);
  const [day, setDay] = useState(0);
  const strip = Array.from({ length: STRIP }, (_, i) => addDays(base, start + i));
  const date = strip[day];
  const [slot, setSlot] = useState<string | undefined>(booking.slot);
  const [cal, setCal] = useState(false);
  const slots = useSlots({ serviceId: booking.serviceId, date: ymd(date), timezone: b.tz, employeeId: booking.pro?.id });
  const times = slots.data ?? [];
  const dateShort = `${WEEKDAYS[date.getDay()].slice(0, 3)} ${date.getDate()} ${MONTHS[date.getMonth()]}`;
  const startLabel = slot ? clockIn(slot, b.tz) : '';

  const pickDay = (i: number) => {
    setDay(i);
    setSlot(undefined);
  };

  // Continue holds the time. Moving a booking hands the hold straight to the reschedule.
  const hold = useApiMutation(
    async (at: string) => {
      const lock = await bookingApi.lock({ serviceId: booking.serviceId, start: at, timezone: b.tz, employeeId: booking.pro?.id });
      const moved = booking.moving ? await myBookingsApi.reschedule(booking.moving, lock.lock_id) : null;
      return { lock, moved };
    },
    {
      onSuccess: ({ lock, moved }, at) => {
        if (moved) {
          void qc.invalidateQueries({ queryKey: bookingKeys.all });
          setBooking({ moving: undefined, slot: undefined, lockId: undefined });
          router.dismissTo({ pathname: '/booking/[id]', params: { id: moved.id } });
          return;
        }
        setBooking({ date: ymd(date), slot: at, lockId: lock.lock_id, heldPro: lock.employee_id, holdUntil: holdDeadline(HOLD_MS) });
        router.push('/book/review');
      },
      onError: () => void slots.refetch(),
    },
  );
  const next = () => {
    if (!slot) return;
    if (!signedIn) return router.push('/auth');
    hold.mutate(slot);
  };

  return (
    <Screen>
      <BookingHeader title={booking.moving ? 'Pick a new time' : 'Select time'} step={3} />
      <View style={styles.top}>
        <View style={styles.topRow}>
          <Tap onPress={() => router.back()} accessibilityLabel={`Professional: ${b.proName}. Change`} style={styles.pill}>
            <View style={styles.proIcon}>
              {b.solo || booking.pro ? (
                <AppText variant="caption" weight="bold">
                  {booking.pro?.init ?? b.team[0]?.init}
                </AppText>
              ) : (
                <Icon name="users" size={size.iconSm + 2} color="accent" />
              )}
            </View>
            <AppText variant="body" size={b.proName.length > 14 ? 'small' : 'body'} weight="semibold" numberOfLines={1} style={styles.shrink}>
              {b.proName}
            </AppText>
            <Icon name="chevronDown" size={size.iconSm} />
          </Tap>
          <Tap onPress={() => setCal(true)} accessibilityLabel={`Open calendar, ${MONTHS[date.getMonth()]} ${date.getFullYear()}`} style={[styles.pill, styles.month]}>
            <Icon name="calendar" size={size.iconSm + 2} />
            <AppText variant="railTitle" size="bodyLg">{`${MONTHS[date.getMonth()]} ${date.getFullYear()}`}</AppText>
            <Icon name="chevronDown" size={size.iconSm} />
          </Tap>
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.bleed} contentContainerStyle={styles.strip}>
          {strip.map((d, i) => {
            const on = day === i;
            return (
              <Tap key={d.toDateString()} accessibilityState={{ selected: on }} accessibilityLabel={`${WEEKDAYS[d.getDay()].slice(0, 3)} ${d.getDate()} ${MONTHS_LONG[d.getMonth()]}`} onPress={() => pickDay(i)} style={styles.day}>
                <View style={[styles.dayCircle, on && styles.dayOn]}>
                  <AppText variant="cardTitle" color={on ? 'onPrimary' : 'ink'}>
                    {String(d.getDate())}
                  </AppText>
                </View>
                <AppText variant="caption" weight="semibold" color="inkMuted">
                  {WEEKDAYS[d.getDay()].slice(0, 3)}
                </AppText>
              </Tap>
            );
          })}
        </ScrollView>
      </View>

      <ScrollView contentContainerStyle={styles.body} showsVerticalScrollIndicator={false}>
        <AppText variant="bodySm" color="inkMuted">
          {b.mins ? `Your booking takes about ${b.len}.` : 'This booking takes the rest of the day.'}
        </AppText>
        {slots.isPending ? <Skeleton kind="blocks" /> : null}
        {slots.isError ? <ErrorNote error={slots.error} onRetry={() => slots.refetch()} style={styles.none} /> : null}
        {times.map((at) => {
          const on = slot === at;
          return (
            <Tap key={at} accessibilityState={{ selected: on }} onPress={() => setSlot(at)} style={[styles.slot, on && styles.slotOn]}>
              <AppText variant="rowTitleLg">{clockIn(at, b.tz)}</AppText>
            </Tap>
          );
        })}
        {slots.isSuccess && !times.length ? (
          <AppText variant="body" color="inkMuted" align="center" style={styles.none}>
            No times left this day. Try another day.
          </AppText>
        ) : null}
      </ScrollView>

      <StickyFooter summary={`${b.item?.from ? 'From ' : ''}${aud(b.total)}`} summarySub={`${b.item?.name ?? b.svcLabel} · ${dateShort}${startLabel ? ` · ${startLabel}` : ''}`} shadow>
        <Button label={booking.moving ? 'Move booking' : 'Continue'} size="md" elevated disabled={!slot} loading={hold.isPending} onPress={next} />
      </StickyFooter>

      <MonthSheet
        visible={cal}
        onClose={() => setCal(false)}
        selected={date}
        today={base}
        onPick={(d) => {
          setStart(dayOffset(d, base));
          pickDay(0);
          setCal(false);
        }}
      />
    </Screen>
  );
}

/** Month grid (Mon-first) for jumping the day strip to another date. */
function MonthSheet({ visible, onClose, selected, today, onPick }: { visible: boolean; onClose: () => void; selected: Date; today: Date; onPick: (d: Date) => void }) {
  const [m, setM] = useState(0);
  const now = today;
  const first = new Date(now.getFullYear(), now.getMonth() + m, 1);
  const days = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
  const lead = (first.getDay() + 6) % 7;
  const cells = [...Array.from({ length: lead }, () => null), ...Array.from({ length: days }, (_, i) => new Date(first.getFullYear(), first.getMonth(), i + 1))];
  while (cells.length < 42) cells.push(null);

  return (
    <Sheet visible={visible} onClose={onClose} hideClose gap={spacing.lg}>
      <View style={styles.calHead}>
        <AppText variant="cardTitle" style={styles.flex}>{`${MONTHS_LONG[first.getMonth()]} ${first.getFullYear()}`}</AppText>
        <IconButton icon="chevronLeft" tone="outline" size={size.chip} iconSize={size.icon} accessibilityLabel="Previous month" onPress={() => m > 0 && setM(m - 1)} style={m > 0 ? undefined : styles.faded} />
        <IconButton icon="chevronRight" tone="outline" size={size.chip} iconSize={size.icon} accessibilityLabel="Next month" onPress={() => setM(m + 1)} />
        <IconButton icon="close" tone="muted" size={size.avatarSm} iconSize={size.iconSm + 2} accessibilityLabel="Close" onPress={onClose} />
      </View>
      <View style={styles.week}>
        {DOW.map((d) => (
          <AppText key={d} variant="caption" weight="semibold" color="inkMuted" align="center" style={styles.cellW}>
            {d}
          </AppText>
        ))}
      </View>
      <View style={styles.cells}>
        {cells.map((d, i) => {
          if (!d) return <View key={`x${i}`} style={styles.cell} />;
          const past = dayOffset(d, today) < 0;
          const on = d.toDateString() === selected.toDateString();
          return (
            <Tap
              key={d.toDateString()}
              disabled={past}
              accessibilityState={{ selected: on, disabled: past }}
              accessibilityLabel={`${WEEKDAYS[d.getDay()].slice(0, 3)} ${d.getDate()} ${MONTHS_LONG[d.getMonth()]}${past ? ', unavailable' : ''}`}
              onPress={() => onPick(d)}
              style={styles.cell}
            >
              <View style={[styles.cellCircle, on && styles.dayOn]}>
                <AppText variant="railTitle" size="bodyLg" color={on ? 'onPrimary' : past ? 'borderStrong' : 'ink'}>
                  {String(d.getDate())}
                </AppText>
                <Dot color={alpha.transparent} size={5} />
              </View>
            </Tap>
          );
        })}
      </View>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, minWidth: 0, gap: spacing.xxs },
  shrink: { flexShrink: 1 },
  top: { paddingTop: spacing.xl, paddingHorizontal: gutter, paddingBottom: spacing.xl, gap: spacing.xl, backgroundColor: colors.surface, borderBottomWidth: size.hairline, borderBottomColor: colors.border },
  topRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.md },
  pill: { height: size.chip, paddingLeft: spacing.sm, paddingRight: spacing.ml, borderRadius: size.chip / 2, borderWidth: size.hairline, borderColor: colors.border, flexDirection: 'row', alignItems: 'center', gap: spacing.sm, minWidth: 0, flexShrink: 1 },
  month: { paddingLeft: spacing.lg, flexShrink: 0 },
  proIcon: { width: size.chipXs, height: size.chipXs, borderRadius: size.chipXs / 2, backgroundColor: colors.surfaceIce, alignItems: 'center', justifyContent: 'center' },
  bleed: { marginHorizontal: -gutter, flexGrow: 0 },
  strip: { paddingHorizontal: gutter, gap: spacing.sm },
  day: { width: 52, alignItems: 'center', gap: spacing.sm },
  dayCircle: { width: DAY_CIRCLE, height: DAY_CIRCLE, borderRadius: DAY_CIRCLE / 2, borderWidth: size.hairline, borderColor: colors.border, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' },
  dayOn: { backgroundColor: colors.primary, borderColor: colors.primary },
  body: { paddingTop: spacing.xl, paddingHorizontal: gutter, paddingBottom: spacing.x6, gap: spacing.ml },
  slot: { minHeight: 56, borderRadius: radius.x2, paddingVertical: spacing.ml, paddingHorizontal: spacing.x3, borderWidth: size.hairline, borderColor: colors.border, backgroundColor: colors.surface, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.lg },
  slotOn: { borderWidth: 2, borderColor: colors.primary, backgroundColor: colors.surfaceSelected },
  none: { paddingVertical: spacing.x8 },
  calHead: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  faded: { opacity: 0.35 },
  week: { flexDirection: 'row' },
  cellW: { width: `${100 / 7}%` },
  cells: { flexDirection: 'row', flexWrap: 'wrap', rowGap: spacing.sm },
  cell: { width: `${100 / 7}%`, height: CELL, alignItems: 'center', justifyContent: 'center' },
  cellCircle: { width: CELL, height: CELL, borderRadius: CELL / 2, alignItems: 'center', justifyContent: 'center', gap: spacing.xxs },
});
