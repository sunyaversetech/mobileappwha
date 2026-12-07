import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { BookingHeader } from '@/components/common/BookingFlow';
import { Stepper } from '@/components/common/Stepper';
import { AppText, Button, Dot, Icon, IconButton, Screen, Segmented, Sheet, StickyFooter, Tap, useToast } from '@/components/ui';
import { dayOffset, MONTHS, MONTHS_LONG, NOW, WEEKDAYS } from '@/data/catalog';
import { holdDeadline } from '@/data/events';
import { CLASS_SESSIONS, dayAfter, TERM_CLASSES, TERM_SAVING } from '@/data/providers';
import { aud, bookingInfo } from '@/lib/booking';
import { useApp } from '@/store/AppStore';
import { alpha, colors, gutter, radius, size, spacing } from '@/theme';

const STRIP = 7;
const DAY_CIRCLE = size.buttonMd;
const CELL = 46;
const MAX_PLAYERS = 4;
const DOW = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

const hasSessions = (d: Date) => !!CLASS_SESSIONS[d.getDay()];

/** Step 3 of 5: day strip, month calendar, time slots or class sessions with players (TeamTime). */
export default function BookTime() {
  const { booking, setBooking, flag, waitlist } = useApp();
  const toast = useToast();
  const b = bookingInfo(booking);
  const g = b.group;

  const [start, setStart] = useState(booking.day ?? 1);
  const strip = Array.from({ length: STRIP }, (_, i) => dayAfter(start + i));
  const firstOpen = g ? Math.max(0, strip.findIndex(hasSessions)) : 0;
  const [dayPick, setDayPick] = useState<number | null>(null);
  const day = dayPick ?? firstOpen;
  const date = strip[day];
  const sessions = g ? (CLASS_SESSIONS[date.getDay()] ?? []) : [];
  const [timePick, setTimePick] = useState<number | null>(null);
  const time = timePick ?? (g ? sessions.findIndex(([, cap, taken]) => cap - taken > 0) : Math.min(1, b.p.times.length - 1));
  const [term, setTerm] = useState(booking.term ? 'term' : 'one');
  const [qtyPick, setQty] = useState(booking.qty ?? 1);
  const [cal, setCal] = useState(false);

  const cur = g && time >= 0 ? sessions[time] : undefined;
  const left = cur ? cur[1] - cur[2] : 0;
  const full = !!cur && left <= 0;
  const max = Math.max(1, Math.min(MAX_PLAYERS, left || 1));
  const qty = Math.min(qtyPick, max);
  const price = b.cls ? (term === 'term' ? b.cls.price * TERM_CLASSES - TERM_SAVING : b.cls.price) : 0;
  const startLabel = g ? cur?.[0] : b.p.times[time];
  const dateShort = `${WEEKDAYS[date.getDay()].slice(0, 3)} ${date.getDate()} ${MONTHS[date.getMonth()]}`;

  const pickDay = (i: number) => {
    setDayPick(i);
    setTimePick(null);
  };
  const next = () => {
    if (!startLabel) return;
    if (full) {
      flag('waitlist', `${booking.serviceId}-${dayOffset(date)}-${startLabel}`, true);
      toast('You’re on the waitlist', 'bell');
      return;
    }
    setBooking({ day: dayOffset(date), time: startLabel, qty: g ? qty : undefined, term: g ? term === 'term' : undefined, holdUntil: holdDeadline() });
    router.push('/book/review');
  };
  const onWaitlist = full && !!waitlist[`${booking.serviceId}-${dayOffset(date)}-${startLabel}`];

  return (
    <Screen>
      <BookingHeader title="Select time" step={3} />
      <View style={styles.top}>
        <View style={styles.topRow}>
          <Tap onPress={() => router.back()} accessibilityLabel={`Professional: ${b.proName}. Change`} style={styles.pill}>
            <View style={styles.proIcon}>
              {b.solo || booking.pro ? (
                <AppText variant="caption" weight="bold">
                  {b.solo ? b.p.team[0].init : booking.pro?.init}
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
            const dot = g && hasSessions(d);
            return (
              <Tap
                key={d.toDateString()}
                accessibilityState={{ selected: on }}
                accessibilityLabel={`${WEEKDAYS[d.getDay()].slice(0, 3)} ${d.getDate()} ${MONTHS_LONG[d.getMonth()]}${dot ? ', has sessions' : ''}`}
                onPress={() => pickDay(i)}
                style={styles.day}
              >
                <View style={[styles.dayCircle, on && styles.dayOn]}>
                  <AppText variant="cardTitle" color={on ? 'onPrimary' : 'ink'}>
                    {String(d.getDate())}
                  </AppText>
                </View>
                <AppText variant="caption" weight="semibold" color="inkMuted">
                  {WEEKDAYS[d.getDay()].slice(0, 3)}
                </AppText>
                <Dot color={dot ? colors.accent : alpha.transparent} size={5} />
              </Tap>
            );
          })}
        </ScrollView>
      </View>

      <ScrollView contentContainerStyle={styles.body} showsVerticalScrollIndicator={false}>
        {g && b.cls ? (
          <Segmented
            items={[
              { key: 'one', label: 'Single class', sub: aud(b.cls.price) },
              { key: 'term', label: `Full term · ${TERM_CLASSES} classes`, sub: `${aud(b.cls.price * TERM_CLASSES - TERM_SAVING)} · save ${aud(TERM_SAVING)}` },
            ]}
            value={term}
            onChange={setTerm}
            style={styles.seg}
          />
        ) : null}
        <AppText variant="bodySm" color="inkMuted">
          {g ? 'Each session is 1 hr. Pick one with spots left.' : `Your booking takes about ${b.len}.`}
        </AppText>
        {g
          ? sessions.map(([label, cap, taken], i) => {
              const l = cap - taken;
              const on = time === i;
              return (
                <Tap key={label} accessibilityState={{ selected: on }} onPress={() => setTimePick(i)} style={[styles.slot, on && styles.slotOn]}>
                  <AppText variant="rowTitleLg">{label}</AppText>
                  <AppText variant="bodySm" weight="semibold" color={l > 2 ? 'successStrong' : 'ink'}>
                    {l <= 0 ? 'Full · waitlist' : `${l} of ${cap} spots left`}
                  </AppText>
                </Tap>
              );
            })
          : b.p.times.map((label, i) => (
              <Tap key={label} accessibilityState={{ selected: time === i }} onPress={() => setTimePick(i)} style={[styles.slot, time === i && styles.slotOn]}>
                <AppText variant="rowTitleLg">{label}</AppText>
              </Tap>
            ))}
        {g && !sessions.length ? (
          <AppText variant="body" color="inkMuted" align="center" style={styles.none}>
            No sessions this day. Days with a dot have classes.
          </AppText>
        ) : null}
        {g ? (
          <View style={styles.players}>
            <View style={styles.flex}>
              <AppText variant="rowTitle">How many players?</AppText>
              <AppText variant="bodySm" color="inkMuted">
                {full ? 'Waitlist · we’ll message you if a spot opens' : cur ? `Up to ${max} for this session` : 'Pick a session first'}
              </AppText>
            </View>
            <Stepper value={qty} onChange={setQty} min={1} max={max} decLabel="Fewer players" incLabel="More players" />
          </View>
        ) : null}
      </ScrollView>

      <StickyFooter
        summary={aud(g ? price * qty : b.total)}
        summarySub={
          g
            ? `${dateShort}${cur ? ` · ${cur[0]}` : ' · pick a session'} · ${qty} ${qty === 1 ? 'player' : 'players'}`
            : `${b.svcLabel} · ${dateShort}${startLabel ? ` · ${startLabel}` : ''}`
        }
        shadow
      >
        <Button label={full ? (onWaitlist ? 'On the waitlist' : 'Join waitlist') : 'Continue'} variant={onWaitlist ? 'done' : 'primary'} size="md" elevated={!onWaitlist} disabled={!startLabel} onPress={next} />
      </StickyFooter>

      <MonthSheet
        visible={cal}
        onClose={() => setCal(false)}
        selected={date}
        group={g}
        onPick={(d) => {
          setStart(dayOffset(d));
          pickDay(0);
          setCal(false);
        }}
      />
    </Screen>
  );
}

/** Month grid (Mon-first) for jumping the day strip to another date. */
function MonthSheet({ visible, onClose, selected, group, onPick }: { visible: boolean; onClose: () => void; selected: Date; group: boolean; onPick: (d: Date) => void }) {
  const [m, setM] = useState(0);
  const first = new Date(NOW.getFullYear(), NOW.getMonth() + m, 1);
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
          const past = dayOffset(d) < 0;
          const on = d.toDateString() === selected.toDateString();
          const dot = group && !past && hasSessions(d);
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
                <Dot color={dot ? (on ? colors.surface : colors.accent) : alpha.transparent} size={5} />
              </View>
            </Tap>
          );
        })}
      </View>
      {group ? (
        <View style={styles.legend}>
          <Dot color={colors.accent} size={6} />
          <AppText variant="caption" color="inkMuted">
            Days with sessions
          </AppText>
        </View>
      ) : null}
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
  seg: { borderRadius: radius.x2, marginBottom: spacing.xs },
  slot: { minHeight: 56, borderRadius: radius.x2, paddingVertical: spacing.ml, paddingHorizontal: spacing.x3, borderWidth: size.hairline, borderColor: colors.border, backgroundColor: colors.surface, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.lg },
  slotOn: { borderWidth: 2, borderColor: colors.primary, backgroundColor: colors.surfaceSelected },
  none: { paddingVertical: spacing.x8 },
  players: { marginTop: spacing.md, backgroundColor: colors.surface, borderWidth: size.hairline, borderColor: colors.hairline, borderRadius: radius.x4, paddingVertical: spacing.xl, paddingHorizontal: spacing.x2, flexDirection: 'row', alignItems: 'center', gap: spacing.lg },
  calHead: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  faded: { opacity: 0.35 },
  week: { flexDirection: 'row' },
  cellW: { width: `${100 / 7}%` },
  cells: { flexDirection: 'row', flexWrap: 'wrap', rowGap: spacing.sm },
  cell: { width: `${100 / 7}%`, height: CELL, alignItems: 'center', justifyContent: 'center' },
  cellCircle: { width: CELL, height: CELL, borderRadius: CELL / 2, alignItems: 'center', justifyContent: 'center', gap: spacing.xxs },
  legend: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
});
