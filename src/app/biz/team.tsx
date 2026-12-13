import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { ChipGroup } from '@/components/common/ChipGroup';
import { DateRangeFields } from '@/components/common/DateField';
import { AppText, Avatar, Button, ConfirmSheet, GroupLabel, Header, Icon, IconButton, Screen, Sheet, SheetButtons, SwitchRow, Tap, TextField, UnderlineTabs } from '@/components/ui';
import { bizToday, fmtIso, toIso } from '@/data/biz';
import { MONTHS } from '@/data/catalog';
import {
  INVITED_BG,
  NO_SHIFTS,
  OFF_TYPES,
  OPEN_HOURS,
  ROLE_HINT,
  ROSTER_DOW,
  ROSTER_MONDAY,
  SHIFT_HOURS,
  SHIFT_REPEAT,
  TEAM_MEMBERS,
  TEAM_ROLES,
  TEAM_SERVICES,
  TIME_OFF,
  fmtHour,
  fmtHourLong,
  shiftHours,
  type Shift,
  type TeamMember,
  type TeamRole,
  type TimeOff,
} from '@/data/team';
import { initials } from '@/lib/text';
import { colors, gutter, radius, size, spacing, type ColorToken } from '@/theme';

type Tab = 'Members' | 'Roster' | 'Time off';
type MemberForm = { name: string; email: string; title: string; role: TeamRole; svcs: string[]; book: boolean };
type ShiftForm = { on: boolean; a: number; b: number; split: boolean; a2: number; b2: number; rep: (typeof SHIFT_REPEAT)[number] };

const NAME_COL = 70;
const CELL_H = 52;
const CELL_GAP = 4;
const LEGEND = 12;
const TABS: Tab[] = ['Members', 'Roster', 'Time off'];
const NEW_SHIFT: ShiftForm = { on: true, a: 9, b: 17, split: false, a2: 13, b2: 17, rep: 'This week only' };

const dayOf = (wk: number, i: number) => new Date(ROSTER_MONDAY.getFullYear(), ROSTER_MONDAY.getMonth(), ROSTER_MONDAY.getDate() + wk * 7 + i);
const dmy = (d: Date) => `${d.getDate()} ${MONTHS[d.getMonth()]}`;
const first = (n: string) => n.split(' ')[0];

/** Team members and access, weekly roster with shifts, and time off (BizTeam). */
export default function BizTeam() {
  const [tab, setTab] = useState<Tab>('Members');
  const [team, setTeam] = useState<TeamMember[]>(TEAM_MEMBERS);
  const [sheet, setSheet] = useState<'mem' | 'shift' | 'off' | 'rm' | null>(null);
  const [mem, setMem] = useState<string | null>(null);
  const [mf, setMf] = useState<MemberForm>({ name: '', email: '', title: '', role: 'Staff', svcs: [], book: true });
  const [wk, setWk] = useState(0);
  const [ov, setOv] = useState<Record<string, Shift>>({});
  const [copied, setCopied] = useState<Record<number, boolean>>({});
  const [cell, setCell] = useState<{ m: string; i: number } | null>(null);
  const [sf, setSf] = useState<ShiftForm>(NEW_SHIFT);
  const [offs, setOffs] = useState<TimeOff[]>(TIME_OFF);
  const [of, setOf] = useState({ who: '', type: OFF_TYPES[0], from: '2026-12-21', to: '2026-12-27' });

  const rostered = team.filter((m) => m.role !== 'Owner' || m.book);
  const cur = team.find((m) => m.id === mem);
  const cm = cell ? team.find((m) => m.id === cell.m) : undefined;
  const monday = dayOf(wk, 0);
  const sunday = dayOf(wk, 6);
  const okMem = !!(mf.name.trim() && mf.email.trim());
  const close = () => setSheet(sheet === 'rm' ? 'mem' : null);
  const setM = (p: Partial<MemberForm>) => setMf({ ...mf, ...p });
  const setS = (p: Partial<ShiftForm>) => setSf({ ...sf, ...p });

  const offOn = (name: string, d: Date) => {
    const iso = toIso(d);
    return offs.some((o) => o.who === name && iso >= o.from && iso <= o.to);
  };
  const shiftOf = (m: TeamMember, i: number, w = wk): Shift => {
    const k = `${m.id}|${w}|${i}`;
    if (k in ov) return ov[k];
    const rk = `${m.id}|*|${i}`;
    if (rk in ov) return ov[rk];
    if (copied[w]) {
      const pk = `${m.id}|${w - 1}|${i}`;
      if (pk in ov) return ov[pk];
    }
    return m.pat[i];
  };

  const openMember = (m: TeamMember | null) => {
    setMem(m?.id ?? null);
    setMf(m ? { name: m.name, email: m.email, title: m.title, role: m.role, svcs: m.svcs.slice(), book: m.book } : { name: '', email: '', title: '', role: 'Staff', svcs: [], book: true });
    setSheet('mem');
  };
  const saveMember = () => {
    if (!okMem) return;
    const data = { name: mf.name.trim(), email: mf.email.trim(), title: mf.title, role: mf.role, svcs: mf.svcs, book: mf.book };
    setTeam(cur ? team.map((m) => (m.id === cur.id ? { ...m, ...data } : m)) : [...team, { id: `u${team.length}-${data.email}`, bg: INVITED_BG, pat: NO_SHIFTS, invited: true, ...data }]);
    setSheet(null);
  };
  const openShift = (m: TeamMember, i: number) => {
    const sh = shiftOf(m, i);
    setCell({ m: m.id, i });
    setSf(sh ? { on: true, a: sh[0], b: sh[1], split: sh.length > 2, a2: sh[2] ?? 13, b2: sh[3] ?? sh[1], rep: 'This week only' } : NEW_SHIFT);
    setSheet('shift');
  };
  const saveShift = () => {
    if (!cell) return;
    const val: Shift = sf.on ? (sf.split ? [sf.a, sf.b, sf.a2, sf.b2] : [sf.a, sf.b]) : null;
    const next = { ...ov };
    if (sf.rep === 'Every week') {
      Object.keys(next).forEach((k) => {
        const [mid, , i] = k.split('|');
        if (mid === cell.m && Number(i) === cell.i) delete next[k];
      });
      next[`${cell.m}|*|${cell.i}`] = val;
    } else next[`${cell.m}|${wk}|${cell.i}`] = val;
    setOv(next);
    setSheet(null);
  };
  const copyWeek = () => {
    const next = { ...ov };
    rostered.forEach((m) => ROSTER_DOW.forEach((_, i) => (next[`${m.id}|${wk + 1}|${i}`] = shiftOf(m, i))));
    setOv(next);
    setCopied({ ...copied, [wk + 1]: true });
  };
  const openOff = () => {
    setOf({ who: rostered[0]?.name ?? '', type: OFF_TYPES[0], from: '2026-12-21', to: '2026-12-27' });
    setSheet('off');
  };
  const saveOff = () => {
    if (!of.who) return;
    setOffs([...offs, { id: `o${offs.length + 1}-${of.from}`, who: of.who, type: of.type, from: of.from, to: of.to < of.from ? of.from : of.to }]);
    setSheet(null);
    setTab('Time off');
  };
  const headAct = () => {
    if (tab === 'Time off') openOff();
    else if (tab === 'Roster' && rostered[0]) openShift(rostered[0], 0);
    else openMember(null);
  };

  return (
    <Screen background={colors.surfaceSoft}>
      <Header title="Team" large right={<Button label={tab === 'Time off' ? 'Time off' : tab === 'Roster' ? 'Shift' : 'Add'} icon="plus" variant="outline" size="sm" onPress={headAct} />}>
        <UnderlineTabs items={TABS.map((t) => ({ key: t, label: t }))} value={tab} onChange={setTab} layout="fill" style={styles.tabs} />
      </Header>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.body}>
        {tab === 'Members' ? (
          <>
            {team.map((m) => {
              const hrs = m.pat.reduce((a, _, i) => a + shiftHours(shiftOf(m, i)), 0);
              const st: { text: string; ink: ColorToken } = m.invited
                ? { text: 'Waiting to accept', ink: 'warningStrong' }
                : m.book
                  ? { text: `Bookable online · ${hrs} hrs this week`, ink: 'successStrong' }
                  : { text: 'Not bookable', ink: 'inkMuted' };
              return (
                <Tap key={m.id} onPress={() => openMember(m)} accessibilityLabel={`${m.name}, ${m.role}. ${st.text}. Edit`} style={styles.member}>
                  <Avatar initials={initials(m.name)} size={size.avatar} background={m.bg} />
                  <View style={styles.flex}>
                    <AppText variant="rowTitleLg" weight="bold">
                      {m.name}
                    </AppText>
                    <AppText variant="bodySm" color="inkMuted">{`${m.role} · ${m.invited ? 'Invite sent' : m.title && m.title !== m.role ? m.title : 'You'}`}</AppText>
                    <AppText variant="caption" weight="semibold" color={st.ink}>
                      {st.text}
                    </AppText>
                  </View>
                  <Icon name="chevronRight" size={size.iconSm + 2} strokeWidth={2.4} />
                </Tap>
              );
            })}
            <AppText variant="bodySm" color="inkMuted" lineHeight={19}>
              Tap someone to change their role, services or online booking. Owners and admins can manage the business; staff only see their own bookings.
            </AppText>
          </>
        ) : null}

        {tab === 'Roster' ? (
          <>
            <View style={styles.week}>
              <IconButton icon="back" tone="muted" size={size.chip} iconSize={size.iconSm + 2} accessibilityLabel="Previous week" onPress={() => setWk(wk - 1)} />
              <View style={styles.weekText}>
                <AppText variant="rowTitle" weight="bold" align="center">
                  {wk === 0 ? 'This week' : wk === 1 ? 'Next week' : wk === -1 ? 'Last week' : `Week of ${dmy(monday)}`}
                </AppText>
                <AppText variant="caption" color="inkMuted" align="center">{`${dmy(monday)} – ${dmy(sunday)}`}</AppText>
              </View>
              <IconButton icon="chevronRight" tone="muted" size={size.chip} iconSize={size.iconSm + 2} accessibilityLabel="Next week" onPress={() => setWk(wk + 1)} />
            </View>

            <View style={styles.heads}>
              <View style={styles.nameCol} />
              {ROSTER_DOW.map((dow, i) => (
                <View key={dow} style={styles.dayCol}>
                  <AppText variant="caption" size="eyebrow" weight="bold" color="inkMuted" align="center">
                    {dow}
                  </AppText>
                  <AppText variant="bodySm" weight="bold" align="center">
                    {String(dayOf(wk, i).getDate())}
                  </AppText>
                </View>
              ))}
            </View>

            {rostered.map((m) => {
              let tot = 0;
              const cells = ROSTER_DOW.map((dow, i) => {
                const d = dayOf(wk, i);
                const off = offOn(m.name, d);
                const sh = off ? null : shiftOf(m, i);
                tot += shiftHours(sh);
                return { dow, d, off, sh, i };
              });
              return (
                <View key={m.id} style={styles.rosterRow}>
                  <View style={styles.nameCol}>
                    <AppText variant="bodySm" weight="bold" numberOfLines={1}>
                      {first(m.name)}
                    </AppText>
                    <AppText variant="caption" size="eyebrow" color="inkMuted">{`${tot} hrs`}</AppText>
                  </View>
                  {cells.map(({ dow, d, off, sh, i }) => (
                    <Tap
                      key={dow}
                      onPress={() => (off ? setTab('Time off') : openShift(m, i))}
                      accessibilityLabel={`${m.name}, ${dow} ${d.getDate()}: ${off ? 'time off' : sh ? `${fmtHourLong(sh[0])} to ${fmtHourLong(sh[sh.length - 1])}` : 'not working'}. Edit`}
                      style={[styles.cell, off ? styles.cellOff : sh ? styles.cellOn : styles.cellNone]}
                    >
                      <AppText variant="caption" size="micro" weight="bold" lineHeight={12} color={off ? 'warningStrong' : sh ? 'ink' : 'inkFaint'}>
                        {off ? 'Off' : sh ? fmtHour(sh[0]) : ''}
                      </AppText>
                      <AppText variant="caption" size="micro" weight="bold" lineHeight={12} color={off ? 'warningStrong' : sh ? 'ink' : 'inkFaint'}>
                        {off ? 'leave' : sh ? (sh.length > 2 ? 'split' : fmtHour(sh[1])) : '—'}
                      </AppText>
                    </Tap>
                  ))}
                </View>
              );
            })}

            <View style={styles.legend}>
              {[
                { label: 'Shift', style: styles.cellOn },
                { label: 'Time off', style: styles.cellOff },
                { label: 'Not working', style: styles.cellNone },
              ].map((l) => (
                <View key={l.label} style={styles.legendItem}>
                  <View style={[styles.swatch, l.style]} />
                  <AppText variant="caption" color="inkMuted">
                    {l.label}
                  </AppText>
                </View>
              ))}
            </View>
            <Button label={copied[wk + 1] ? 'Copied to next week ✓' : 'Copy this week to next week'} variant="outline" size="md" block onPress={copyWeek} />
            <AppText variant="bodySm" color="inkMuted" lineHeight={19}>
              Tap a day to add or change a shift. Customers can only book someone while they’re rostered on and the business is open.
            </AppText>
          </>
        ) : null}

        {tab === 'Time off' ? (
          <>
            {offs.map((o) => (
              <View key={o.id} style={styles.member}>
                <View style={styles.offIcon}>
                  <Icon name="calendar" size={size.icon - 2} color="warningStrong" strokeWidth={2} />
                </View>
                <View style={styles.flex}>
                  <AppText variant="rowTitle" weight="bold">
                    {o.who}
                  </AppText>
                  <AppText variant="bodySm" color="inkMuted">{`${o.type} · ${o.from === o.to ? fmtIso(o.from) : `${fmtIso(o.from)} – ${fmtIso(o.to)}`}`}</AppText>
                </View>
                <Button label="Remove" variant="outline" size="xs" accessibilityLabel={`Remove time off for ${o.who}`} onPress={() => setOffs(offs.filter((x) => x.id !== o.id))} />
              </View>
            ))}
            {!offs.length ? (
              <AppText variant="body" color="inkMuted" align="center" style={styles.none}>
                No time off booked.
              </AppText>
            ) : null}
            <AppText variant="bodySm" color="inkMuted" lineHeight={19}>
              Time off blocks bookings for that person and shows on the roster.
            </AppText>
          </>
        ) : null}
      </ScrollView>

      <Sheet
        visible={sheet === 'mem'}
        onClose={close}
        title={cur ? `Edit ${first(cur.name)}` : 'Add team member'}
        footer={<SheetButtons onCancel={close} label={cur ? 'Save' : 'Send invite'} disabled={!okMem} onPress={saveMember} />}
      >
        <TextField label="Name" value={mf.name} onChangeText={(name) => setM({ name })} placeholder="Full name" autoCapitalize="words" />
        <TextField label="Email" value={mf.email} onChangeText={(email) => setM({ email })} placeholder="name@email.com" keyboardType="email-address" autoCapitalize="none" />
        <TextField label="Job title" value={mf.title} onChangeText={(title) => setM({ title })} placeholder="e.g. Senior barber" />
        <View style={styles.field}>
          <ChipGroup label="Access" options={TEAM_ROLES.filter((r) => r !== 'Owner' || cur?.role === 'Owner')} value={mf.role} onChange={(role) => setM({ role })} />
          <AppText variant="caption" color="inkMuted">
            {ROLE_HINT[mf.role]}
          </AppText>
        </View>
        <ChipGroup label="Services they do" options={TEAM_SERVICES} multi={mf.svcs} onChange={(v) => setM({ svcs: mf.svcs.includes(v) ? mf.svcs.filter((x) => x !== v) : [...mf.svcs, v] })} />
        <SwitchRow label="Bookable online" sub="Customers can pick them in the app" value={mf.book} onChange={(book) => setM({ book })} last />
        {cur && cur.role !== 'Owner' ? (
          <Tap onPress={() => setSheet('rm')} style={styles.link}>
            <AppText variant="body" weight="semibold" color="link">
              Remove from team
            </AppText>
          </Tap>
        ) : null}
      </Sheet>

      <Sheet
        visible={sheet === 'shift' && !!cm}
        onClose={close}
        title={cm && cell ? `${first(cm.name)} · ${ROSTER_DOW[cell.i]} ${dmy(dayOf(wk, cell.i))}` : ''}
        subtitle={`Business hours that day: ${OPEN_HOURS[cell?.i ?? 0]}`}
        footer={<SheetButtons onCancel={close} label="Save shift" onPress={saveShift} />}
      >
        <SwitchRow label="Working this day" sub={sf.on ? 'Customers can book them in these hours' : 'Not bookable this day'} value={sf.on} onChange={(on) => setS({ on })} last />
        {sf.on ? (
          <>
            <GroupLabel>Shift</GroupLabel>
            <ChipGroup label="Starts" options={SHIFT_HOURS.slice(0, -1).map(fmtHour)} value={fmtHour(sf.a)} onChange={(l) => setHour(l, (a) => setS({ a, b: Math.max(sf.b, a + 1) }))} />
            <ChipGroup label="Ends" options={SHIFT_HOURS.filter((h) => h > sf.a).map(fmtHour)} value={fmtHour(sf.b)} onChange={(l) => setHour(l, (b) => setS({ b }))} />
            <SwitchRow
              label="Add a break (split shift)"
              sub={sf.split ? `Off between ${fmtHourLong(sf.b)} and ${fmtHourLong(sf.a2)}` : 'e.g. 9–1, then 4–8'}
              value={sf.split}
              onChange={(split) => setS({ split, a2: Math.max(sf.a2, sf.b + 1), b2: Math.max(sf.b2, sf.b + 3) })}
              last
            />
            {sf.split ? (
              <>
                <ChipGroup label="Back from break" options={SHIFT_HOURS.filter((h) => h > sf.b).map(fmtHour)} value={fmtHour(sf.a2)} onChange={(l) => setHour(l, (a2) => setS({ a2, b2: Math.max(sf.b2, a2 + 1) }))} />
                <ChipGroup label="Finishes" options={SHIFT_HOURS.filter((h) => h > sf.a2).map(fmtHour)} value={fmtHour(sf.b2)} onChange={(l) => setHour(l, (b2) => setS({ b2 }))} />
              </>
            ) : null}
            <ChipGroup label="Repeat" options={SHIFT_REPEAT} value={sf.rep} onChange={(rep) => setS({ rep })} />
          </>
        ) : null}
      </Sheet>

      <Sheet visible={sheet === 'off'} onClose={close} title="Add time off" footer={<SheetButtons onCancel={close} label="Save time off" disabled={!of.who} onPress={saveOff} />}>
        <ChipGroup label="Team member" options={rostered.map((m) => m.name)} value={of.who} onChange={(who) => setOf({ ...of, who })} />
        <ChipGroup label="Type" options={OFF_TYPES} value={of.type} onChange={(type) => setOf({ ...of, type })} />
        <DateRangeFields from={of.from < toIso(bizToday()) ? toIso(bizToday()) : of.from} to={of.to} onChange={(from, to) => setOf({ ...of, from, to })} />
      </Sheet>

      <ConfirmSheet
        visible={sheet === 'rm'}
        onClose={close}
        title={`Remove ${cur?.name ?? ''}?`}
        message="They lose access straight away. Their future bookings stay in your calendar so you can reassign them."
        confirmLabel="Remove"
        onConfirm={() => {
          setTeam(team.filter((m) => m.id !== mem));
          setSheet(null);
        }}
      />
    </Screen>
  );
}

/** Map a chip label back to its hour. */
function setHour(label: string, apply: (h: number) => void) {
  const h = SHIFT_HOURS.find((x) => fmtHour(x) === label);
  if (h !== undefined) apply(h);
}

const styles = StyleSheet.create({
  flex: { flex: 1, minWidth: 0, gap: spacing.xxs },
  tabs: { marginHorizontal: -gutter },
  body: { padding: gutter, paddingTop: spacing.x2, paddingBottom: spacing.x9, gap: spacing.md },
  member: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, padding: spacing.lg, borderRadius: radius.x4, backgroundColor: colors.surface, borderWidth: size.hairline, borderColor: colors.hairline },
  week: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, padding: spacing.sm, borderRadius: radius.x4, backgroundColor: colors.surface, borderWidth: size.hairline, borderColor: colors.hairline },
  weekText: { flex: 1 },
  heads: { flexDirection: 'row', gap: CELL_GAP, paddingHorizontal: spacing.sm },
  nameCol: { width: NAME_COL, justifyContent: 'center', gap: spacing.hair },
  dayCol: { flex: 1, minWidth: 0 },
  rosterRow: { flexDirection: 'row', gap: CELL_GAP, padding: spacing.sm, paddingRight: spacing.sm - 2, borderRadius: radius.x3, backgroundColor: colors.surface, borderWidth: size.hairline, borderColor: colors.hairline },
  cell: { flex: 1, minWidth: 0, minHeight: CELL_H, borderRadius: radius.lg, alignItems: 'center', justifyContent: 'center', gap: spacing.hair, paddingVertical: spacing.xs },
  cellOn: { backgroundColor: colors.surfaceIce },
  cellOff: { backgroundColor: colors.warningSoft },
  cellNone: { backgroundColor: colors.surface, borderWidth: size.hairline, borderColor: colors.borderBlue, borderStyle: 'dashed' },
  legend: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: spacing.md },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  swatch: { width: LEGEND, height: LEGEND, borderRadius: radius.sm, minHeight: 0 },
  offIcon: { width: size.touch, height: size.touch, borderRadius: size.touch / 2, backgroundColor: colors.warningSoft, alignItems: 'center', justifyContent: 'center' },
  none: { marginTop: spacing.x2 },
  field: { gap: spacing.sm },
  link: { alignSelf: 'flex-start', minHeight: size.chipMd, justifyContent: 'center' },
});
