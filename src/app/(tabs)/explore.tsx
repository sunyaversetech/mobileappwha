import { useRef, useState } from 'react';
import { ScrollView, StyleSheet, View, type ScrollViewInstance } from 'react-native';
import { router } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { useCategories, useExploreFeed } from '@/api/hooks/useWhatsOn';
import { Artwork } from '@/components/common/Artwork';
import { Coupon } from '@/components/common/Coupon';
import { RankRow } from '@/components/common/RankRow';
import { ErrorNote } from '@/components/common/LoadState';
import { Skeleton } from '@/components/common/Skeleton';
import { SaveButton } from '@/components/common/SaveButton';
import { NAV_CLEARANCE } from '@/components/navigation/FloatingNav';
import {
  AppImage,
  AppText,
  Button,
  Chip,
  CountBadge,
  Dot,
  GroupLabel,
  Icon,
  Screen,
  SectionHeader,
  Sheet,
  Tap,
  SwitchRow,
  useTopInset,
} from '@/components/ui';
import { cardPlace, DEFAULT_FILTERS, filterCount, LENSES, signalColor, SORTS, type Collection, type Deal, type ExploreFilters, type ExploreTab, type FeedBlock, type FeedCard } from '@/data/feed';
import { openRef } from '@/lib/nav';
import { usePullRefresh } from '@/lib/usePullRefresh';
import { useApp } from '@/store/AppStore';
import { alpha, colors, gutter, radius, shadows, size, spacing } from '@/theme';

const SEGMENTS: { key: ExploreTab; label: string }[] = [
  { key: 'all', label: 'What’s On' },
  { key: 'events', label: 'Events' },
  { key: 'services', label: 'Services' },
];

/** Explore — the discover feed (Main). */
export default function Explore() {
  const { city, exploreTab, set, filters } = useApp();
  const [filterOpen, setFilterOpen] = useState(false);
  const list = useRef<ScrollViewInstance>(null);
  const pickTab = (tab: ExploreTab) => {
    if (tab === exploreTab) return;
    // A new tab starts at its top.
    list.current?.scrollTo({ y: 0, animated: false });
    set({ exploreTab: tab });
  };
  const top = useTopInset(spacing.lg);
  const fCount = filterCount(filters);
  const feed = useExploreFeed(exploreTab, filters);
  const { blocks = [], total = 0, curated = true, fallback = false } = feed.data ?? {};
  const refresh = usePullRefresh(feed);
  const setFilters = (patch: Partial<ExploreFilters>) => set({ filters: { ...filters, ...patch } });

  const active = [
    ...(filters.sort !== 'rec' ? [{ label: `Sort: ${SORTS.find((s) => s.key === filters.sort)!.label}`, remove: () => setFilters({ sort: 'rec' }) }] : []),
    ...(filters.lens !== 'any' ? [{ label: LENSES.find((l) => l.key === filters.lens)!.label, remove: () => setFilters({ lens: 'any' }) }] : []),
    ...filters.cats.map((c) => ({ label: c, remove: () => setFilters({ cats: filters.cats.filter((x) => x !== c) }) })),
    ...(filters.free ? [{ label: 'Free events only', remove: () => setFilters({ free: false }) }] : []),
    ...(filters.inApp ? [{ label: 'In-app booking only', remove: () => setFilters({ inApp: false }) }] : []),
  ];

  return (
    <Screen>
      {/* Header: location, Ask WHA, filter, segments */}
      <View style={[styles.header, { paddingTop: top }]}>
        <Tap onPress={() => router.push('/location')} accessibilityLabel={`Change location, currently ${city}`} style={styles.city}>
          <AppText variant="eyebrow" color="link">
            What’s happening in
          </AppText>
          <View style={styles.cityRow}>
            <AppText variant="screenTitle">{city}</AppText>
            <Icon name="chevronDown" size={size.iconMd} strokeWidth={2.6} />
          </View>
        </Tap>
        <View style={styles.askRow}>
          <View style={styles.ask}>
            <Tap onPress={() => router.push('/ask')} accessibilityLabel="Ask WHA" style={styles.askTap}>
              <Icon name="sparkle" size={size.icon} color="accent" />
              <AppText variant="bodyLg" color="inkMuted" numberOfLines={1} style={styles.flex}>
                Ask WHA anything…
              </AppText>
            </Tap>
            <Tap onPress={() => router.push({ pathname: '/ask', params: { voice: '1' } })} accessibilityLabel="Ask by voice" style={styles.mic}>
              <Icon name="mic" size={size.icon} />
            </Tap>
          </View>
          <Tap onPress={() => setFilterOpen(true)} accessibilityLabel={fCount ? `Filters, ${fCount} on` : 'Filters'} style={[styles.filterBtn, fCount > 0 && styles.filterOn]}>
            <Icon name="sliders" size={size.iconMd} />
            {fCount ? (
              <View style={styles.filterBadge}>
                <CountBadge count={fCount} bordered />
              </View>
            ) : null}
          </Tap>
        </View>
        <View style={styles.segs} accessibilityRole="tablist">
          {SEGMENTS.map((s) => {
            const on = s.key === exploreTab;
            return (
              <Tap key={s.key} accessibilityRole="tab" accessibilityState={{ selected: on }} onPress={() => pickTab(s.key)} style={[styles.seg, on && styles.segOn]}>
                <AppText variant="rowTitle" color={on ? 'ink' : 'inkFaint'}>
                  {s.label}
                </AppText>
              </Tap>
            );
          })}
        </View>
      </View>

      <ScrollView
        ref={list}
        style={styles.flex}
        contentContainerStyle={{ paddingBottom: NAV_CLEARANCE }}
        showsVerticalScrollIndicator={false}
        refreshControl={refresh}
      >
        {active.length ? (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.activeRow}>
            {active.map((a) => (
              <View key={a.label} style={styles.activeChip}>
                <AppText variant="caption" weight="semibold">
                  {a.label}
                </AppText>
                <Tap onPress={a.remove} accessibilityLabel={`Remove filter: ${a.label}`} style={styles.activeX}>
                  <Icon name="close" size={11} strokeWidth={2.6} />
                </Tap>
              </View>
            ))}
          </ScrollView>
        ) : null}
        {feed.isPending ? <Skeleton kind="cards" count={2} /> : null}
        {feed.isError && !feed.data ? <ErrorNote error={feed.error} onRetry={() => feed.refetch()} /> : null}
        {feed.data && !curated && (total === 0 || fallback) ? (
          <View style={styles.empty} accessibilityRole="alert">
            <Icon name="search" size={size.icon} color="inkMuted" strokeWidth={2} />
            <AppText variant="bodySm" color="inkSoft" style={styles.flex}>
              No exact matches for your filters. Here’s what’s popular near you.
            </AppText>
            <Tap onPress={() => set({ filters: DEFAULT_FILTERS })} style={styles.clear}>
              <AppText variant="bodySm" weight="semibold" color="link">
                Clear filters
              </AppText>
            </Tap>
          </View>
        ) : null}
        {blocks.map((b, i) => (
          <Block key={`${b.type}-${b.title}-${i}`} block={b} />
        ))}
        {feed.data ? (
          <AppText variant="bodySm" color="inkMuted" align="center" style={styles.caught}>
            You’re all caught up
          </AppText>
        ) : null}
      </ScrollView>

      <FilterSheet
        visible={filterOpen}
        onClose={() => setFilterOpen(false)}
        count={total}
        loading={feed.isFetching}
        filters={filters}
        onChange={setFilters}
        onReset={() => {
          set({ filters: DEFAULT_FILTERS });
          setFilterOpen(false);
        }}
      />
    </Screen>
  );
}

// ---------- feed blocks ----------

function Block({ block }: { block: FeedBlock }) {
  switch (block.type) {
    case 'day':
      return (
        <View style={styles.day}>
          <SectionHeader title={block.title} sub={block.sub} />
          {block.items.map((c) => (
            <BigCard key={`${c.ref.kind}-${c.id}`} card={c} />
          ))}
        </View>
      );
    case 'featured':
      return (
        <Rail style={styles.featuredRail}>
          {block.items.map((c) => (
            <FeaturedCard key={`${c.ref.kind}-${c.id}`} card={c} />
          ))}
        </Rail>
      );
    case 'collections':
      return (
        <View style={styles.section}>
          <SectionHeader title={block.title} sub={block.sub} style={styles.pad} />
          <Rail gap={spacing.ml}>
            {block.items.map((c) => (
              <CollectionTile key={c.key} coll={c} />
            ))}
          </Rail>
        </View>
      );
    case 'top':
      return <TopList eyebrow={block.eyebrow} title={block.title} collection={block.collection} count={block.count} items={block.items} />;
    case 'rail':
      return (
        <View style={[styles.section, styles.railSection]}>
          <SectionHeader title={block.title} sub={block.sub} style={styles.pad} />
          <Rail>
            {block.items.map((c) => (
              <RailCard key={`${c.ref.kind}-${c.id}`} card={c} />
            ))}
          </Rail>
        </View>
      );
    case 'deals':
      return (
        <View style={[styles.section, styles.railSection]}>
          <SectionHeader title={block.title} action="My deals" onAction={() => router.push('/deals')} style={styles.pad} />
          <Rail gap={spacing.ml}>
            {block.items.map((d) => (
              <DealRailCard key={d.id} deal={d} />
            ))}
          </Rail>
        </View>
      );
  }
}

function Rail({ children, gap = spacing.lg, style }: { children: React.ReactNode; gap?: number; style?: object }) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} decelerationRate="fast" contentContainerStyle={[styles.rail, { gap }]} style={style}>
      {children}
    </ScrollView>
  );
}

function SignalPill({ card, small }: { card: FeedCard; small?: boolean }) {
  return (
    <View style={[styles.signal, small ? styles.signalSm : styles.signalLg]}>
      <Dot color={signalColor[card.kind]} />
      <AppText variant={small ? 'caption' : 'bodySm'} weight="semibold" numberOfLines={1}>
        {card.sig1}
      </AppText>
    </View>
  );
}

function BigCard({ card }: { card: FeedCard }) {
  // The heart sits over the photo but outside the card's own button: a button can't hold another (web).
  return (
    <View>
      <Tap onPress={() => openRef(card.ref, 'explore')} pressedOpacity={0.85} style={styles.big}>
        <Artwork img={card.img} focusY={card.focusY} icon={card.icon} label={card.kindLabel} radius={radius.x4} height={184}>
          {card.hasDate ? (
            <View style={styles.date}>
              <AppText variant="sectionTitle" lineHeight={22}>
                {card.day}
              </AppText>
              <AppText variant="caption" weight="bold" color="inkMuted" tracking="wider">
                {card.mon}
              </AppText>
            </View>
          ) : null}
          <SignalPill card={card} />
        </Artwork>
        <View style={styles.bigText}>
          <View style={styles.titleRow}>
            <AppText variant="cardTitle" style={styles.flex}>
              {card.title}
            </AppText>
            <AppText variant="rowTitle" lineHeight={23}>
              {card.right}
            </AppText>
          </View>
          <AppText variant="body" weight="medium" color="inkSoft" numberOfLines={1}>
            {card.line1}
          </AppText>
          <AppText variant="bodySm" weight="semibold" color="link">
            {card.sig2}
          </AppText>
        </View>
      </Tap>
      <View style={styles.heart}>
        <SaveButton id={card.id} title={card.title} kind={card.ref.kind} initial={card.saved} place={card.ref.kind === 'service' ? cardPlace(card) : undefined} />
      </View>
    </View>
  );
}

function FeaturedCard({ card }: { card: FeedCard }) {
  return (
    <Tap onPress={() => openRef(card.ref, 'explore')} pressedOpacity={0.85} style={styles.feat}>
      {card.img ? <AppImage source={card.img} focusY={card.focusY} /> : null}
      <LinearGradient colors={[alpha.navy0, alpha.navy88]} locations={[0.3, 1]} style={StyleSheet.absoluteFill} />
      <View style={styles.featTag}>
        <AppText variant="eyebrow" tracking="label">
          {card.tag}
        </AppText>
      </View>
      <View style={styles.featText}>
        <AppText variant="title" color="onPrimary">
          {card.title}
        </AppText>
        <AppText variant="bodySm" color="inkOnDarkMuted" numberOfLines={1}>
          {card.line1}
        </AppText>
        <AppText variant="bodySm" weight="bold" color="gold">
          {card.pitch}
        </AppText>
      </View>
    </Tap>
  );
}

function CollectionTile({ coll }: { coll: Collection }) {
  const count = coll.count;
  return (
    <Tap onPress={() => router.push({ pathname: '/collection/[key]', params: { key: coll.key } })} accessibilityLabel={`Open collection: ${coll.title}`} style={[styles.coll, { backgroundColor: coll.bg }]}>
      {coll.img ? <AppImage source={coll.img} /> : null}
      <LinearGradient colors={[alpha.navy0, alpha.navy75]} locations={[0.4, 1]} style={StyleSheet.absoluteFill} />
      <View style={styles.collText}>
        <AppText variant="railTitle" lineHeight={19} color="onPrimary">
          {coll.title}
        </AppText>
        <AppText variant="caption" color="inkOnDarkMuted">
          {`${count} ${count === 1 ? 'pick' : 'picks'}`}
        </AppText>
      </View>
    </Tap>
  );
}

function TopList({ eyebrow, title, collection, count, items }: { eyebrow: string; title: string; collection: string; count: number; items: FeedCard[] }) {
  const open = () => router.push({ pathname: '/collection/[key]', params: { key: collection } });
  return (
    <View style={styles.top}>
      <View style={styles.topHead}>
        <View style={styles.flex}>
          <AppText variant="eyebrow" tracking="eyebrow" color="link">
            {eyebrow}
          </AppText>
          <AppText variant="sectionTitle">{title}</AppText>
        </View>
        <Button label={`See all ${count}`} variant="outline" size="xs" onPress={open} />
      </View>
      {items.map((c, i) => (
        <RankRow
          key={c.id}
          n={c.rank ?? i + 1}
          title={c.title}
          meta={c.line1}
          sig={c.sig1}
          sigColor={c.kind === 'hot' ? colors.warning : colors.link}
          right={c.right}
          icon={c.icon}
          img={c.img}
          tileBg={colors.surfaceIce}
          tileInk={colors.accent}
          onPress={() => openRef(c.ref, 'explore')}
        />
      ))}
    </View>
  );
}

function RailCard({ card }: { card: FeedCard }) {
  return (
    <Tap onPress={() => openRef(card.ref, 'explore')} pressedOpacity={0.85} style={styles.railCard}>
      <Artwork img={card.img} focusY={card.focusY} icon={card.icon} label={card.kindLabel} radius={radius.x3} height={140}>
        {card.rank ? (
          <View style={styles.rank}>
            <AppText variant="subTitle" color="onPrimary">
              {card.rank}
            </AppText>
          </View>
        ) : null}
        <SignalPill card={card} small />
      </Artwork>
      <View style={styles.titleRow}>
        <AppText variant="railTitle" numberOfLines={1} style={styles.flex}>
          {card.title}
        </AppText>
        <AppText variant="body" weight="semibold">
          {card.right}
        </AppText>
      </View>
      <AppText variant="bodySm" color="inkMuted" numberOfLines={1} style={styles.tight}>
        {card.line1}
      </AppText>
      <AppText variant="bodySm" weight="semibold" color="link" style={styles.tight}>
        {card.sig2}
      </AppText>
    </Tap>
  );
}

function DealRailCard({ deal }: { deal: Deal }) {
  return (
    <Coupon variant="rail" big={deal.big} small={deal.small} onPress={() => openRef({ kind: 'service', id: deal.businessId }, 'deals')} style={styles.deal}>
      <AppText variant="body" weight="bold" numberOfLines={1}>
        {deal.title}
      </AppText>
      <AppText variant="caption" color="inkMuted" numberOfLines={1}>
        {deal.biz}
      </AppText>
      <AppText variant="caption" weight="semibold" color="warning">
        {deal.ends}
      </AppText>
    </Coupon>
  );
}

// ---------- filter sheet ----------

function FilterSheet({
  visible,
  onClose,
  count: n,
  loading,
  filters,
  onChange,
  onReset,
}: {
  visible: boolean;
  onClose: () => void;
  /** Matches for the current filters (from the feed). */
  count: number;
  loading: boolean;
  filters: ExploreFilters;
  onChange: (p: Partial<ExploreFilters>) => void;
  onReset: () => void;
}) {
  const categories = useCategories();
  const toggleCat = (c: string) => onChange({ cats: filters.cats.includes(c) ? filters.cats.filter((x) => x !== c) : [...filters.cats, c] });
  return (
    <Sheet
      visible={visible}
      onClose={onClose}
      title="Filters"
      gap={spacing.x3}
      footer={
        <View style={styles.footer}>
          <Button label="Reset" variant="outline" size="md" flex onPress={onReset} />
          <Button label={`Show ${n} ${n === 1 ? 'result' : 'results'}`} size="md" flex loading={loading} onPress={onClose} />
        </View>
      }
    >
      <View style={styles.fsec}>
        <GroupLabel>Sort by</GroupLabel>
        <View style={styles.wrap}>
          {SORTS.map((s) => (
            <Chip key={s.key} label={s.label} selected={filters.sort === s.key} onPress={() => onChange({ sort: s.key })} />
          ))}
        </View>
      </View>
      <View style={styles.fsec}>
        <GroupLabel>When</GroupLabel>
        <View style={styles.wrap}>
          {LENSES.map((l) => (
            <Chip key={l.key} label={l.label} selected={filters.lens === l.key} onPress={() => onChange({ lens: l.key })} />
          ))}
        </View>
      </View>
      <View style={styles.fsec}>
        <GroupLabel>Category</GroupLabel>
        <View style={styles.wrap}>
          {(categories.data ?? []).map((c) => (
            <Chip key={c.key} label={c.label} selected={filters.cats.includes(c.label)} onPress={() => toggleCat(c.label)} />
          ))}
        </View>
      </View>
      <View style={styles.switches}>
        {(
          [
            ['free', 'Free events only', 'Hide paid events and services'],
            ['inApp', 'In-app booking only', 'Events and services you can book and pay for in WHA'],
          ] as const
        ).map(([k, label, sub]) => (
          <SwitchRow key={k} label={label} sub={sub} value={filters[k]} onChange={(v) => onChange({ [k]: v })} />
        ))}
      </View>
    </Sheet>
  );
}

const CARD_W = 232;
const FEAT_W = 326;
const COLL_W = 142;
const DEAL_W = 272;

const styles = StyleSheet.create({
  flex: { flex: 1, minWidth: 0 },
  pad: { paddingHorizontal: gutter },
  header: { paddingHorizontal: gutter, gap: spacing.lg, backgroundColor: colors.surface, borderBottomWidth: size.hairline, borderBottomColor: colors.hairline },
  city: { alignSelf: 'flex-start', gap: spacing.xxs },
  cityRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  askRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  ask: {
    flex: 1,
    minWidth: 0,
    height: size.input,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingLeft: spacing.x2,
    paddingRight: spacing.sm,
    borderRadius: size.input / 2,
    borderWidth: size.border,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    ...shadows.card,
  },
  askTap: { flex: 1, minWidth: 0, height: '100%', flexDirection: 'row', alignItems: 'center', gap: spacing.ml },
  mic: { width: size.chip, height: size.chip, borderRadius: size.chip / 2, backgroundColor: colors.surfaceIce, alignItems: 'center', justifyContent: 'center' },
  filterBtn: { width: size.input, height: size.input, borderRadius: size.input / 2, borderWidth: size.border, borderColor: colors.border, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' },
  filterOn: { borderColor: colors.ink, backgroundColor: colors.surfaceSelected },
  filterBadge: { position: 'absolute', top: -spacing.xxs, right: -spacing.xxs },
  segs: { flexDirection: 'row', marginTop: spacing.xs, marginHorizontal: -gutter },
  seg: { flex: 1, height: size.touch, alignItems: 'center', justifyContent: 'center', borderBottomWidth: 2.5, borderBottomColor: alpha.transparent },
  segOn: { borderBottomColor: colors.ink },
  activeRow: { gap: spacing.sm, paddingHorizontal: gutter, paddingTop: spacing.lg },
  activeChip: {
    height: size.chipXs,
    paddingLeft: spacing.ml,
    paddingRight: spacing.xxs,
    borderRadius: size.chipXs / 2,
    backgroundColor: colors.surfaceSelected,
    borderWidth: size.hairline,
    borderColor: colors.borderBlue,
    flexDirection: 'row',
    alignItems: 'center',
  },
  activeX: { width: spacing.x6, height: spacing.x6, alignItems: 'center', justifyContent: 'center' },
  empty: { marginTop: spacing.xl, marginHorizontal: gutter, paddingVertical: spacing.ml, paddingHorizontal: spacing.lg, borderRadius: radius.x2, backgroundColor: colors.surfaceSoft, flexDirection: 'row', alignItems: 'center', gap: spacing.ml },
  clear: { height: size.chipSm, paddingHorizontal: spacing.xs, justifyContent: 'center' },
  caught: { marginTop: spacing.x7 },
  day: { paddingHorizontal: gutter, marginTop: spacing.x3, gap: spacing.xl },
  section: { marginTop: spacing.x7, gap: spacing.lg },
  railSection: { marginTop: spacing.x6 },
  featuredRail: { marginTop: spacing.x2 },
  rail: { paddingHorizontal: gutter, paddingBottom: spacing.xs },
  big: { gap: spacing.ml },
  date: { position: 'absolute', top: spacing.lg, left: spacing.lg, width: size.input, paddingVertical: spacing.sm, borderRadius: radius.xl, backgroundColor: colors.surface, alignItems: 'center' },
  signal: { position: 'absolute', flexDirection: 'row', alignItems: 'center', gap: 7, paddingLeft: spacing.ml, paddingRight: 11, backgroundColor: alpha.white96, ...shadows.chip },
  signalLg: { left: spacing.lg, bottom: spacing.lg, height: size.chipXs, borderRadius: size.chipXs / 2 },
  signalSm: { left: spacing.md, bottom: spacing.md, height: 26, borderRadius: radius.x2 },
  heart: { position: 'absolute', top: spacing.lg, right: spacing.lg },
  bigText: { paddingHorizontal: spacing.xxs, gap: 3 },
  titleRow: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: spacing.ml },
  feat: { width: FEAT_W, height: 228, borderRadius: radius.x6, overflow: 'hidden', backgroundColor: colors.surfaceDark },
  featTag: { position: 'absolute', top: spacing.xl, left: spacing.xl, height: 26, paddingHorizontal: spacing.ml, borderRadius: 13, backgroundColor: colors.surface, justifyContent: 'center' },
  featText: { position: 'absolute', left: spacing.x2, right: spacing.x2, bottom: spacing.xl, gap: spacing.xs },
  coll: { width: COLL_W, height: 180, borderRadius: radius.x4, overflow: 'hidden' },
  collText: { position: 'absolute', left: spacing.lg, right: spacing.lg, bottom: spacing.lg, gap: spacing.xxs },
  top: { marginTop: spacing.x7, marginHorizontal: gutter, paddingTop: spacing.x2, paddingHorizontal: spacing.x2, paddingBottom: spacing.sm, borderRadius: radius.x6, backgroundColor: colors.surfaceSoft },
  topHead: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.ml, marginBottom: spacing.sm },
  railCard: { width: CARD_W, gap: spacing.md },
  rank: { position: 'absolute', zIndex: 2, top: spacing.md, left: spacing.md, width: 34, height: 34, borderRadius: 17, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  tight: { marginTop: -spacing.xs },
  deal: { width: DEAL_W },
  footer: { flexDirection: 'row', gap: spacing.ml },
  fsec: { gap: spacing.ml },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md },
  switches: { borderTopWidth: size.hairline, borderTopColor: colors.hairline },
});
