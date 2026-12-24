import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useBizServices, useBizTeamMembers } from '@/api/hooks/useBizBookings';
import { useEventAction, useOrganiserEvents } from '@/api/hooks/useBizEvents';
import { useAddCategory, useBizDeals, useDeleteCategory, useRemoveDeal, useRemoveService, useRenameCategory, useSaveService, useServiceCategories } from '@/api/hooks/useBizCatalog';
import type { ApiEmployee, ApiService } from '@/api/services/businesses';
import { ChipGroup } from '@/components/common/ChipGroup';
import { Coupon } from '@/components/common/Coupon';
import { DateBadge } from '@/components/common/DateBadge';
import { OptionSheet } from '@/components/common/DetailSheets';
import { combineQueries, LoadState } from '@/components/common/LoadState';
import { NAV_CLEARANCE } from '@/components/navigation/FloatingNav';
import { AppText, Button, Card, Chip, ConfirmSheet, GroupLabel, IconButton, KeyboardScrollView, Screen, Sheet, SheetButtons, SwitchRow, TabHeader, Tap, TextField, UnderlineTabs } from '@/components/ui';
import { CATEGORY_COLORS, PRICE_TYPES, SERVICE_BUFFERS, SERVICE_DURATIONS, eventBadge, eventListing, fmtDur } from '@/data/biz';
import {
  CANCEL_OPTIONS,
  UNCATEGORISED,
  blankService,
  categoryNamed,
  categoryOf as categoryIn,
  copyInput,
  formOf,
  newCategoryOf,
  payOptions,
  priceText,
  serviceInput,
  serviceMeta,
  withValue,
  type ServiceForm,
} from '@/data/bizServices';
import { dealCard } from '@/data/bizEditors';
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
  ev: { body: 'Everyone with a ticket is refunded in full and told it’s cancelled, and the event comes off WHA.', cta: 'Cancel & refund' },
  deal: { body: 'Customers who saved it can’t use it any more. Redeemed deals stay in your reports.', cta: 'Delete' },
};

const nameOf = (e: ApiEmployee) => [e.full_name, e.last_name].filter(Boolean).join(' ');

/** Services menu, events and deals the business offers, with add, edit, hide, duplicate and delete (BizListings). */
export default function BizCatalog() {
  const params = useLocalSearchParams<{ tab?: string }>();
  const { mode: bizMode, role } = useBiz();
  const manage = role === 'owner' || role === 'admin';
  const listed = bizMode === 'listed';
  // Staff see the menu but can't load categories or deals (owner and admin only).
  const tabs: Tab[] = [...(['Services', 'Events', 'Deals'] as const)].filter((t) => !(t === 'Events' && listed) && !(t === 'Deals' && !manage));
  const tabOf = (t?: string): Tab => (tabs as string[]).includes(t ?? '') ? (t as Tab) : 'Services';
  const [tab, setTab] = useState<Tab>(() => tabOf(params.tab));
  const [seenTab, setSeenTab] = useState(params.tab);
  if (params.tab !== seenTab) {
    setSeenTab(params.tab);
    setTab(tabOf(params.tab));
  }

  const servicesQ = useBizServices();
  const teamQ = useBizTeamMembers();
  const svcs: ApiService[] = servicesQ.data ?? [];
  const team = (teamQ.data ?? []).filter((e) => e.is_active);
  const catsQ = useServiceCategories();
  const records = catsQ.data ?? [];
  // Staff get no category records, so their menu groups by each service's own category name.
  const cats = manage ? records.map((c) => c.name) : [...new Set(svcs.map((v) => v.category?.trim()).filter((c): c is string => !!c))];
  const categoryOf = (v: ApiService) => (manage ? categoryIn(v, records) : v.category?.trim() || UNCATEGORISED);
  const saveSvc = useSaveService();
  const copySvc = useSaveService('Service duplicated');
  const removeSvc = useRemoveService();
  const addCat = useAddCategory();
  const renameCat = useRenameCategory();
  const dropCat = useDeleteCategory();
  const dealsQ = useBizDeals();
  const deals = dealsQ.data ?? [];
  const removeDeal = useRemoveDeal();
  const [now] = useState(() => new Date());
  const eventsQ = useOrganiserEvents('upcoming', !listed);
  const events = (eventsQ.data ?? []).filter((e) => !e.cancelled);
  const evAct = useEventAction({ success: (_, v) => (v.action === 'cancel' ? 'Event cancelled and refunded' : v.action === 'pause' ? 'Ticket sales paused' : v.action === 'resume' ? 'Ticket sales resumed' : null) });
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
  const svcsIn = (g: string) => svcs.filter((v) => categoryOf(v) === g);

  const openSvc = (v: ApiService | null, g?: string) => {
    setEdit(v?._id ?? null);
    setF(v ? formOf(v, records) : blankService(g ?? catF ?? cats[0] ?? '', listed ? [] : team.map((e) => e._id)));
    setTab('Services');
    setSheet('svc');
  };
  const submitSvc = () => {
    if (!f.name.trim()) return;
    saveSvc.mutate({ serviceId: edit ?? undefined, input: serviceInput(f, listed, records), newCategory: newCategoryOf(f) }, { onSuccess: close });
  };
  const saveCat = () => {
    const nm = catName.trim();
    if (!nm) return;
    const cat = menu ? categoryNamed(menu.id, records) : null;
    if (catMode === 'rename' && menu && cat) {
      if (nm !== cat.name) renameCat.mutate({ cat, name: nm, services: svcsIn(menu.id) }, { onSuccess: () => catF === menu.id && setCatF(nm) });
    } else if (!cats.includes(nm)) addCat.mutate(nm);
    close();
  };
  const doConfirm = () => {
    if (!conf) return;
    if (conf.kind === 'svc') removeSvc.mutate(conf.id);
    const cat = conf.kind === 'cat' ? categoryNamed(conf.id, records) : null;
    if (cat) {
      if (catF === conf.id) setCatF(null);
      dropCat.mutate({ cat, services: svcsIn(conf.id) });
    }
    if (conf.kind === 'ev') evAct.mutate({ eventId: conf.id, action: 'cancel' });
    if (conf.kind === 'deal') removeDeal.mutate(conf.id);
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
          : (deals.find((d) => d._id === menu.id)?.title ?? '');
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
            copySvc.mutate({ input: copyInput(v, listed, records) });
            close();
          },
        },
        {
          label: h ? (listed ? 'Show on page' : 'Turn on online booking') : listed ? 'Hide from page' : 'Hide from online booking',
          icon: 'eye',
          onPress: () => {
            saveSvc.mutate({ serviceId: id, input: { is_active: h, duration_type: v.duration_type } });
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
      const l = eventListing(ev);
      return [
        ...(l.editable
          ? [
              {
                label: 'Edit event',
                icon: 'reschedule' as IconName,
                onPress: () => {
                  close();
                  router.push({ pathname: '/biz/event-edit', params: { id } });
                },
              },
            ]
          : []),
        ...(l.pausable
          ? [
              {
                label: ev.sales_paused ? 'Resume ticket sales' : 'Pause ticket sales',
                icon: 'pause' as IconName,
                onPress: () => {
                  evAct.mutate({ eventId: id, action: ev.sales_paused ? 'resume' : 'pause' });
                  close();
                },
              },
            ]
          : []),
        { label: 'Cancel event', icon: 'trash', onPress: () => ask('ev', id) },
      ];
    }
    if (!deals.some((x) => x._id === id)) return [];
    return [
      {
        label: 'Edit deal',
        icon: 'reschedule',
        onPress: () => {
          close();
          router.push({ pathname: '/biz/deal-edit', params: { id } });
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
          ? 'Cancel this event?'
          : 'Delete this deal?';
  const set = (patch: Partial<ServiceForm>) => setF({ ...f, ...patch });
  const pays = payOptions(f.deposit);
  const teamName = (eid: string) => nameOf(team.find((e) => e._id === eid) ?? ({ full_name: '' } as ApiEmployee));

  return (
    <Screen background={colors.surfaceSoft}>
      <TabHeader title="Catalog" right={manage ? <Button label="Add" icon="plus" variant="outline" size="sm" onPress={() => setSheet('add')} /> : undefined}>
        <UnderlineTabs items={tabs.map((t) => ({ key: t, label: t }))} value={tab} onChange={setTab} layout="scroll" />
      </TabHeader>

      <KeyboardScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.body}>
        {tab === 'Services' ? (
          <>
            <TextField icon="search" shape="pill" value={q} onChangeText={setQ} placeholder="Search service name" accessibilityLabel="Search services" returnKeyType="search" />
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.bleed} contentContainerStyle={styles.cats}>
              {[{ label: 'All categories', key: null as string | null, n: svcs.length }, ...cats.map((c) => ({ label: c, key: c, n: svcs.filter((v) => categoryOf(v) === c).length }))].map((c) => (
                <Chip key={c.label} label={c.label} trailing={String(c.n)} selected={catF === c.key} onPress={() => setCatF(c.key)} />
              ))}
            </ScrollView>

            <LoadState query={combineQueries(servicesQ, catsQ)} empty={{ when: !svcs.length && !cats.length, icon: 'sparkles', title: 'No services yet', body: listed ? 'Add what you offer so it shows on your page.' : 'Add what customers can book.' }}>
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
            <LoadState query={eventsQ} empty={{ when: !events.length, icon: 'calendar', title: 'No upcoming events', body: 'Sell tickets or take free registrations in the app.' }}>
              {events.map((e) => {
                const l = eventListing(e);
                const b = eventBadge(e.date);
                const tag = l.tag;
                return (
                  <Card key={e.id} padding={spacing.lg} style={[styles.event, e.sales_paused && styles.dim]}>
                    <DateBadge day={b.day} mon={b.mon} />
                    <Tap disabled={!manage || !l.editable} onPress={() => router.push({ pathname: '/biz/event-edit', params: { id: e.id } })} accessibilityLabel={`Edit ${e.title}`} style={styles.flex}>
                      <AppText variant="rowTitle" weight="bold">
                        {e.title}
                      </AppText>
                      <AppText variant="bodySm" color="inkMuted">
                        {l.meta}
                      </AppText>
                      <View style={[styles.tag, { backgroundColor: tag.bg }]}>
                        <AppText variant="caption" weight="semibold">
                          {tag.label}
                        </AppText>
                      </View>
                    </Tap>
                    {manage ? <IconButton icon="more" size={size.chip} iconSize={size.iconMd} accessibilityLabel={`Options for ${e.title}`} onPress={() => openMenu('ev', e.id)} /> : null}
                  </Card>
                );
              })}
            </LoadState>
            {manage ? <Button label="+ Create event" variant="dashed" size="md" block onPress={() => router.push('/biz/event-edit')} /> : null}
          </>
        ) : null}

        {tab === 'Deals' ? (
          <>
            <LoadState skeleton="cards" skeletonCount={2} query={dealsQ} empty={{ when: !deals.length, icon: 'tag', title: 'No deals yet', body: 'An app-only deal brings new customers in. It shows on your page and in Deals near you.' }}>
              {deals.map((deal) => {
                const d = dealCard(deal, now);
                const on = !d.ended;
                return (
                  <Coupon key={deal._id} big={d.big} small={d.small} variant="manage" dimmed={!on}>
                    <View style={styles.dealTop}>
                      <View style={styles.flex}>
                        <AppText variant="rowTitle" lineHeight={20}>
                          {deal.title}
                        </AppText>
                        <AppText variant="caption" color="inkMuted">
                          {d.ends}
                        </AppText>
                      </View>
                      {manage ? <IconButton icon="more" size={size.chipMd} iconSize={size.iconMd} accessibilityLabel={`Options for ${deal.title}`} onPress={() => openMenu('deal', deal._id)} /> : null}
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
                          {on ? 'Active' : 'Ended'}
                        </AppText>
                      </View>
                    </View>
                  </Coupon>
                );
              })}
            </LoadState>
            {manage ? <Button label="+ Create deal" variant="dashed" size="md" block onPress={() => router.push('/biz/deal-edit')} /> : null}
          </>
        ) : null}
      </KeyboardScrollView>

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
