import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { ChipGroup } from '@/components/common/ChipGroup';
import { DateField, DateRangeFields } from '@/components/common/DateField';
import { OptionSheet } from '@/components/common/DetailSheets';
import { AppText, Button, Card, ConfirmSheet, GroupLabel, Header, Icon, IconButton, MenuRow, Radio, Screen, Sheet, SheetButtons, SwitchRow, Tap, TextField } from '@/components/ui';
import { BIZ_CATEGORIES, fmtIso, pauseDraft, pauseOptions, pausePatch, pauseText } from '@/data/biz';
import {
  BIZ_DETAILS,
  BIZ_HOURS,
  BOOKING_MODELS,
  CLOSE_BIZ_TEXT,
  LOCATION_MODES,
  NOTIF_SWITCHES,
  OPEN_RANGE_HOURS,
  PAYOUT_ACCOUNT,
  PHOTO_TILES,
  RULE_SWITCHES,
  SETTING_CHOICES,
  SETTINGS_LINKS,
  SETTINGS_TITLES,
  SPECIAL_DAYS,
  SPECIAL_KINDS,
  TAX_SWITCHES,
  WEEKDAYS,
  fmtClock,
  isSettingsView,
  type BizDetails,
  type ChoiceKey,
  type DayHours,
  type SettingSwitch,
  type SettingsView,
} from '@/data/bizSettings';
import { initials } from '@/lib/text';
import { useBiz, useBizUpdate } from '@/api/hooks/useBiz';
import { useApp, type BizPause } from '@/store/AppStore';
import { colors, gutter, radius, size, spacing, type IconName } from '@/theme';

type HubItem = { key: string; label: string; sub: string; icon: IconName; warn?: boolean; onPress: () => void };

const LOGO = 64;
const PHOTO_COLS = 3;

/** Business settings: a hub of grouped rows, each opening its own page (BizSettings). */
export default function BizSettings() {
  const params = useLocalSearchParams<{ view?: string }>();
  const { set } = useApp();
  const { mode: bizMode, business } = useBiz();
  const paused = business?.pause ?? null;
  const update = useBizUpdate();
  const [pauseOpts] = useState(() => pauseOptions());
  const listed = bizMode === 'listed';
  const key = listed ? 'listed' : 'takes';

  const [view, setView] = useState<SettingsView>(isSettingsView(params.view) ? params.view : 'hub');
  const [seenView, setSeenView] = useState(params.view);
  if (params.view !== seenView) {
    setSeenView(params.view);
    if (isSettingsView(params.view)) setView(params.view);
  }

  const [saved, setSaved] = useState(false);
  const [d, setD] = useState<BizDetails>(BIZ_DETAILS[key]);
  const [hrs, setHrs] = useState<DayHours[]>(BIZ_HOURS[key]);
  const [model, setModel] = useState<'book' | 'listed'>(listed ? 'listed' : 'book');
  const [ch, setCh] = useState<Partial<Record<ChoiceKey, string>>>({});
  const [sw, setSw] = useState<Record<string, boolean>>({});
  const [policy, setPolicy] = useState<string | null>(null);
  const [specials, setSpecials] = useState(SPECIAL_DAYS);
  const [photos, setPhotos] = useState([0, 1, 2, 3, 4]);
  const [copied, setCopied] = useState(false);
  const [sheet, setSheet] = useState<'range' | 'spec' | 'photo' | 'close' | null>(null);
  const [rEdit, setREdit] = useState<{ i: number; j: number } | null>(null);
  const [ro, setRo] = useState(9);
  const [rc, setRc] = useState(17);
  const [spDate, setSpDate] = useState('2026-12-26');
  const [spKind, setSpKind] = useState<string>(SPECIAL_KINDS[0]);
  const [pCur, setPCur] = useState<number | null>(null);
  const [pDraft, setPDraft] = useState<BizPause>(() => pauseDraft());

  const book = model === 'book';
  const choice = (k: ChoiceKey) => ch[k] ?? SETTING_CHOICES[k].def;
  const go = (v: SettingsView) => () => {
    setSaved(false);
    setView(v);
  };
  const save = () => {
    setView('hub');
    setSaved(true);
  };
  const close = () => setSheet(null);
  const setDay = (i: number, val: DayHours) => setHrs(hrs.map((h, k) => (k === i ? val : h)));
  const upd = (p: Partial<BizDetails>) => setD({ ...d, ...p });

  const openDays = hrs.filter(Boolean).length;
  const splitDay = hrs.findIndex((h) => !!h && h.length > 1);
  const hub: { title: string; items: HubItem[] }[] = [
    {
      title: 'Business',
      items: [
        { key: 'details', label: 'Business details', sub: `${d.name} · ${d.phone}`, icon: 'home', onPress: go('details') },
        { key: 'photos', label: 'Photos & portfolio', sub: `${photos.length} photos`, icon: 'camera', onPress: go('photos') },
        { key: 'location', label: 'Location', sub: d.mode === 'venue' ? d.addr : `Mobile · based in ${d.base}`, icon: 'mapPin', onPress: go('location') },
        { key: 'hours', label: 'Opening hours', sub: `${openDays} days open${splitDay >= 0 ? ` · split hours on ${WEEKDAYS[splitDay].slice(0, 3)}` : ''}`, icon: 'clockCircle', onPress: go('hours') },
      ],
    },
    {
      title: 'Bookings',
      items: [
        { key: 'model', label: 'How customers book', sub: book ? 'Bookings and payments in WHA' : 'List only · link to your website', icon: 'calendar', onPress: go('model') },
        ...(book
          ? ([
              { key: 'rules', label: 'Booking rules', sub: `${choice('lead')} notice · ${choice('ahead')} ahead`, icon: 'checkSquare', onPress: go('rules') },
              { key: 'policy', label: 'Cancellation policy', sub: `Free up to ${choice('cx')} before`, icon: 'close', onPress: go('policy') },
              { key: 'pause', label: 'Pause bookings', sub: paused ? `Paused · ${pauseText(paused)}` : 'Taking bookings', icon: 'pause', warn: !!paused, onPress: go('pause') },
            ] as HubItem[])
          : []),
      ],
    },
    {
      title: 'Money & team',
      items: [
        ...(book ? [{ key: 'payouts', label: 'Payouts & tax', sub: `${PAYOUT_ACCOUNT.short} · ${choice('pay')}`, icon: 'cash' as const, onPress: go('payouts') }] : []),
        { key: 'team', ...SETTINGS_LINKS.team, onPress: () => router.push(SETTINGS_LINKS.team.href) },
        { key: 'notif', label: 'Notifications', sub: 'Bookings, reviews and deals', icon: 'bell', onPress: go('notif') },
        { key: 'help', ...SETTINGS_LINKS.help, onPress: () => router.push(SETTINGS_LINKS.help.href) },
      ],
    },
  ];

  const choiceGroup = (k: ChoiceKey) => {
    const c = SETTING_CHOICES[k];
    return <ChipGroup key={k} label={c.label} hint={'hint' in c ? c.hint : undefined} options={c.options} value={choice(k)} onChange={(v) => setCh({ ...ch, [k]: v })} />;
  };
  const switches = (list: SettingSwitch[]) => (
    <Card padding={spacing.none} style={styles.listCard}>
      {list.map((w, i) => (
        <SwitchRow key={w.key} label={w.label} sub={w.sub} value={sw[w.key] ?? w.def} onChange={(v) => setSw({ ...sw, [w.key]: v })} last={i === list.length - 1} />
      ))}
    </Card>
  );
  const saveBtn = <Button label="Save changes" size="md" block onPress={save} style={styles.save} />;

  const cxFee = choice('cxfee');
  const policyText =
    policy ??
    `Free cancellation up to ${choice('cx')} before your appointment. Later cancellations are charged ${cxFee}${cxFee === 'Full price' || cxFee === 'No fee' ? '' : ' of the price'}. No-shows are charged ${choice('ns').toLowerCase()}.`;

  const rr = rEdit ? (hrs[rEdit.i] ?? []) : [];
  const lo = rEdit && rEdit.j > 0 ? rr[rEdit.j - 1][1] : 0;
  const hi = rEdit && rEdit.j < rr.length - 1 ? rr[rEdit.j + 1][0] : 24;
  const pickHour = (label: string, apply: (h: number) => void) => {
    const h = OPEN_RANGE_HOURS.find((x) => fmtClock(x) === label);
    if (h !== undefined) apply(h);
  };

  return (
    <Screen background={colors.surfaceSoft}>
      <Header title={SETTINGS_TITLES[view]} onBack={view === 'hub' ? undefined : () => setView('hub')} />
      <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={styles.body}>
        {view === 'hub' ? (
          <>
            {saved ? (
              <View accessibilityRole="alert" style={styles.saved}>
                <AppText variant="body" weight="semibold" color="successStrong">
                  Changes saved
                </AppText>
              </View>
            ) : null}
            {hub.map((g) => (
              <View key={g.title} style={styles.group}>
                <GroupLabel>{g.title}</GroupLabel>
                <Card padding={spacing.none} style={styles.listCard}>
                  {g.items.map((it, i) => (
                    <MenuRow
                      key={it.key}
                      label={it.label}
                      sub={it.sub}
                      subColor={it.warn ? colors.warningStrong : undefined}
                      icon={it.icon}
                      bold
                      minHeight={size.buttonLg + spacing.md}
                      last={i === g.items.length - 1}
                      onPress={it.onPress}
                    />
                  ))}
                </Card>
              </View>
            ))}
            <Button label="Close this business" variant="outline" size="md" block style={styles.save} onPress={() => setSheet('close')} />
          </>
        ) : null}

        {view === 'details' ? (
          <>
            <TextField label="Business name" value={d.name} onChangeText={(name) => upd({ name })} placeholder="Business name" />
            <TextField label="About" multiline value={d.about} onChangeText={(about) => upd({ about })} placeholder="Tell customers what makes you great" />
            <TextField label="Phone" value={d.phone} onChangeText={(phone) => upd({ phone })} placeholder="02 6123 4567" keyboardType="phone-pad" />
            <TextField label="Email" value={d.email} onChangeText={(email) => upd({ email })} placeholder="hello@business.com.au" keyboardType="email-address" autoCapitalize="none" />
            <TextField label="Website" value={d.web} onChangeText={(web) => upd({ web })} placeholder="yourbusiness.com.au" keyboardType="url" autoCapitalize="none" />
            <TextField label="Instagram" value={d.ig} onChangeText={(ig) => upd({ ig })} placeholder="@yourbusiness" autoCapitalize="none" />
            <TextField label="ABN" value={d.abn} onChangeText={(abn) => upd({ abn })} placeholder="11 digits" keyboardType="number-pad" />
            <ChipGroup
              label="Categories"
              hint="Pick all that fit"
              options={BIZ_CATEGORIES.map((c) => c.label)}
              multi={d.cats}
              onChange={(c) => upd({ cats: d.cats.includes(c) ? d.cats.filter((x) => x !== c) : [...d.cats, c] })}
            />
            {saveBtn}
          </>
        ) : null}

        {view === 'photos' ? (
          <>
            <AppText variant="body" color="inkMuted" lineHeight={20}>
              The first photo is your cover. Tap a photo to set it as the cover or remove it. Great photos get up to 3× more views.
            </AppText>
            <View style={styles.photos}>
              {photos.map((p, i) => (
                <Tap
                  key={p}
                  onPress={() => {
                    setPCur(i);
                    setSheet('photo');
                  }}
                  accessibilityLabel={`Photo ${i + 1}${i === 0 ? ', cover' : ''}. Options`}
                  style={[styles.photo, { backgroundColor: PHOTO_TILES[p % PHOTO_TILES.length] }]}
                >
                  <Icon name="camera" size={size.iconLg + 2} color={colors.inkOnDark} strokeWidth={1.8} />
                  {i === 0 ? (
                    <View style={styles.cover}>
                      <AppText variant="caption" size="eyebrow" weight="bold">
                        Cover
                      </AppText>
                    </View>
                  ) : null}
                </Tap>
              ))}
              <Tap onPress={() => setPhotos([...photos, Math.max(-1, ...photos) + 1])} accessibilityLabel="Add photo" style={[styles.photo, styles.addPhoto]}>
                <Icon name="plus" size={size.iconMd} color="link" strokeWidth={2.2} />
                <AppText variant="caption" weight="semibold" color="link">
                  Add
                </AppText>
              </Tap>
            </View>
            <GroupLabel style={styles.section}>Logo</GroupLabel>
            <View style={styles.logoRow}>
              <View style={styles.logo}>
                <AppText variant="title" color="inkOnDark">
                  {initials(d.name)}
                </AppText>
              </View>
              <Button label="Change logo" variant="outline" size="sm" onPress={() => undefined} />
            </View>
          </>
        ) : null}

        {view === 'location' ? (
          <>
            <ChipGroup label="Where customers find you" options={LOCATION_MODES.map((m) => m.label)} value={LOCATION_MODES.find((m) => m.key === d.mode)?.label} onChange={(l) => upd({ mode: LOCATION_MODES.find((m) => m.label === l)?.key ?? d.mode })} />
            {d.mode === 'venue' ? (
              <>
                <TextField label="Address" value={d.addr} onChangeText={(addr) => upd({ addr })} placeholder="Street, suburb, state" />
                <TextField label="Directions or parking (optional)" value={d.park} onChangeText={(park) => upd({ park })} placeholder="e.g. Free parking behind the shop" />
              </>
            ) : (
              <>
                <TextField label="Base suburb" value={d.base} onChangeText={(base) => upd({ base })} placeholder="e.g. Belconnen" />
                {choiceGroup('travel')}
                {choiceGroup('fee')}
              </>
            )}
            {saveBtn}
          </>
        ) : null}

        {view === 'hours' ? (
          <>
            <AppText variant="body" color="inkMuted" lineHeight={20}>
              Customers can only book inside these hours. Add a second time range for split hours, like closing for lunch.
            </AppText>
            {WEEKDAYS.map((day, i) => {
              const r = hrs[i] ?? [];
              const open = r.length > 0;
              return (
                <Card key={day} padding={spacing.md} gap={spacing.ml} style={styles.day}>
                  <SwitchRow label={day} sub={open ? undefined : 'Closed'} value={open} onChange={() => setDay(i, open ? null : [[9, 17]])} last style={styles.dayHead} />
                  {r.map((x, j) => (
                    <View key={`${x[0]}-${j}`} style={styles.rangeRow}>
                      <Tap
                        onPress={() => {
                          setREdit({ i, j });
                          setRo(x[0]);
                          setRc(x[1]);
                          setSheet('range');
                        }}
                        accessibilityLabel={`${day}, ${fmtClock(x[0])} to ${fmtClock(x[1])}. Edit`}
                        style={styles.range}
                      >
                        <AppText variant="body" weight="semibold">{`${fmtClock(x[0])} – ${fmtClock(x[1])}`}</AppText>
                      </Tap>
                      {r.length > 1 ? (
                        <IconButton icon="close" tone="muted" size={size.input - spacing.sm} iconSize={size.iconSm} accessibilityLabel={`Remove ${fmtClock(x[0])} – ${fmtClock(x[1])}`} onPress={() => setDay(i, r.filter((_, k) => k !== j))} />
                      ) : null}
                    </View>
                  ))}
                  {open && r.length < 2 ? (
                    <Tap
                      onPress={() => {
                        const last = r[r.length - 1];
                        setDay(i, [...r, [Math.min(last[1] + 1, 20), Math.min(last[1] + 4, 22)]]);
                      }}
                      style={styles.link}
                    >
                      <AppText variant="body" weight="semibold" color="link">
                        + Add time range (split hours)
                      </AppText>
                    </Tap>
                  ) : null}
                </Card>
              );
            })}
            <Button
              label={copied ? 'Copied Tuesday to Wed–Fri ✓' : 'Copy Tuesday’s hours to Wed–Fri'}
              variant="outline"
              size="md"
              block
              onPress={() => {
                setHrs(hrs.map((h, k) => ([2, 3, 4].includes(k) ? (hrs[1] ?? []).map((x) => [x[0], x[1]] as [number, number]) : h)));
                setCopied(true);
              }}
            />
            <GroupLabel style={styles.section}>Special days & holidays</GroupLabel>
            <Card padding={spacing.none} style={styles.listCard}>
              {specials.map(([date, what]) => (
                <View key={date} style={styles.special}>
                  <View style={styles.flex}>
                    <AppText variant="rowTitle">{fmtIso(date)}</AppText>
                    <AppText variant="bodySm" color="inkMuted">
                      {what}
                    </AppText>
                  </View>
                  <IconButton icon="close" tone="muted" size={size.chipMd} iconSize={size.iconSm} accessibilityLabel={`Remove ${fmtIso(date)}`} onPress={() => setSpecials(specials.filter(([x]) => x !== date))} />
                </View>
              ))}
              <Tap onPress={() => setSheet('spec')} style={styles.addSpecial}>
                <AppText variant="body" weight="semibold" color="link">
                  + Add a special day
                </AppText>
              </Tap>
            </Card>
            {saveBtn}
          </>
        ) : null}

        {view === 'model' ? (
          <>
            <AppText variant="body" color="inkMuted" lineHeight={20}>
              You can switch any time. Your page, photos, reviews and deals stay the same.
            </AppText>
            <View accessibilityRole="radiogroup" style={styles.models}>
              {BOOKING_MODELS.map((m) => {
                const on = model === m.key;
                return (
                  <Tap key={m.key} accessibilityRole="radio" accessibilityState={{ checked: on }} onPress={() => setModel(m.key)} style={[styles.model, on && styles.modelOn]}>
                    <View style={styles.flex}>
                      <AppText variant="rowTitleLg" weight="bold">
                        {m.title}
                      </AppText>
                      <AppText variant="bodySm" color="inkMuted">
                        {m.sub}
                      </AppText>
                      <AppText variant="caption" weight="semibold" color="link">
                        {m.price}
                      </AppText>
                    </View>
                    <Radio selected={on} />
                  </Tap>
                );
              })}
            </View>
            {model === 'listed' ? <TextField label="Website or booking link" value={d.web} onChangeText={(web) => upd({ web })} placeholder="yourbusiness.com.au" keyboardType="url" autoCapitalize="none" /> : null}
            <Button
              label="Save changes"
              size="md"
              block
              style={styles.save}
              onPress={() => {
                update.mutate({ booking_model: model });
                save();
              }}
            />
          </>
        ) : null}

        {view === 'rules' ? (
          <>
            {choiceGroup('lead')}
            {choiceGroup('ahead')}
            {choiceGroup('slot')}
            {switches(RULE_SWITCHES)}
            {saveBtn}
          </>
        ) : null}

        {view === 'policy' ? (
          <>
            {choiceGroup('cx')}
            {choiceGroup('cxfee')}
            {choiceGroup('ns')}
            <TextField label="Policy shown to customers" multiline value={policyText} onChangeText={setPolicy} />
            {saveBtn}
          </>
        ) : null}

        {view === 'pause' ? (
          <>
            <View accessibilityRole="summary" style={[styles.pauseBox, { backgroundColor: paused ? colors.warningSoft : colors.successSoft }]}>
              <AppText variant="rowTitle" weight="bold">
                {paused ? 'Bookings are paused' : 'You’re taking bookings'}
              </AppText>
              <AppText variant="bodySm" color="inkSoft">
                {paused ? `${pauseText(paused)}. Customers can still see your page.` : 'Pause for a day, a holiday or until you’re ready. Existing bookings stay.'}
              </AppText>
            </View>
            {paused ? (
              <Button label="Resume bookings now" size="md" block loading={update.isPending} onPress={() => update.mutate({ pause: null })} />
            ) : (
              <>
                <ChipGroup label="Pause for" options={pauseOpts.map((p) => p.short)} value={pauseOpts.find((p) => p.key === pDraft.kind)?.short} onChange={(l) => setPDraft({ ...pDraft, kind: pauseOpts.find((p) => p.short === l)?.key ?? pDraft.kind })} />
                {pDraft.kind === 'custom' ? <DateRangeFields from={pDraft.from} to={pDraft.to} onChange={(from, to) => setPDraft({ ...pDraft, from, to })} /> : null}
                <Button label="Pause bookings" size="md" block loading={update.isPending} onPress={() => update.mutate({ pause: pausePatch(pDraft) })} />
              </>
            )}
          </>
        ) : null}

        {view === 'payouts' ? (
          <>
            <Card padding={spacing.x2} gap={spacing.xs}>
              <AppText variant="bodySm" color="inkMuted">
                Paid into
              </AppText>
              <AppText variant="rowTitleLg" weight="bold">
                {PAYOUT_ACCOUNT.bank}
              </AppText>
              <AppText variant="bodySm" color="inkMuted">
                {PAYOUT_ACCOUNT.holder}
              </AppText>
            </Card>
            {choiceGroup('pay')}
            {switches(TAX_SWITCHES)}
            <Button label="View payout history" variant="outline" size="ml" block onPress={() => router.push('/biz/earnings')} />
            {saveBtn}
          </>
        ) : null}

        {view === 'notif' ? (
          <>
            {switches(NOTIF_SWITCHES)}
            {saveBtn}
          </>
        ) : null}
      </ScrollView>

      <Sheet
        visible={sheet === 'range' && !!rEdit}
        onClose={close}
        title={rEdit ? `${WEEKDAYS[rEdit.i]}${rr.length > 1 ? ` · range ${rEdit.j + 1}` : ''}` : ''}
        footer={
          <SheetButtons
            onCancel={close}
            label="Save"
            onPress={() => {
              if (!rEdit) return;
              const next = rr.map((x, k): [number, number] => (k === rEdit.j ? [ro, rc] : x)).sort((a, b) => a[0] - b[0]);
              setDay(rEdit.i, next);
              close();
            }}
          />
        }
      >
        <ChipGroup label="Opens" options={OPEN_RANGE_HOURS.slice(0, -1).filter((h) => h >= lo && h < hi).map(fmtClock)} value={fmtClock(ro)} onChange={(l) => pickHour(l, (h) => { setRo(h); setRc(Math.min(Math.max(rc, h + 1), hi)); })} />
        <ChipGroup label="Closes" options={OPEN_RANGE_HOURS.filter((h) => h > ro && h <= hi).map(fmtClock)} value={fmtClock(rc)} onChange={(l) => pickHour(l, setRc)} />
      </Sheet>

      <Sheet
        visible={sheet === 'spec'}
        onClose={close}
        title="Add a special day"
        footer={
          <SheetButtons
            onCancel={close}
            label="Add"
            onPress={() => {
              setSpecials([...specials.filter(([x]) => x !== spDate), [spDate, spKind] as [string, string]].sort((a, b) => (a[0] < b[0] ? -1 : 1)));
              close();
            }}
          />
        }
      >
        <DateField label="Date" value={spDate} onChange={setSpDate} />
        <ChipGroup label="That day" options={SPECIAL_KINDS} value={spKind} onChange={setSpKind} />
      </Sheet>

      <OptionSheet
        visible={sheet === 'photo'}
        onClose={close}
        title={`Photo ${(pCur ?? 0) + 1}`}
        options={[
          {
            label: 'Set as cover photo',
            icon: 'star',
            onPress: () => {
              if (pCur === null) return;
              setPhotos([photos[pCur], ...photos.filter((_, i) => i !== pCur)]);
              close();
            },
          },
          {
            label: 'Remove photo',
            icon: 'trash',
            onPress: () => {
              setPhotos(photos.filter((_, i) => i !== pCur));
              close();
            },
          },
        ]}
      />

      <ConfirmSheet
        visible={sheet === 'close'}
        onClose={close}
        title="Close this business?"
        message={CLOSE_BIZ_TEXT}
        cancelLabel="Keep business"
        confirmLabel="Close business"
        onConfirm={() => {
          close();
          set({ account: 'personal' });
          router.replace('/profile');
        }}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, minWidth: 0, gap: spacing.xxs },
  body: { padding: gutter, paddingTop: spacing.x2, paddingBottom: spacing.x9, gap: spacing.md },
  saved: { borderRadius: radius.x2, backgroundColor: colors.successSoft, paddingVertical: spacing.ml, paddingHorizontal: spacing.lg },
  group: { gap: spacing.sm, marginTop: spacing.sm },
  listCard: { paddingHorizontal: spacing.x2 },
  save: { marginTop: spacing.xs },
  section: { marginTop: spacing.sm },
  photos: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md },
  photo: { width: `${100 / PHOTO_COLS - 3}%`, flexGrow: 1, aspectRatio: 1, borderRadius: radius.x2, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  addPhoto: { backgroundColor: colors.surface, borderWidth: size.border, borderColor: colors.borderDashed, borderStyle: 'dashed', gap: spacing.xs },
  cover: { position: 'absolute', left: spacing.sm, top: spacing.sm, paddingHorizontal: spacing.sm, height: size.iconLg, borderRadius: size.iconLg / 2, backgroundColor: colors.surface, justifyContent: 'center' },
  logoRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  logo: { width: LOGO, height: LOGO, borderRadius: radius.x4, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  day: { paddingHorizontal: spacing.lg },
  dayHead: { paddingVertical: spacing.none, minHeight: 0 },
  rangeRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  range: { flex: 1, height: size.input - spacing.sm, borderRadius: radius.xl, borderWidth: size.border, borderColor: colors.border, backgroundColor: colors.surfaceSoft, alignItems: 'center', justifyContent: 'center' },
  link: { alignSelf: 'flex-start', minHeight: size.chipSm, justifyContent: 'center' },
  special: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, minHeight: size.buttonLg, borderBottomWidth: size.hairline, borderBottomColor: colors.hairline },
  addSpecial: { minHeight: size.buttonLg - spacing.xs, justifyContent: 'center' },
  models: { gap: spacing.md },
  model: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.md, padding: spacing.lg, borderRadius: radius.x4, backgroundColor: colors.surface, borderWidth: size.borderBold, borderColor: colors.border },
  modelOn: { borderColor: colors.primary },
  pauseBox: { borderRadius: radius.x3, paddingVertical: spacing.lg, paddingHorizontal: spacing.lg, gap: spacing.xs },
});
