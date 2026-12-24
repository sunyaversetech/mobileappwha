import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useBiz, useBizHours, useBizPayouts, useBizUpdate, useCloseBiz, useOpenPayouts, useSaveHours, useSavePhotos, useSetLogo } from '@/api/hooks/useBiz';
import type { ApiHours } from '@/api/services/businesses';
import type { BusinessDetail, BusinessPatch, PayoutSchedule } from '@/api/services/biz';
import { AddressPicker } from '@/components/common/AddressPicker';
import { ChipGroup } from '@/components/common/ChipGroup';
import { DateRangeFields } from '@/components/common/DateField';
import { OptionSheet } from '@/components/common/DetailSheets';
import { combineQueries, LoadScreen } from '@/components/common/LoadState';
import { AppImage, AppText, Button, Card, ConfirmSheet, GroupLabel, Header, Icon, KeyboardScrollView, MenuRow, Radio, Screen, Sheet, SheetButtons, SwitchRow, Tap, TextField } from '@/components/ui';
import { pauseActive, pauseDraft, pauseOptions, pausePatch, pauseText } from '@/data/biz';
import {
  BIZ_NOTICES,
  BIZ_NOTICES_NOTE,
  BOOKING_MODELS,
  CLOSE_BIZ_TEXT,
  DEFAULT_DAY,
  LOCATION_MODES,
  MAX_CATEGORIES,
  OPEN_RANGE_HOURS,
  PHOTO_KINDS,
  RULE_SWITCHES,
  SETTING_CHOICES,
  SETTINGS_LINKS,
  SETTINGS_TITLES,
  TAX_SWITCHES,
  WEEKDAYS,
  categoryOptions,
  changedOnly,
  choiceLabel,
  choiceOptions,
  choiceValue,
  choicesOf,
  detailsOf,
  detailsPatch,
  fmtClock,
  hoursBody,
  hoursOf,
  hoursSummary,
  isSettingsView,
  locationPatch,
  payoutBank,
  policyPatch,
  policyText,
  rulesPatch,
  savedPatch,
  switchesOf,
  travelPatch,
  type BizDetails,
  type ChoiceKey,
  type Choices,
  type DayHours,
  type PhotoKind,
  type SettingSwitch,
  type SettingsView,
  type Switches,
  type WeekHours,
} from '@/data/bizSettings';
import { abnProblem, isValidAbn } from '@/lib/abn';
import { savedPlace } from '@/lib/places';
import { usePickImage } from '@/lib/pickImage';
import { initials, plural } from '@/lib/text';
import { useApp, type BizPause } from '@/store/AppStore';
import { colors, gutter, radius, size, spacing, type IconName } from '@/theme';

type HubItem = { key: string; label: string; sub: string; icon: IconName; warn?: boolean; onPress: () => void };

const LOGO = 64;
const PHOTO_COLS = 3;
const PHOTO_GAP = spacing.md;

/** Business settings: a hub of grouped rows, each opening its own page (BizSettings). */
export default function BizSettings() {
  const { business, query, role } = useBiz();
  const manage = role === 'owner' || role === 'admin';
  const hours = useBizHours(manage);
  if (!business || (manage && hours.data === undefined)) return <LoadScreen query={manage ? combineQueries(query, hours) : query} title="Settings" />;
  return <SettingsBody business={business} hours={hours.data ?? null} />;
}

function SettingsBody({ business: b, hours }: { business: BusinessDetail; hours: ApiHours | null }) {
  const params = useLocalSearchParams<{ view?: string }>();
  const { set } = useApp();
  const { summary, role, tz } = useBiz();
  const owner = role === 'owner';
  const manage = owner || role === 'admin';
  const paused = pauseActive(b.pause) ? b.pause : null;
  const [pauseOpts] = useState(() => pauseOptions());

  const [view, setView] = useState<SettingsView>(isSettingsView(params.view) ? params.view : 'hub');
  const [seenView, setSeenView] = useState(params.view);
  if (params.view !== seenView) {
    setSeenView(params.view);
    if (isSettingsView(params.view)) setView(params.view);
  }

  const [saved, setSaved] = useState(false);
  // The page doesn't scroll while a finger is on the map.
  const [onMap, setOnMap] = useState(false);
  const [d, setD] = useState<BizDetails>(() => detailsOf(b));
  const [wk, setWk] = useState<WeekHours>(() => hoursOf(hours));
  const [model, setModel] = useState(b.booking_model);
  const [ch, setCh] = useState<Choices>(() => choicesOf(b));
  const [sw, setSw] = useState<Switches>(() => switchesOf(b));
  const [policy, setPolicy] = useState<string | null>(b.cancellation_policy?.text || null);
  const [copied, setCopied] = useState(false);
  const [sheet, setSheet] = useState<'range' | 'photo' | 'close' | null>(null);
  const [rDay, setRDay] = useState<number | null>(null);
  const [ro, setRo] = useState(DEFAULT_DAY[0]);
  const [rc, setRc] = useState(DEFAULT_DAY[1]);
  const [pCur, setPCur] = useState<{ kind: PhotoKind; i: number } | null>(null);
  const [pDraft, setPDraft] = useState<BizPause>(() => pauseDraft());

  const done = () => {
    setView('hub');
    setSaved(true);
  };
  const update = useBizUpdate();
  const saveHours = useSaveHours();
  const photos = useSavePhotos();
  const logo = useSetLogo();
  const payouts = useBizPayouts(manage && b.booking_model === 'book');
  const pay = payouts.data?.payouts;
  const stripe = useOpenPayouts(!!pay?.details_submitted);
  const closeBiz = useCloseBiz(() => {
    set({ account: 'personal' });
    router.replace('/profile');
  });

  /** Sends only what changed on this page, then back to the hub. */
  const savePatch = (patch: BusinessPatch) => {
    const p = changedOnly(patch, savedPatch(b));
    if (!Object.keys(p).length) return done();
    update.mutate(p, { onSuccess: done });
  };
  /** Every page opens on what's saved now. */
  const go = (v: SettingsView) => () => {
    setD(detailsOf(b));
    setWk(hoursOf(hours));
    setModel(b.booking_model);
    setCh(choicesOf(b));
    setSw(switchesOf(b));
    setPolicy(b.cancellation_policy?.text || null);
    setCopied(false);
    setSaved(false);
    setView(v);
  };
  const close = () => setSheet(null);
  const setDay = (i: number, val: DayHours) => setWk({ ...wk, days: wk.days.map((h, k) => (k === i ? val : h)) });
  const upd = (p: Partial<BizDetails>) => setD({ ...d, ...p });
  const toggleCat = (c: string) => {
    if (d.cats.includes(c)) {
      if (d.cats.length > 1) upd({ cats: d.cats.filter((x) => x !== c) });
    } else if (d.cats.length < MAX_CATEGORIES) upd({ cats: [...d.cats, c] });
  };

  const book = model === 'book';
  const c0 = choicesOf(b);
  const bank = payoutBank(pay);
  const where = b.mode === 'venue' ? b.address || 'Add your address' : `Mobile · based in ${b.base_city ?? b.city ?? '—'}`;
  const hub: { title: string; items: HubItem[] }[] = [
    {
      title: 'Business',
      items: manage
        ? [
            { key: 'details', label: 'Business details', sub: [b.name, b.phone].filter(Boolean).join(' · '), icon: 'home', onPress: go('details') },
            { key: 'photos', label: 'Photos & portfolio', sub: `${plural(b.photos.length, 'photo')} · ${b.portfolio.length} in portfolio`, icon: 'camera', onPress: go('photos') },
            { key: 'location', label: 'Location', sub: where, icon: 'mapPin', onPress: go('location') },
            { key: 'hours', label: 'Opening hours', sub: hours ? hoursSummary(hoursOf(hours)) : 'Not set yet', icon: 'clockCircle', onPress: go('hours') },
          ]
        : [],
    },
    {
      title: 'Bookings',
      items: manage
        ? [
            { key: 'model', label: 'How customers book', sub: b.booking_model === 'book' ? 'Bookings and payments in WHA' : 'List only · link to your website', icon: 'calendar', onPress: go('model') },
            ...(b.booking_model === 'book'
              ? ([
                  { key: 'rules', label: 'Booking rules', sub: `${choiceLabel('lead', c0.lead)} notice · ${choiceLabel('ahead', c0.ahead)} ahead`, icon: 'checkSquare', onPress: go('rules') },
                  { key: 'policy', label: 'Cancellation policy', sub: `Free up to ${choiceLabel('cx', c0.cx)} before`, icon: 'close', onPress: go('policy') },
                  { key: 'pause', label: 'Pause bookings', sub: paused ? `Paused · ${pauseText(paused, tz)}` : 'Taking bookings', icon: 'pause', warn: !!paused, onPress: go('pause') },
                ] as HubItem[])
              : []),
          ]
        : [],
    },
    {
      title: 'Money & team',
      items: [
        ...(manage && b.booking_model === 'book' ? [{ key: 'payouts', label: 'Payouts & tax', sub: `${bank.short} · ${choiceLabel('pay', c0.pay)}`, icon: 'cash' as const, onPress: go('payouts') }] : []),
        { key: 'team', ...SETTINGS_LINKS.team, onPress: () => router.push(SETTINGS_LINKS.team.href) },
        { key: 'notif', label: 'Notifications', sub: 'Bookings, reviews and deals', icon: 'bell', onPress: go('notif') },
        { key: 'help', ...SETTINGS_LINKS.help, onPress: () => router.push(SETTINGS_LINKS.help.href) },
      ],
    },
  ];

  const choiceGroup = (k: ChoiceKey) => {
    const c = SETTING_CHOICES[k];
    return (
      <ChipGroup key={k} label={c.label} hint={'hint' in c ? c.hint : undefined} options={choiceOptions(k, ch[k])} value={choiceLabel(k, ch[k])} onChange={(l) => setCh({ ...ch, [k]: choiceValue(k, l, ch[k]) })} />
    );
  };
  const switches = (list: SettingSwitch[]) => (
    <Card padding={spacing.none} style={styles.listCard}>
      {list.map((w, i) => (
        <SwitchRow key={w.key} label={w.label} sub={w.sub} value={sw[w.key]} onChange={(v) => setSw({ ...sw, [w.key]: v })} last={i === list.length - 1} />
      ))}
    </Card>
  );
  const saveBtn = (onPress: () => void, ok = true) => <Button label="Save changes" size="md" block disabled={!ok} loading={update.isPending || saveHours.isPending} onPress={onPress} style={styles.save} />;

  const shownPolicy = policy ?? policyText(ch);
  const rr = rDay !== null ? wk.days[rDay] : null;
  const pickHour = (label: string, apply: (h: number) => void) => {
    const h = OPEN_RANGE_HOURS.find((x) => fmtClock(x) === label);
    if (h !== undefined) apply(h);
  };

  const urlsOf = (kind: PhotoKind) => (kind === 'photos' ? b.photos : b.portfolio);
  const { picking, pick } = usePickImage();
  const [pickingFor, setPickingFor] = useState<PhotoKind | 'logo' | null>(null);
  const addPhoto = async (kind: PhotoKind) => {
    setPickingFor(kind);
    const img = await pick();
    if (img) photos.mutate({ kind, kept: urlsOf(kind), added: [img] });
  };
  const changeLogo = async () => {
    setPickingFor('logo');
    const img = await pick({ square: true });
    if (img) logo.mutate(img);
  };
  const photoAt = pCur ? urlsOf(pCur.kind)[pCur.i] : undefined;

  return (
    <Screen background={colors.surfaceSoft}>
      <Header title={SETTINGS_TITLES[view]} onBack={view === 'hub' ? undefined : () => setView('hub')} />
      <KeyboardScrollView showsVerticalScrollIndicator={false} scrollEnabled={!onMap} contentContainerStyle={styles.body}>
        {view === 'hub' ? (
          <>
            {saved ? (
              <View accessibilityRole="alert" style={styles.saved}>
                <AppText variant="body" weight="semibold" color="successStrong">
                  Changes saved
                </AppText>
              </View>
            ) : null}
            {hub
              .filter((g) => g.items.length)
              .map((g) => (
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
            {owner ? <Button label="Close this business" variant="outline" size="md" block style={styles.save} onPress={() => setSheet('close')} /> : null}
          </>
        ) : null}

        {view === 'details' ? (
          <>
            <TextField label="Business name" value={d.name} onChangeText={(name) => upd({ name })} placeholder="Business name" maxLength={80} />
            <TextField label="About" multiline value={d.about} onChangeText={(about) => upd({ about })} placeholder="Tell customers what makes you great" maxLength={1000} />
            <TextField label="Phone" value={d.phone} onChangeText={(phone) => upd({ phone })} placeholder="02 6123 4567" keyboardType="phone-pad" maxLength={30} />
            <TextField label="Email" value={d.email} onChangeText={(email) => upd({ email })} placeholder="hello@business.com.au" keyboardType="email-address" autoCapitalize="none" />
            <TextField label="Website" value={d.web} onChangeText={(web) => upd({ web })} placeholder="yourbusiness.com.au" keyboardType="url" autoCapitalize="none" />
            <TextField label="Instagram" value={d.ig} onChangeText={(ig) => upd({ ig })} placeholder="@yourbusiness" autoCapitalize="none" maxLength={60} />
            {b.abn !== undefined ? <TextField label="ABN" value={d.abn} onChangeText={(abn) => upd({ abn })} placeholder="11 digits" keyboardType="number-pad" error={abnProblem(d.abn) ?? undefined} /> : null}
            <ChipGroup label="Categories" hint={`Pick up to ${MAX_CATEGORIES}`} options={categoryOptions(b.categories)} multi={d.cats} onChange={toggleCat} />
            {saveBtn(() => savePatch(detailsPatch(d)), d.name.trim().length >= 2 && d.cats.length > 0 && (!d.abn.trim() || isValidAbn(d.abn)))}
          </>
        ) : null}

        {view === 'photos' ? (
          <>
            {PHOTO_KINDS.map((p, k) => (
              <View key={p.kind} style={[styles.photoGroup, k > 0 && styles.section]}>
                {k > 0 ? <GroupLabel>{p.title}</GroupLabel> : null}
                <AppText variant="body" color="inkMuted" lineHeight={20}>
                  {p.note}
                </AppText>
                <PhotoGrid
                  urls={urlsOf(p.kind)}
                  cover={p.kind === 'photos'}
                  max={p.max}
                  busy={(picking && pickingFor === p.kind) || (photos.isPending && photos.variables?.kind === p.kind)}
                  onAdd={() => void addPhoto(p.kind)}
                  onOpen={(i) => {
                    setPCur({ kind: p.kind, i });
                    setSheet('photo');
                  }}
                />
              </View>
            ))}
            <GroupLabel style={styles.section}>Logo</GroupLabel>
            <View style={styles.logoRow}>
              {summary?.image ? (
                <View style={styles.logo}>
                  <AppImage source={summary.image} />
                </View>
              ) : (
                <View style={styles.logo}>
                  <AppText variant="title" color="inkOnDark">
                    {initials(b.name)}
                  </AppText>
                </View>
              )}
              <Button label="Change logo" variant="outline" size="sm" loading={(picking && pickingFor === 'logo') || logo.isPending} onPress={() => void changeLogo()} />
            </View>
          </>
        ) : null}

        {view === 'location' ? (
          <>
            <ChipGroup label="Where customers find you" options={LOCATION_MODES.map((m) => m.label)} value={LOCATION_MODES.find((m) => m.key === d.mode)?.label} onChange={(l) => upd({ mode: LOCATION_MODES.find((m) => m.label === l)?.key ?? d.mode })} />
            {d.mode === 'venue' ? (
              <>
                <AddressPicker
                  label="Address"
                  value={savedPlace(d.addr, d.pin)}
                  defaultText={d.addr}
                  onChange={(p) => upd({ addr: p?.label ?? '', pin: p && { lat: p.lat, lng: p.lng } })}
                  onMapTouch={setOnMap}
                />
                <TextField label="Directions or parking (optional)" value={d.park} onChangeText={(park) => upd({ park })} placeholder="e.g. Free parking behind the shop" maxLength={200} />
              </>
            ) : (
              <>
                <TextField label="Base suburb" value={d.base} onChangeText={(base) => upd({ base })} placeholder="e.g. Belconnen" maxLength={60} />
                {choiceGroup('travel')}
                {choiceGroup('fee')}
              </>
            )}
            {saveBtn(() => savePatch({ ...locationPatch(d), ...(d.mode === 'mobile' ? travelPatch(ch) : {}) }), d.mode === 'venue' ? !!savedPlace(d.addr, d.pin) : !!d.base.trim())}
          </>
        ) : null}

        {view === 'hours' ? (
          <>
            <AppText variant="body" color="inkMuted" lineHeight={20}>
              Customers can only book inside these hours.
            </AppText>
            <Card padding={spacing.none} style={styles.listCard}>
              <SwitchRow label="Open 24 hours, every day" value={wk.allDay} onChange={(allDay) => setWk({ ...wk, allDay })} last />
            </Card>
            {wk.allDay
              ? null
              : WEEKDAYS.map((day, i) => {
                  const r = wk.days[i];
                  return (
                    <Card key={day} padding={spacing.md} gap={spacing.ml} style={styles.day}>
                      <SwitchRow label={day} sub={r ? undefined : 'Closed'} value={!!r} onChange={() => setDay(i, r ? null : DEFAULT_DAY)} last style={styles.dayHead} />
                      {r ? (
                        <Tap
                          onPress={() => {
                            setRDay(i);
                            setRo(r[0]);
                            setRc(r[1]);
                            setSheet('range');
                          }}
                          accessibilityLabel={`${day}, ${fmtClock(r[0])} to ${fmtClock(r[1])}. Edit`}
                          style={styles.range}
                        >
                          <AppText variant="body" weight="semibold">{`${fmtClock(r[0])} – ${fmtClock(r[1])}`}</AppText>
                        </Tap>
                      ) : null}
                    </Card>
                  );
                })}
            {wk.allDay ? null : (
              <Button
                label={copied ? 'Copied Tuesday to Wed–Fri ✓' : 'Copy Tuesday’s hours to Wed–Fri'}
                variant="outline"
                size="md"
                block
                onPress={() => {
                  setWk({ ...wk, days: wk.days.map((h, k) => ([2, 3, 4].includes(k) ? wk.days[1] : h)) });
                  setCopied(true);
                }}
              />
            )}
            {saveBtn(() => saveHours.mutate(hoursBody(wk), { onSuccess: done }))}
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
            {book ? null : <TextField label="Website or booking link" value={d.link} onChangeText={(link) => upd({ link })} placeholder="yourbusiness.com.au/book" keyboardType="url" autoCapitalize="none" />}
            {saveBtn(() => savePatch({ booking_model: model, ...(book ? {} : { booking_link: d.link.trim() }) }))}
          </>
        ) : null}

        {view === 'rules' ? (
          <>
            {choiceGroup('lead')}
            {choiceGroup('ahead')}
            {choiceGroup('slot')}
            {switches(RULE_SWITCHES)}
            {saveBtn(() => savePatch(rulesPatch(ch, sw)))}
          </>
        ) : null}

        {view === 'policy' ? (
          <>
            {choiceGroup('cx')}
            {choiceGroup('cxfee')}
            {choiceGroup('ns')}
            <TextField label="Policy shown to customers" multiline value={shownPolicy} onChangeText={setPolicy} maxLength={1000} />
            {saveBtn(() => savePatch(policyPatch(ch, shownPolicy)), !!shownPolicy.trim())}
          </>
        ) : null}

        {view === 'pause' ? (
          <>
            <View accessibilityRole="summary" style={[styles.pauseBox, { backgroundColor: paused ? colors.warningSoft : colors.successSoft }]}>
              <AppText variant="rowTitle" weight="bold">
                {paused ? 'Bookings are paused' : 'You’re taking bookings'}
              </AppText>
              <AppText variant="bodySm" color="inkSoft">
                {paused ? `${pauseText(paused, tz)}. Customers can still see your page.` : 'Pause for a day, a holiday or until you’re ready. Existing bookings stay.'}
              </AppText>
            </View>
            {paused ? (
              <Button label="Resume bookings now" size="md" block loading={update.isPending} onPress={() => update.mutate({ pause: null })} />
            ) : (
              <>
                <ChipGroup label="Pause for" options={pauseOpts.map((p) => p.short)} value={pauseOpts.find((p) => p.key === pDraft.kind)?.short} onChange={(l) => setPDraft({ ...pDraft, kind: pauseOpts.find((p) => p.short === l)?.key ?? pDraft.kind })} />
                {pDraft.kind === 'custom' ? <DateRangeFields from={pDraft.from} to={pDraft.to} onChange={(from, to) => setPDraft({ ...pDraft, from, to })} /> : null}
                <Button label="Pause bookings" size="md" block loading={update.isPending} onPress={() => update.mutate({ pause: pausePatch(pDraft, tz) })} />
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
                {payouts.isPending ? '…' : bank.bank}
              </AppText>
              <AppText variant="bodySm" color="inkMuted">
                Stripe, our payment provider, keeps your bank details.
              </AppText>
            </Card>
            {owner ? <Button label={pay?.details_submitted ? 'Change bank details in Stripe' : 'Set up payouts with Stripe'} variant="outline" size="ml" block loading={stripe.isPending} onPress={() => stripe.mutate()} /> : null}
            {owner ? choiceGroup('pay') : null}
            {switches(TAX_SWITCHES)}
            <Button label="View payout history" variant="outline" size="ml" block onPress={() => router.push('/biz/earnings')} />
            {saveBtn(() => savePatch({ gst_registered: sw.gst_registered, ...(owner ? { payout_schedule: ch.pay as PayoutSchedule } : {}) }))}
          </>
        ) : null}

        {view === 'notif' ? (
          <>
            <Card padding={spacing.none} style={styles.listCard}>
              {BIZ_NOTICES.map((n, i) => (
                <MenuRow key={n.label} label={n.label} sub={n.sub} icon={n.icon} last={i === BIZ_NOTICES.length - 1} />
              ))}
            </Card>
            <AppText variant="bodySm" color="inkMuted" lineHeight={19}>
              {BIZ_NOTICES_NOTE}
            </AppText>
            <Card padding={spacing.none} style={styles.listCard}>
              <MenuRow label={SETTINGS_LINKS.personal.label} sub={SETTINGS_LINKS.personal.sub} icon={SETTINGS_LINKS.personal.icon} last onPress={() => router.push(SETTINGS_LINKS.personal.href)} />
            </Card>
          </>
        ) : null}
      </KeyboardScrollView>

      <Sheet
        visible={sheet === 'range' && rr !== null}
        onClose={close}
        title={rDay !== null ? WEEKDAYS[rDay] : ''}
        footer={
          <SheetButtons
            onCancel={close}
            label="Save"
            onPress={() => {
              if (rDay !== null) setDay(rDay, [ro, rc]);
              close();
            }}
          />
        }
      >
        <ChipGroup label="Opens" options={OPEN_RANGE_HOURS.slice(0, -1).map(fmtClock)} value={fmtClock(ro)} onChange={(l) => pickHour(l, (h) => { setRo(h); setRc(Math.max(rc, h + 1)); })} />
        <ChipGroup label="Closes" options={OPEN_RANGE_HOURS.filter((h) => h > ro).map(fmtClock)} value={fmtClock(rc)} onChange={(l) => pickHour(l, setRc)} />
      </Sheet>

      <OptionSheet
        visible={sheet === 'photo' && !!photoAt}
        onClose={close}
        title={pCur ? `${pCur.kind === 'photos' ? 'Photo' : 'Portfolio photo'} ${pCur.i + 1}` : ''}
        options={[
          ...(pCur?.kind === 'photos' && pCur.i > 0
            ? [
                {
                  label: 'Set as cover photo',
                  icon: 'star' as const,
                  onPress: () => {
                    if (!pCur || !photoAt) return;
                    photos.mutate({ kind: pCur.kind, kept: [photoAt, ...b.photos.filter((u) => u !== photoAt)], added: [] });
                    close();
                  },
                },
              ]
            : []),
          {
            label: 'Remove photo',
            icon: 'trash',
            onPress: () => {
              if (!pCur || !photoAt) return;
              photos.mutate({ kind: pCur.kind, kept: urlsOf(pCur.kind).filter((u) => u !== photoAt), added: [] });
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
          closeBiz.mutate();
        }}
      />
    </Screen>
  );
}

/** A grid of a business's photos with an Add tile; the first can be marked as the cover. */
function PhotoGrid({ urls, cover, max, busy, onAdd, onOpen }: { urls: string[]; cover: boolean; max: number; busy: boolean; onAdd: () => void; onOpen: (i: number) => void }) {
  // Exact tile sizes from the grid's own width: a % width with aspectRatio lays out wrongly in a wrapping row.
  const [w, setW] = useState(0);
  const tile = { width: Math.floor((w - PHOTO_GAP * (PHOTO_COLS - 1)) / PHOTO_COLS), height: Math.floor((w - PHOTO_GAP * (PHOTO_COLS - 1)) / PHOTO_COLS) };
  return (
    <View style={styles.photos} onLayout={(e) => setW(e.nativeEvent.layout.width)}>
      {urls.map((u, i) => (
        <Tap key={u} disabled={busy} onPress={() => onOpen(i)} accessibilityLabel={`Photo ${i + 1}${cover && i === 0 ? ', cover' : ''}. Options`} style={[styles.photo, tile]}>
          <AppImage source={u} style={styles.photoImg} />
          {cover && i === 0 ? (
            <View style={styles.cover}>
              <AppText variant="caption" size="eyebrow" weight="bold">
                Cover
              </AppText>
            </View>
          ) : null}
        </Tap>
      ))}
      {urls.length < max ? (
        <Tap disabled={busy} onPress={onAdd} accessibilityLabel="Add photo" style={[styles.photo, tile, styles.addPhoto]}>
          <Icon name="plus" size={size.iconMd} color="link" strokeWidth={2.2} />
          <AppText variant="caption" weight="semibold" color="link">
            {busy ? 'Saving…' : 'Add'}
          </AppText>
        </Tap>
      ) : null}
    </View>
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
  photoGroup: { gap: spacing.md },
  photos: { flexDirection: 'row', flexWrap: 'wrap', gap: PHOTO_GAP },
  photo: { borderRadius: radius.x2, overflow: 'hidden', alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surfaceMuted },
  photoImg: { width: '100%', height: '100%' },
  addPhoto: { backgroundColor: colors.surface, borderWidth: size.border, borderColor: colors.borderDashed, borderStyle: 'dashed', gap: spacing.xs },
  cover: { position: 'absolute', left: spacing.sm, top: spacing.sm, paddingHorizontal: spacing.sm, height: size.iconLg, borderRadius: size.iconLg / 2, backgroundColor: colors.surface, justifyContent: 'center' },
  logoRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  logo: { width: LOGO, height: LOGO, borderRadius: radius.x4, overflow: 'hidden', backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  day: { paddingHorizontal: spacing.lg },
  dayHead: { paddingVertical: spacing.none, minHeight: 0 },
  range: { height: size.input - spacing.sm, borderRadius: radius.xl, borderWidth: size.border, borderColor: colors.border, backgroundColor: colors.surfaceSoft, alignItems: 'center', justifyContent: 'center' },
  models: { gap: spacing.md },
  model: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.md, padding: spacing.lg, borderRadius: radius.x4, backgroundColor: colors.surface, borderWidth: size.borderBold, borderColor: colors.border },
  modelOn: { borderColor: colors.primary },
  pauseBox: { borderRadius: radius.x3, paddingVertical: spacing.lg, paddingHorizontal: spacing.lg, gap: spacing.xs },
});
