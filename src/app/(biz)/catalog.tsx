import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useBizServices, useBizTeamMembers } from '@/api/hooks/useBizBookings';
import { useMoveServices, useRemoveService, useSaveService } from '@/api/hooks/useBizCatalog';
import type { ApiEmployee, ApiService } from '@/api/services/businesses';
import { ChipGroup } from '@/components/common/ChipGroup';
import { Coupon } from '@/components/common/Coupon';
import { DateBadge } from '@/components/common/DateBadge';
import { OptionSheet } from '@/components/common/DetailSheets';
import { LoadState } from '@/components/common/LoadState';
import { NAV_CLEARANCE } from '@/components/navigation/FloatingNav';
import { AppText, Button, Card, Chip, ConfirmSheet, GroupLabel, IconButton, Screen, Sheet, SheetButtons, SwitchRow, TabHeader, Tap, TextField, UnderlineTabs } from '@/components/ui';
import { CATALOG_DEALS, CATALOG_EVENTS, CATEGORY_COLORS, PRICE_TYPES, SERVICE_BUFFERS, SERVICE_DURATIONS, fmtDur } from '@/data/biz';
import {
  CANCEL_OPTIONS,
  UNCATEGORISED,
  blankService,
  categoriesOf,
  categoryOf,
  copyInput,
  formOf,
  payOptions,
  priceText,
  serviceInput,
  serviceMeta,
  withValue,
  type ServiceForm,
} from '@/data/bizServices';
import { colors, gutter, size, spacing, type IconName } from '@/theme';
import { useBiz } from '@/api/hooks/useBiz';

type Tab = 'Services' | 'Events' | 'Deals';
type MenuKind = 'svc' | 'cat' | 'ev' | 'deal';
type Confirm = { kind: MenuKind; id: string };

const BAR_W = 4;
const BAR_DIM = 0.55;

const CONFIRM: Record<MenuKind, { body: string; cta: string }> = {
  svc: { body: 'It’s removed from your menu straight away. Past bookings stay in your history.', cta: 'Delete' },
  cat: { body: 'The category is removed. Its services move to Uncategorised, so nothing is lost.', cta: 'Delete' },
  ev: { body: 'Ticket holders are refunded automatically and told the event is cancelled.', cta: 'Delete & refund' },
  deal: { body: 'Customers who saved it can’t use it any more. Redeemed deals stay in your reports.', cta: 'Delete' },
};

const nameOf = (e: ApiEmployee) => [e.full_name, e.last_name].filter(Boolean).join(' ');

/** Services menu, events and deals the business offers, with add, edit, hide, duplicate and delete (BizListings). */
export default function BizCatalog() {
  const params = useLocalSearchParams<{ tab?: string }>();
  const { mode: bizMode, role } = useBiz();
  const manage = role === 'owner' || role === 'admin';
  const listed = bizMode === 'listed';
  const data = listed ? 'listed' : 'takes';
  const tabs: Tab[] = listed ? ['Services', 'Deals'] : ['Services', 'Events', 'Deals'];
  const [tab, setTab] = useState<Tab>(params.tab === 'Deals' || params.tab === 'Events' ? params.tab : 'Services');
  const [seenTab, setSeenTab] = useState(params.tab);
  if (params.tab !== seenTab) {
    setSeenTab(params.tab);
    setTab(params.tab === 'Deals' || params.tab === 'Events' ? params.tab : 'Services');
  }

  const servicesQ = useBizServices();
  const teamQ = useBizTeamMembers();
  const svcs: ApiService[] = servicesQ.data ?? [];
  const team = (teamQ.data ?? []).filter((e) => e.is_active);
  const [addedCats, setAddedCats] = useState<string[]>([]);
  const cats = categoriesOf(svcs, addedCats);
  const saveSvc = useSaveService();
  const copySvc = useSaveService('Service duplicated');
  const removeSvc = useRemoveService();
  const renameCat = useMoveServices('Category renamed');
  const dropCat = useMoveServices('Category deleted');
  const [deals, setDeals] = useState(() => CATALOG_DEALS[data]);
  const [events, setEvents] = useState(CATALOG_EVENTS);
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
  const [f, setF] = useState<ServiceForm>(() => blankService('', []));
  const close = () => setSheet(null);

  const colOf = (g: string) => CATEGORY_COLORS[Math.max(0, cats.indexOf(g)) % CATEGORY_COLORS.length];
  const needle = q.trim().toLowerCase();
  const vis = svcs.filter((v) => (!catF || categoryOf(v) === catF) && (!needle || v.name.toLowerCase().includes(needle)));
  const groups = [
    ...cats.filter((c) => !catF || c === catF).map((c) => ({ title: c, items: vis.filter((v) => categoryOf(v) === c) })),
    ...(vis.some((v) => !cats.includes(categoryOf(v))) ? [{ title: UNCATEGORISED, items: vis.filter((v) => !cats.includes(categoryOf(v))) }] : []),
  ].filter((g) => g.items.length || (!needle && !catF) || catF === g.title);
  const idsIn = (g: string) => svcs.filter((v) => categoryOf(v) === g).map((v) => v._id);

  const openSvc = (v: ApiService | null, g?: string) => {
    setEdit(v?._id ?? null);
    setF(v ? formOf(v) : blankService(g ?? catF ?? cats[0] ?? '', listed ? [] : team.map((e) => e._id)));
    setTab('Services');
    setSheet('svc');
  };
  const submitSvc = () => {
    if (!f.name.trim()) return;
    saveSvc.mutate({ serviceId: edit ?? undefined, input: serviceInput(f, listed) }, { onSuccess: close });
  };
  const saveCat = () => {
    const nm = catName.trim();
    if (!nm) return;
    if (catMode === 'rename' && menu) {
      const ids = idsIn(menu.id);
      setAddedCats(addedCats.map((c) => (c === menu.id ? nm : c)));
      if (catF === menu.id) setCatF(nm);
      if (ids.length) renameCat.mutate({ serviceIds: ids, category: nm });
    } else if (!cats.includes(nm)) setAddedCats([...addedCats, nm]);
    close();
  };
  const doConfirm = () => {
    if (!conf) return;
    if (conf.kind === 'svc') removeSvc.mutate(conf.id);
    if (conf.kind === 'cat') {
      const ids = idsIn(conf.id);
      setAddedCats(addedCats.filter((c) => c !== conf.id));
      if (catF === conf.id) setCatF(null);
      if (ids.length) dropCat.mutate({ serviceIds: ids, category: '' });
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
        ? (svcs.find((v) => v._id === menu.id)?.name ?? '')
        : menu.kind === 'ev'
          ? (events.find((e) => e.id === menu.id)?.title ?? '')
          : (deals.find((d) => d.id === menu.id)?.title ?? '');
  const menuOptions = ((): { label: string; icon: IconName; onPress: () => void }[] => {
    if (!menu) return [];
    const { kind, id } = menu;
    if (kind === 'svc') {
      const v = svcs.find((x) => x._id === id);
      if (!v) return [];
      const h = !v.is_active;
      return [
        { label: 'Edit', icon: 'reschedule', onPress: () => openSvc(v) },
        {
          label: 'Duplicate',
          icon: 'copy',
          onPress: () => {
            copySvc.mutate({ input: copyInput(v, listed) });
            close();
          },
        },
        {
          label: h ? (listed ? 'Show on page' : 'Turn on online booking') : listed ? 'Hide from page' : 'Hide from online booking',
          icon: 'eye',
          onPress: () => {
            saveSvc.mutate({ serviceId: id, input: { is_active: h } });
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
      ? `Delete ${svcs.find((v) => v._id === conf.id)?.name ?? 'service'}?`
      : conf.kind === 'cat'
        ? `Delete ${conf.id}?`
        : conf.kind === 'ev'
          ? 'Delete this event?'
          : 'Delete this deal?';
  const set = (patch: Partial<ServiceForm>) => setF({ ...f, ...patch });
  const pays = payOptions(f.deposit);
  const teamName = (eid: string) => nameOf(team.find((e) => e._id === eid) ?? ({ full_name: '' } as ApiEmployee));

  return (
    <Screen background={colors.surfaceSoft}>
      <TabHeader title="Catalog" right={manage ? <Button label="Add" icon="plus" variant="outline" size="sm" onPress={() => setSheet('add')} /> : undefined}>
        <UnderlineTabs items={tabs.map((t) => ({ key: t, label: t }))} value={tab} onChange={setTab} layout="scroll" />
      </TabHeader>

      <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={styles.body}>
        {tab === 'Services' ? (
          <>
            <TextField icon="search" shape="pill" value={q} onChangeText={setQ} placeholder="Search service name" accessibilityLabel="Search services" returnKeyType="search" />
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.bleed} contentContainerStyle={styles.cats}>
              {[{ label: 'All categories', key: null as string | null, n: svcs.length }, ...cats.map((c) => ({ label: c, key: c, n: svcs.filter((v) => categoryOf(v) === c).length }))].map((c) => (
                <Chip key={c.label} label={c.label} trailing={String(c.n)} selected={catF === c.key} onPress={() => setCatF(c.key)} />
              ))}
            </ScrollView>

            <LoadState query={servicesQ} empty={{ when: !svcs.length && !cats.length, icon: 'sparkles', title: 'No services yet', body: listed ? 'Add what you offer so it shows on your page.' : 'Add what customers can book.' }}>
              {groups.map((g) => (
                <Card key={g.title} padding={spacing.none} style={styles.group}>
                  <View style={styles.groupHead}>
                    <AppText variant="cardTitle" style={styles.flex}>
                      {g.title}
                    </AppText>
                    <AppText variant="bodySm" color="inkMuted">{`${g.items.length} ${g.items.length === 1 ? 'service' : 'services'}`}</AppText>
                    {manage && g.title !== UNCATEGORISED ? <IconButton icon="more" size={size.chip} iconSize={size.iconMd} accessibilityLabel={`Options for ${g.title}`} onPress={() => openMenu('cat', g.title)} /> : null}
                  </View>
                  {g.items.map((v) => (
                    <View key={v._id} style={[styles.svc, !v.is_active && { opacity: BAR_DIM }]}>
                      <View style={[styles.bar, { backgroundColor: colOf(categoryOf(v)) }]} />
                      <Tap disabled={!manage} onPress={() => openSvc(v)} accessibilityLabel={manage ? `Edit ${v.name}` : v.name} style={styles.svcText}>
                        <AppText variant="rowTitle" weight="bold">
                          {v.name}
                        </AppText>
                        <AppText variant="bodySm" color="inkMuted">
                          {serviceMeta(v, listed)}
                        </AppText>
                        <AppText variant="body" weight="semibold">
                          {priceText(v)}
                        </AppText>
                      </Tap>
                      {manage ? <IconButton icon="more" size={size.chip} iconSize={size.iconMd} accessibilityLabel={`Options for ${v.name}`} onPress={() => openMenu('svc', v._id)} /> : null}
                    </View>
                  ))}
                </Card>
              ))}
            </LoadState>
            {groups.every((g) => !g.items.length) && (needle || catF) ? (
              <AppText variant="body" color="inkMuted" align="center" style={styles.none}>
                No services match.
              </AppText>
            ) : null}
            {manage ? <Button label="+ Add service" variant="dashed" size="md" block onPress={() => openSvc(null)} /> : null}
            <AppText variant="bodySm" color="inkMuted" lineHeight={19}>
              {listed ? 'Shown on your page as a menu. Customers book on your website.' : 'Tap a service to edit it. Use ⋯ to duplicate, hide from online booking or delete.'}
            </AppText>
            {manage ? (
              <Tap onPress={() => router.push({ pathname: '/biz/settings', params: { view: 'hours' } })} style={styles.link}>
                <AppText variant="body" weight="semibold" color="link">
                  Opening hours are in Settings ›
                </AppText>
              </Tap>
            ) : null}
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

      <Sheet
        visible={sheet === 'svc'}
        onClose={close}
        title={edit ? 'Edit service' : 'New service'}
        footer={<SheetButtons onCancel={close} label="Save" disabled={!f.name.trim() || (f.newCatOn && !f.newCat.trim())} loading={saveSvc.isPending} onPress={submitSvc} />}
      >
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
        <ChipGroup label="Duration" options={withValue(SERVICE_DURATIONS, f.dur).map(fmtDur)} value={fmtDur(f.dur)} onChange={(l) => set({ dur: withValue(SERVICE_DURATIONS, f.dur).find((m) => fmtDur(m) === l) ?? f.dur })} />
        <ChipGroup
          label="Extra time after (clean-up)"
          options={withValue(SERVICE_BUFFERS, f.buf).map((m) => (m ? `${m} min` : 'None'))}
          value={f.buf ? `${f.buf} min` : 'None'}
          onChange={(l) => set({ buf: l === 'None' ? 0 : parseInt(l, 10) })}
        />

        {listed ? null : (
          <>
            <GroupLabel style={styles.section}>Team</GroupLabel>
            {team.length ? (
              <ChipGroup options={team.map(nameOf)} multi={f.team.map(teamName)} onChange={(n) => {
                const e = team.find((x) => nameOf(x) === n);
                if (e) set({ team: f.team.includes(e._id) ? f.team.filter((x) => x !== e._id) : [...f.team, e._id] });
              }} />
            ) : (
              <AppText variant="bodySm" color="inkMuted">
                Add your team in Team to choose who does this service.
              </AppText>
            )}

            <GroupLabel style={styles.section}>How it’s booked</GroupLabel>
            <ChipGroup label="Payment" options={pays.map((p) => p.label)} value={pays.find((p) => p.key === f.pay)?.label} onChange={(l) => set({ pay: pays.find((p) => p.label === l)?.key ?? f.pay })} />
            <ChipGroup label="Customers can cancel" options={CANCEL_OPTIONS.map((c) => c.label)} value={CANCEL_OPTIONS.find((c) => c.key === f.cancel)?.label} onChange={(l) => set({ cancel: CANCEL_OPTIONS.find((c) => c.label === l)?.key ?? f.cancel })} />
          </>
        )}

        <GroupLabel style={styles.section}>Booking</GroupLabel>
        <SwitchRow
          label={listed ? 'Show on your page' : 'Online booking'}
          sub={listed ? 'Visible on your WHA page menu' : 'Customers can book this in the app'}
          value={f.online}
          onChange={(online) => set({ online })}
          last
        />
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
