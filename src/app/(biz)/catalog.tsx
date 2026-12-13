import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { ChipGroup } from '@/components/common/ChipGroup';
import { Coupon } from '@/components/common/Coupon';
import { DateBadge } from '@/components/common/DateBadge';
import { OptionSheet } from '@/components/common/DetailSheets';
import { NAV_CLEARANCE } from '@/components/navigation/FloatingNav';
import { AppText, Button, Card, Chip, ConfirmSheet, GroupLabel, IconButton, Screen, Sheet, SheetButtons, SwitchRow, TabHeader, Tap, TextField, UnderlineTabs } from '@/components/ui';
import {
  BIZ_TEAM,
  BOOK_TYPES,
  CATALOG_DEALS,
  CATALOG_EVENTS,
  CATALOG_SERVICES,
  CATEGORY_COLORS,
  CLASS_SPOTS,
  PRICE_TYPES,
  SERVICE_ADDONS,
  SERVICE_BUFFERS,
  SERVICE_DURATIONS,
  SERVICE_PAY,
  SERVICE_WHERE,
  fmtDur,
  type CatalogService,
  type PriceType,
} from '@/data/biz';
import { colors, gutter, size, spacing, type IconName } from '@/theme';
import { useBiz } from '@/api/hooks/useBiz';

type Tab = 'Services' | 'Events' | 'Deals';
type MenuKind = 'svc' | 'cat' | 'ev' | 'deal';
type Confirm = { kind: MenuKind; id: string };
type Form = {
  name: string;
  price: string;
  dur: number;
  team: string[];
  g: string;
  desc: string;
  ptype: PriceType;
  buf: number;
  online: boolean;
  deals: boolean;
  newCat: string;
  newCatOn?: boolean;
  btype: string;
  spots: string;
  where: string;
  pay: string;
  adds: string[];
  q: string;
};

const BAR_W = 4;
const BAR_DIM = 0.55;
const UNCATEGORISED = 'Uncategorised';

const CONFIRM: Record<MenuKind, { body: string; cta: string }> = {
  svc: { body: 'It’s removed from your menu straight away. Past bookings stay in your history.', cta: 'Delete' },
  cat: { body: 'The category is removed. Its services move to Uncategorised, so nothing is lost.', cta: 'Delete' },
  ev: { body: 'Ticket holders are refunded automatically and told the event is cancelled.', cta: 'Delete & refund' },
  deal: { body: 'Customers who saved it can’t use it any more. Redeemed deals stay in your reports.', cta: 'Delete' },
};

const blankForm = (g: string, listed: boolean): Form => ({
  name: '',
  price: '',
  dur: 30,
  team: listed ? [] : BIZ_TEAM.slice(),
  g,
  desc: '',
  ptype: 'fixed',
  buf: 0,
  online: !listed,
  deals: true,
  newCat: '',
  btype: BOOK_TYPES[0],
  spots: '8 spots',
  where: SERVICE_WHERE[0],
  pay: SERVICE_PAY[0],
  adds: [],
  q: '',
});

/** Services menu, events and deals the business offers, with add, edit, hide, duplicate and delete (BizListings). */
export default function BizCatalog() {
  const params = useLocalSearchParams<{ tab?: string }>();
  const { mode: bizMode } = useBiz();
  const listed = bizMode === 'listed';
  const data = listed ? 'listed' : 'takes';
  const tabs: Tab[] = listed ? ['Services', 'Deals'] : ['Services', 'Events', 'Deals'];
  const [tab, setTab] = useState<Tab>(params.tab === 'Deals' || params.tab === 'Events' ? params.tab : 'Services');
  const [seenTab, setSeenTab] = useState(params.tab);
  if (params.tab !== seenTab) {
    setSeenTab(params.tab);
    setTab(params.tab === 'Deals' || params.tab === 'Events' ? params.tab : 'Services');
  }

  const [svcs, setSvcs] = useState<CatalogService[]>(() => CATALOG_SERVICES[data]);
  const [cats, setCats] = useState<string[]>(() => [...new Set(CATALOG_SERVICES[data].map((v) => v.g))]);
  const [deals, setDeals] = useState(() => CATALOG_DEALS[data]);
  const [events, setEvents] = useState(CATALOG_EVENTS);
  const [hidden, setHidden] = useState<Record<string, boolean>>({});
  const [paused, setPaused] = useState<Record<string, boolean>>({});
  const [evPaused, setEvPaused] = useState<Record<string, boolean>>({});
  const [q, setQ] = useState('');
  const [catF, setCatF] = useState<string | null>(null);
  const [sheet, setSheet] = useState<'add' | 'menu' | 'conf' | 'cat' | 'svc' | null>(null);
  const [menu, setMenu] = useState<{ kind: MenuKind; id: string } | null>(null);
  const [conf, setConf] = useState<Confirm | null>(null);
  const [catName, setCatName] = useState('');
  const [catMode, setCatMode] = useState<'new' | 'rename'>('new');
  const [edit, setEdit] = useState<string | null>(null);
  const [f, setF] = useState<Form>(() => blankForm(cats[0] ?? '', listed));
  const close = () => setSheet(null);

  const colOf = (g: string) => CATEGORY_COLORS[Math.max(0, cats.indexOf(g)) % CATEGORY_COLORS.length];
  const needle = q.trim().toLowerCase();
  const vis = svcs.filter((v) => (!catF || v.g === catF) && (!needle || v.name.toLowerCase().includes(needle)));
  const groups = [
    ...cats.filter((c) => !catF || c === catF).map((c) => ({ title: c, items: vis.filter((v) => v.g === c) })),
    ...(vis.some((v) => !cats.includes(v.g)) ? [{ title: UNCATEGORISED, items: vis.filter((v) => !cats.includes(v.g)) }] : []),
  ].filter((g) => g.items.length || (!needle && !catF) || catF === g.title);

  const openSvc = (v: CatalogService | null, g?: string) => {
    setEdit(v?.id ?? null);
    setF(
      v
        ? { ...blankForm(v.g, listed), name: v.name, price: String(v.price), dur: v.dur, team: v.team ?? [], desc: v.desc ?? '', ptype: v.ptype ?? 'fixed', buf: v.buf ?? 0, online: v.online !== false, deals: v.deals !== false }
        : blankForm(g ?? catF ?? cats[0] ?? '', listed),
    );
    setTab('Services');
    setSheet('svc');
  };
  const saveSvc = () => {
    if (!f.name.trim()) return;
    let g = f.g;
    if (f.newCatOn && f.newCat.trim()) {
      g = f.newCat.trim();
      if (!cats.includes(g)) setCats([...cats, g]);
    }
    const row: CatalogService = { id: edit ?? `n${svcs.length + 1}`, g, name: f.name.trim(), price: Number(f.price) || 0, dur: f.dur, team: f.team, desc: f.desc, ptype: f.ptype, buf: f.buf, online: f.online, deals: f.deals };
    setSvcs(edit ? svcs.map((v) => (v.id === edit ? { ...v, ...row } : v)) : [...svcs, row]);
    close();
  };
  const saveCat = () => {
    const nm = catName.trim();
    if (!nm) return;
    if (catMode === 'rename' && menu) {
      setCats(cats.map((c) => (c === menu.id ? nm : c)));
      setSvcs(svcs.map((v) => (v.g === menu.id ? { ...v, g: nm } : v)));
      if (catF === menu.id) setCatF(nm);
    } else if (!cats.includes(nm)) setCats([...cats, nm]);
    close();
  };
  const doConfirm = () => {
    if (!conf) return;
    if (conf.kind === 'svc') setSvcs(svcs.filter((v) => v.id !== conf.id));
    if (conf.kind === 'cat') {
      setCats(cats.filter((c) => c !== conf.id));
      if (catF === conf.id) setCatF(null);
    }
    if (conf.kind === 'ev') setEvents(events.filter((e) => e.id !== conf.id));
    if (conf.kind === 'deal') setDeals(deals.filter((d) => d.id !== conf.id));
    setConf(null);
    close();
  };
  const ask = (kind: MenuKind, id: string) => {
    setConf({ kind, id });
    setSheet('conf');
  };
  const openMenu = (kind: MenuKind, id: string) => {
    setMenu({ kind, id });
    setSheet('menu');
  };

  const menuTitle = !menu
    ? ''
    : menu.kind === 'cat'
      ? menu.id
      : menu.kind === 'svc'
        ? (svcs.find((v) => v.id === menu.id)?.name ?? '')
        : menu.kind === 'ev'
          ? (events.find((e) => e.id === menu.id)?.title ?? '')
          : (deals.find((d) => d.id === menu.id)?.title ?? '');
  const menuOptions = ((): { label: string; icon: IconName; onPress: () => void }[] => {
    if (!menu) return [];
    const { kind, id } = menu;
    if (kind === 'svc') {
      const v = svcs.find((x) => x.id === id);
      if (!v) return [];
      const h = !!hidden[id];
      return [
        { label: 'Edit', icon: 'reschedule', onPress: () => openSvc(v) },
        {
          label: 'Duplicate',
          icon: 'copy',
          onPress: () => {
            const i = svcs.findIndex((x) => x.id === id);
            setSvcs([...svcs.slice(0, i + 1), { ...v, id: `${id}c${svcs.length}`, name: `${v.name} (copy)` }, ...svcs.slice(i + 1)]);
            close();
          },
        },
        {
          label: h ? (listed ? 'Show on page' : 'Turn on online booking') : listed ? 'Hide from page' : 'Hide from online booking',
          icon: 'eye',
          onPress: () => {
            setHidden({ ...hidden, [id]: !h });
            close();
          },
        },
        { label: 'Delete', icon: 'trash', onPress: () => ask('svc', id) },
      ];
    }
    if (kind === 'cat')
      return [
        { label: `Add service to ${id}`, icon: 'plus', onPress: () => openSvc(null, id) },
        {
          label: 'Rename category',
          icon: 'reschedule',
          onPress: () => {
            setCatMode('rename');
            setCatName(id);
            setSheet('cat');
          },
        },
        { label: 'Delete category', icon: 'trash', onPress: () => ask('cat', id) },
      ];
    if (kind === 'ev') {
      const ev = events.find((x) => x.id === id);
      if (!ev) return [];
      const p = !!evPaused[id];
      return [
        {
          label: 'Edit event',
          icon: 'reschedule',
          onPress: () => {
            close();
            router.push('/biz/event-edit');
          },
        },
        {
          label: 'Duplicate',
          icon: 'copy',
          onPress: () => {
            setEvents([...events, { ...ev, id: `${id}c${events.length}`, title: `${ev.title} (copy)`, draft: true }]);
            close();
          },
        },
        {
          label: p ? 'Resume ticket sales' : 'Pause ticket sales',
          icon: 'pause',
          onPress: () => {
            setEvPaused({ ...evPaused, [id]: !p });
            close();
          },
        },
        { label: 'Delete event', icon: 'trash', onPress: () => ask('ev', id) },
      ];
    }
    const d = deals.find((x) => x.id === id);
    if (!d) return [];
    const p = !!paused[id];
    return [
      {
        label: 'Edit deal',
        icon: 'reschedule',
        onPress: () => {
          close();
          router.push({ pathname: '/biz/deal-edit', params: { id } });
        },
      },
      {
        label: p ? 'Resume deal' : 'Pause deal',
        icon: 'pause',
        onPress: () => {
          setPaused({ ...paused, [id]: !p });
          close();
        },
      },
      {
        label: 'Duplicate',
        icon: 'copy',
        onPress: () => {
          setDeals([...deals, { ...d, id: `${id}c${deals.length}`, title: `${d.title} (copy)`, code: `${d.code}2`, claimed: 0, used: 0 }]);
          close();
        },
      },
      { label: 'Delete deal', icon: 'trash', onPress: () => ask('deal', id) },
    ];
  })();

  const confTitle = !conf
    ? ''
    : conf.kind === 'svc'
      ? `Delete ${svcs.find((v) => v.id === conf.id)?.name ?? 'service'}?`
      : conf.kind === 'cat'
        ? `Delete ${conf.id}?`
        : conf.kind === 'ev'
          ? 'Delete this event?'
          : 'Delete this deal?';
  const set = (patch: Partial<Form>) => setF({ ...f, ...patch });
  const toggle = (list: string[], v: string) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);

  return (
    <Screen background={colors.surfaceSoft}>
      <TabHeader title="Catalog" right={<Button label="Add" icon="plus" variant="outline" size="sm" onPress={() => setSheet('add')} />}>
        <UnderlineTabs items={tabs.map((t) => ({ key: t, label: t }))} value={tab} onChange={setTab} layout="scroll" />
      </TabHeader>

      <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={styles.body}>
        {tab === 'Services' ? (
          <>
            <TextField icon="search" shape="pill" value={q} onChangeText={setQ} placeholder="Search service name" accessibilityLabel="Search services" returnKeyType="search" />
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.bleed} contentContainerStyle={styles.cats}>
              {[{ label: 'All categories', key: null as string | null, n: svcs.length }, ...cats.map((c) => ({ label: c, key: c, n: svcs.filter((v) => v.g === c).length }))].map((c) => (
                <Chip key={c.label} label={c.label} trailing={String(c.n)} selected={catF === c.key} onPress={() => setCatF(c.key)} />
              ))}
            </ScrollView>

            {groups.map((g) => (
              <Card key={g.title} padding={spacing.none} style={styles.group}>
                <View style={styles.groupHead}>
                  <AppText variant="cardTitle" style={styles.flex}>
                    {g.title}
                  </AppText>
                  <AppText variant="bodySm" color="inkMuted">{`${g.items.length} ${g.items.length === 1 ? 'service' : 'services'}`}</AppText>
                  <IconButton icon="more" size={size.chip} iconSize={size.iconMd} accessibilityLabel={`Options for ${g.title}`} onPress={() => openMenu('cat', g.title)} />
                </View>
                {g.items.map((v) => {
                  const on = !hidden[v.id];
                  const meta = [fmtDur(v.dur) + (v.buf ? ` + ${v.buf} min clean-up` : ''), v.team?.length && !listed ? `${v.team.length} team` : '', on ? '' : 'Hidden'].filter(Boolean).join(' · ');
                  return (
                    <View key={v.id} style={[styles.svc, !on && { opacity: BAR_DIM }]}>
                      <View style={[styles.bar, { backgroundColor: colOf(v.g) }]} />
                      <Tap onPress={() => openSvc(v)} accessibilityLabel={`Edit ${v.name}`} style={styles.svcText}>
                        <AppText variant="rowTitle" weight="bold">
                          {v.name}
                        </AppText>
                        <AppText variant="bodySm" color="inkMuted">
                          {meta}
                        </AppText>
                        <AppText variant="body" weight="semibold">
                          {v.ptype === 'free' ? 'Free' : `${v.ptype === 'from' ? 'From A$' : 'A$'}${v.price}`}
                        </AppText>
                      </Tap>
                      <IconButton icon="more" size={size.chip} iconSize={size.iconMd} accessibilityLabel={`Options for ${v.name}`} onPress={() => openMenu('svc', v.id)} />
                    </View>
                  );
                })}
              </Card>
            ))}
            {groups.every((g) => !g.items.length) && (needle || catF) ? (
              <AppText variant="body" color="inkMuted" align="center" style={styles.none}>
                No services match.
              </AppText>
            ) : null}
            <Button label="+ Add service" variant="dashed" size="md" block onPress={() => openSvc(null)} />
            <AppText variant="bodySm" color="inkMuted" lineHeight={19}>
              {listed ? 'Shown on your page as a menu. Customers book on your website.' : 'Tap a service to edit it. Use ⋯ to duplicate, hide from online booking or delete.'}
            </AppText>
            <Tap onPress={() => router.push({ pathname: '/biz/settings', params: { view: 'hours' } })} style={styles.link}>
              <AppText variant="body" weight="semibold" color="link">
                Opening hours are in Settings ›
              </AppText>
            </Tap>
          </>
        ) : null}

        {tab === 'Events' ? (
          <>
            {events.map((e) => {
              const p = !!evPaused[e.id];
              const tag = e.draft ? { label: 'Draft', bg: colors.surfaceMuted } : p ? { label: 'Sales paused', bg: colors.warningSoft } : { label: 'On sale', bg: colors.successSoft };
              return (
                <Card key={e.id} padding={spacing.lg} style={[styles.event, p && styles.dim]}>
                  <DateBadge day={e.day} mon={e.mon} />
                  <Tap onPress={() => router.push('/biz/event-edit')} accessibilityLabel={`Edit ${e.title}`} style={styles.flex}>
                    <AppText variant="rowTitle" weight="bold">
                      {e.title}
                    </AppText>
                    <AppText variant="bodySm" color="inkMuted">
                      {e.meta}
                    </AppText>
                    <View style={[styles.tag, { backgroundColor: tag.bg }]}>
                      <AppText variant="caption" weight="semibold">
                        {tag.label}
                      </AppText>
                    </View>
                  </Tap>
                  <IconButton icon="more" size={size.chip} iconSize={size.iconMd} accessibilityLabel={`Options for ${e.title}`} onPress={() => openMenu('ev', e.id)} />
                </Card>
              );
            })}
            <Button label="+ Create event" variant="dashed" size="md" block onPress={() => router.push('/biz/event-edit')} />
          </>
        ) : null}

        {tab === 'Deals' ? (
          <>
            {deals.map((d) => {
              const on = !paused[d.id];
              return (
                <Coupon key={d.id} big={d.big} small={d.small} variant="manage" dimmed={!on}>
                  <View style={styles.dealTop}>
                    <View style={styles.flex}>
                      <AppText variant="rowTitle" lineHeight={20}>
                        {d.title}
                      </AppText>
                      <AppText variant="caption" color="inkMuted">{`${d.code} · ${d.ends}`}</AppText>
                    </View>
                    <IconButton icon="more" size={size.chipMd} iconSize={size.iconMd} accessibilityLabel={`Options for ${d.title}`} onPress={() => openMenu('deal', d.id)} />
                  </View>
                  <View style={styles.dealStats}>
                    <AppText variant="caption" color="inkMuted">
                      <AppText variant="caption" weight="bold">
                        {String(d.claimed)}
                      </AppText>
                      {' claimed'}
                    </AppText>
                    <AppText variant="caption" color="inkMuted">
                      <AppText variant="caption" weight="bold">
                        {String(d.used)}
                      </AppText>
                      {' redeemed'}
                    </AppText>
                    <View style={[styles.tag, styles.dealTag, { backgroundColor: on ? colors.successSoft : colors.warningSoft }]}>
                      <AppText variant="caption" weight="semibold" color={on ? 'successStrong' : 'warningStrong'}>
                        {on ? 'Active' : 'Paused'}
                      </AppText>
                    </View>
                  </View>
                </Coupon>
              );
            })}
            <Button label="+ Create deal" variant="dashed" size="md" block onPress={() => router.push('/biz/deal-edit')} />
          </>
        ) : null}
      </ScrollView>

      <OptionSheet
        visible={sheet === 'add'}
        onClose={close}
        title="Add to catalog"
        options={[
          { label: 'Service', sub: 'Something customers book', icon: 'sparkles', onPress: () => openSvc(null) },
          {
            label: 'Service category',
            sub: 'Group services on your menu',
            icon: 'list',
            onPress: () => {
              setCatMode('new');
              setCatName('');
              setTab('Services');
              setSheet('cat');
            },
          },
          ...(listed
            ? []
            : [
                {
                  label: 'Event',
                  sub: 'Tickets or free registration',
                  icon: 'calendar' as IconName,
                  onPress: () => {
                    close();
                    router.push('/biz/event-edit');
                  },
                },
              ]),
          {
            label: 'Deal',
            sub: 'An app-only offer',
            icon: 'tag',
            onPress: () => {
              close();
              router.push('/biz/deal-edit');
            },
          },
        ]}
      />
      <OptionSheet visible={sheet === 'menu'} onClose={close} title={menuTitle} options={menuOptions} />
      <ConfirmSheet visible={sheet === 'conf'} onClose={close} title={confTitle} message={conf ? CONFIRM[conf.kind].body : ''} confirmLabel={conf ? CONFIRM[conf.kind].cta : 'Delete'} onConfirm={doConfirm} />
      <ConfirmSheet visible={sheet === 'cat'} onClose={close} title={catMode === 'rename' ? 'Rename category' : 'New category'} confirmLabel="Save" confirmDisabled={!catName.trim()} onConfirm={saveCat}>
        <TextField label="Category name" value={catName} onChangeText={setCatName} placeholder="e.g. Colour & styling" />
      </ConfirmSheet>

      <Sheet visible={sheet === 'svc'} onClose={close} title={edit ? 'Edit service' : 'New service'} footer={<SheetButtons onCancel={close} label="Save" disabled={!f.name.trim()} onPress={saveSvc} />}>
        <TextField label="Service name" value={f.name} onChangeText={(name) => set({ name })} placeholder="e.g. Skin fade" />
        <View style={styles.field}>
          <AppText variant="body" weight="semibold">
            Category
          </AppText>
          <View style={styles.wrap}>
            {cats.map((c) => (
              <Chip key={c} label={c} tone="medium" selected={f.g === c && !f.newCatOn} onPress={() => set({ g: c, newCatOn: false })} />
            ))}
            <Button label="+ New category" variant="dashed" size="xs" onPress={() => set({ newCatOn: true })} />
          </View>
          {f.newCatOn ? <TextField value={f.newCat} onChangeText={(newCat) => set({ newCat })} placeholder="New category name" accessibilityLabel="New category name" /> : null}
        </View>
        <TextField label="Description" multiline value={f.desc} onChangeText={(desc) => set({ desc })} placeholder="What’s included? Shown to customers." />

        <GroupLabel style={styles.section}>Pricing & time</GroupLabel>
        <View accessibilityRole="radiogroup" style={styles.row}>
          {PRICE_TYPES.map((p) => (
            <Chip key={p.key} label={p.label} tone="medium" selected={f.ptype === p.key} onPress={() => set({ ptype: p.key })} style={styles.flex} />
          ))}
        </View>
        {f.ptype !== 'free' ? <TextField label={f.ptype === 'from' ? 'Starting price (A$)' : 'Price (A$)'} keyboardType="decimal-pad" value={f.price} onChangeText={(price) => set({ price })} placeholder="0.00" /> : null}
        <ChipGroup label="Duration" options={SERVICE_DURATIONS.map(fmtDur)} value={fmtDur(f.dur)} onChange={(l) => set({ dur: SERVICE_DURATIONS.find((m) => fmtDur(m) === l) ?? f.dur })} />
        <ChipGroup
          label="Extra time after (clean-up)"
          options={SERVICE_BUFFERS.map((m) => (m ? `${m} min` : 'None'))}
          value={f.buf ? `${f.buf} min` : 'None'}
          onChange={(l) => set({ buf: l === 'None' ? 0 : parseInt(l, 10) })}
        />

        {listed ? null : (
          <>
            <GroupLabel style={styles.section}>Team</GroupLabel>
            <ChipGroup options={BIZ_TEAM} multi={f.team} onChange={(n) => set({ team: toggle(f.team, n) })} />
          </>
        )}

        <GroupLabel style={styles.section}>How it’s booked</GroupLabel>
        <ChipGroup label="Type" options={BOOK_TYPES} value={f.btype} onChange={(btype) => set({ btype })} />
        {f.btype === 'Group class' ? (
          <>
            <ChipGroup label="Spots per session" options={CLASS_SPOTS} value={f.spots} onChange={(spots) => set({ spots })} />
            <AppText variant="bodySm" color="inkMuted">
              You set class days and times in Team › Roster. Customers see spots left and can join a waitlist when full.
            </AppText>
          </>
        ) : null}
        <ChipGroup label="Where" options={SERVICE_WHERE} value={f.where} onChange={(where) => set({ where })} />
        <ChipGroup label="Payment" options={SERVICE_PAY} value={f.pay} onChange={(pay) => set({ pay })} />

        <GroupLabel style={styles.section}>Add-ons</GroupLabel>
        <AppText variant="bodySm" color="inkMuted">
          Extras customers can add when they book. Tap to offer them.
        </AppText>
        <ChipGroup label="Offer these" options={SERVICE_ADDONS} multi={f.adds} onChange={(a) => set({ adds: toggle(f.adds, a) })} />
        <TextField label="Question for customers (optional)" value={f.q} onChangeText={(text) => set({ q: text })} placeholder="e.g. Any allergies or skin conditions?" />

        <GroupLabel style={styles.section}>Booking</GroupLabel>
        <View>
          <SwitchRow
            label={listed ? 'Show on your page' : 'Online booking'}
            sub={listed ? 'Visible on your WHA page menu' : 'Customers can book this in the app'}
            value={f.online}
            onChange={(online) => set({ online })}
          />
          <SwitchRow label="Works with deals" sub="Promo codes and app deals can apply" value={f.deals} onChange={(dl) => set({ deals: dl })} last />
        </View>
      </Sheet>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, minWidth: 0, gap: spacing.xxs },
  body: { paddingTop: spacing.x2, paddingHorizontal: gutter, paddingBottom: NAV_CLEARANCE, gap: spacing.xl },
  bleed: { marginHorizontal: -gutter, flexGrow: 0 },
  cats: { paddingHorizontal: gutter, gap: spacing.md },
  group: { paddingTop: spacing.sm, paddingBottom: spacing.sm, paddingLeft: spacing.x2, paddingRight: spacing.lg },
  groupHead: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingTop: spacing.sm, paddingBottom: spacing.xs },
  svc: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: spacing.ml, borderTopWidth: size.hairline, borderTopColor: colors.hairline },
  bar: { alignSelf: 'stretch', width: BAR_W, borderRadius: BAR_W / 2 },
  svcText: { flex: 1, minWidth: 0, paddingLeft: spacing.sm, gap: spacing.xxs },
  none: { marginTop: spacing.lg },
  link: { alignSelf: 'flex-start' },
  event: { flexDirection: 'row', alignItems: 'center', gap: spacing.lg, paddingRight: spacing.md },
  dim: { opacity: 0.6 },
  tag: { alignSelf: 'flex-start', height: size.iconLg, paddingHorizontal: spacing.md, borderRadius: size.iconLg / 2, justifyContent: 'center' },
  dealTop: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm },
  dealStats: { flexDirection: 'row', alignItems: 'center', gap: spacing.lg },
  dealTag: { alignSelf: 'center', marginLeft: 'auto', marginRight: spacing.md },
  field: { gap: spacing.md },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md },
  section: { marginTop: spacing.sm },
  row: { flexDirection: 'row', gap: spacing.md },
});
