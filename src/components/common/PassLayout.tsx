import { useRef, useState, type ReactNode } from 'react';
import { ScrollView, StyleSheet, View, type StyleProp, type ViewStyle, type LayoutChangeEvent, type NativeScrollEvent, type NativeSyntheticEvent, type ScrollViewInstance } from 'react-native';
import { router } from 'expo-router';
import type { ImageSource } from '@/assets/images';
import { AppText, Icon, IconButton, Tap, UnderlineTabs, useBottomInset, useTopInset, type TabItem } from '@/components/ui';
import { Artwork } from './Artwork';
import { alpha, colors, gutter, radius, shadows, size, spacing, type IconName } from '@/theme';

export type PassAction = { label: string; icon: IconName; on?: boolean; onPress: () => void };

export type PassLayoutProps<K extends string> = {
  /** "Order #WHA-30915" / "Booking ref #…" */
  refLabel: string;
  status: string;
  /** Green when confirmed, blue-grey once refunded or cancelled. */
  statusOk: boolean;
  title: string;
  sub: string;
  actions: PassAction[];
  tabs: TabItem<K>[];
  tab: K;
  onTab: (k: K) => void;
  children: ReactNode;
  onBack?: () => void;
};

const SOLID_AT = 200;
const CIRCLE = size.avatar;

/** Ticket / booking pass page: status, title, quick actions, pinned tabs and a bar that fades in on scroll (TicketView, Booking). */
export function PassLayout<K extends string>({ refLabel, status, statusOk, title, sub, actions, tabs, tab, onTab, children, onBack }: PassLayoutProps<K>) {
  const top = useTopInset(spacing.xs);
  const bottom = useBottomInset(spacing.x10);
  const barH = top + size.touch + spacing.xs;
  const [solid, setSolid] = useState(false);
  const [pinned, setPinned] = useState(false);
  const scroll = useRef<ScrollViewInstance>(null);
  const tabsY = useRef(0);
  const back = onBack ?? (() => (router.canGoBack() ? router.back() : router.navigate('/activity')));

  const onScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const y = e.nativeEvent.contentOffset.y;
    if (y > SOLID_AT !== solid) setSolid(y > SOLID_AT);
    const pin = y >= tabsY.current - barH;
    if (pin !== pinned) setPinned(pin);
  };
  const onTabsLayout = (e: LayoutChangeEvent) => {
    tabsY.current = e.nativeEvent.layout.y;
  };
  const pick = (k: K) => {
    onTab(k);
    if (pinned) scroll.current?.scrollTo({ y: tabsY.current - barH, animated: false });
  };
  const tabBar = <UnderlineTabs items={tabs} value={tab} onChange={pick} style={styles.tabs} />;

  return (
    <>
      <ScrollView ref={scroll} onScroll={onScroll} scrollEventThrottle={16} showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: bottom }}>
        <View style={[styles.head, { paddingTop: top }]}>
          <View style={styles.topRow}>
            <IconButton icon="chevronLeft" iconSize={size.iconLg} accessibilityLabel="Back to activity" onPress={back} style={styles.back} />
            <AppText variant="bodySm" color="inkMuted">
              {refLabel}
            </AppText>
          </View>
          <View style={styles.titles}>
            <View style={[styles.status, statusOk ? styles.statusOk : styles.statusOff]}>
              <View style={[styles.dot, { backgroundColor: statusOk ? colors.successStrong : colors.ink }]} />
              <AppText variant="bodySm" weight="bold" color={statusOk ? 'successStrong' : 'ink'}>
                {status}
              </AppText>
            </View>
            <AppText variant="hero" size="title" lineHeight={32} tracking="tight">
              {title}
            </AppText>
            <AppText variant="bodyLg" color="inkMuted">
              {sub}
            </AppText>
          </View>
          <View style={styles.actions}>
            {actions.map((a) => (
              <Tap key={a.label} accessibilityLabel={a.label} onPress={a.onPress} style={styles.action}>
                <View style={[styles.circle, a.on && styles.circleOn]}>
                  <Icon name={a.on ? 'check' : a.icon} size={size.iconMd} color={a.on ? 'success' : 'ink'} />
                </View>
                <AppText variant="caption" weight="semibold">
                  {a.label}
                </AppText>
              </Tap>
            ))}
          </View>
        </View>
        <View onLayout={onTabsLayout}>{tabBar}</View>
        <View style={styles.body}>{children}</View>
      </ScrollView>

      {pinned ? <View style={[styles.pinned, { top: barH }]}>{tabBar}</View> : null}
      <View pointerEvents={solid ? 'auto' : 'none'} style={[styles.bar, { paddingTop: top, height: barH }, !solid && styles.hidden]}>
        <IconButton icon="chevronLeft" iconSize={size.iconLg} accessibilityLabel="Back to activity" onPress={back} style={styles.back} />
        <AppText variant="railTitle" numberOfLines={1} style={styles.flex}>
          {title}
        </AppText>
      </View>
    </>
  );
}

/** White card of icon + title + sub lines (date, venue, holder). */
export function PassDetails({ rows }: { rows: { icon: IconName; title: string; sub: string }[] }) {
  return (
    <View style={styles.card}>
      {rows.map((r, i) => (
        <View key={r.title} style={[styles.line, i < rows.length - 1 && styles.lineBorder]}>
          <Icon name={r.icon} size={size.iconMd} color="inkMuted" />
          <View style={styles.flex}>
            <AppText variant="rowTitle">{r.title}</AppText>
            <AppText variant="bodySm" color="inkMuted">
              {r.sub}
            </AppText>
          </View>
        </View>
      ))}
    </View>
  );
}

export type PassCardProps = {
  /** Top band content (above the perforation). */
  head: ReactNode;
  headHeight: number;
  /** Void stamp ("REFUNDED", "CANCELLED") over the bottom half, `top` px from the perforation. */
  stamp?: { label: string; top: number };
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
};

/** Ticket-style card: navy top edge, dashed perforation with side notches, centred bottom (TicketView, Booking). */
export function PassCard({ head, headHeight, stamp, children, style }: PassCardProps) {
  return (
    <View style={[styles.pass, style]}>
      <View style={[styles.passHead, { height: headHeight }]}>{head}</View>
      <View style={styles.perf}>
        <View style={[styles.notch, styles.notchL]} />
        <View style={[styles.notch, styles.notchR]} />
      </View>
      <View style={styles.passBody}>
        {children}
        {stamp ? (
          <View style={[styles.stamp, { top: stamp.top }]}>
            <AppText variant="label" size="body" weight="bold" tracking="eyebrow">
              {stamp.label}
            </AppText>
          </View>
        ) : null}
      </View>
    </View>
  );
}

/** Row of small caps labels over values (DATE / TIME / ENTRY…). */
export function PassFields({ fields, center }: { fields: [string, string][]; center?: boolean }) {
  return (
    <View style={styles.fields}>
      {fields.map(([l, v]) => (
        <View key={l} style={[styles.field, center && styles.fieldCenter]}>
          <AppText variant="label" size="tiny" tracking="labelWide" color="inkFaint">
            {l}
          </AppText>
          <AppText variant="caption" weight="semibold" numberOfLines={1}>
            {v}
          </AppText>
        </View>
      ))}
    </View>
  );
}

/** Card linking back to the event or business (thumb, title, sub, chevron). */
export function PassLink({ img, focusY, icon, title, sub, onPress }: { img?: ImageSource | null; focusY?: number; icon: IconName; title: string; sub: string; onPress: () => void }) {
  return (
    <Tap onPress={onPress} style={styles.link}>
      <Artwork img={img} focusY={focusY} icon={icon} iconSize={size.iconLg} radius={radius.x2} width={LINK_THUMB} height={LINK_THUMB} />
      <View style={styles.flex}>
        <AppText variant="rowTitleLg" weight="bold" numberOfLines={1}>
          {title}
        </AppText>
        <AppText variant="bodySm" color="inkMuted">
          {sub}
        </AppText>
      </View>
      <Icon name="chevronRight" size={size.icon} color="inkFaint" />
    </Tap>
  );
}

/** Small round download status at the end of a file row (download → done). */
export function DoneCircle({ on }: { on: boolean }) {
  return (
    <View style={[styles.done, on && styles.doneOn]}>
      <Icon name={on ? 'check' : 'download'} size={size.iconSm + 2} color={on ? 'success' : 'ink'} />
    </View>
  );
}

const LINK_THUMB = 56;
const NOTCH = 28;

const styles = StyleSheet.create({
  pass: { borderRadius: radius.x4, backgroundColor: colors.surface, ...shadows.card },
  passHead: { paddingTop: spacing.x2, paddingHorizontal: spacing.x4, borderTopWidth: spacing.xs, borderTopColor: colors.primary, borderTopLeftRadius: radius.x4, borderTopRightRadius: radius.x4 },
  perf: { height: 0, marginHorizontal: spacing.x4, borderTopWidth: 2, borderTopColor: colors.disabled, borderStyle: 'dashed' },
  notch: { position: 'absolute', top: -NOTCH / 2 - 1, width: NOTCH, height: NOTCH, borderRadius: NOTCH / 2, backgroundColor: colors.surfaceSoft },
  notchL: { left: -spacing.x4 - NOTCH / 2 },
  notchR: { right: -spacing.x4 - NOTCH / 2 },
  passBody: { paddingTop: spacing.x3, paddingHorizontal: spacing.x4, paddingBottom: spacing.x5, alignItems: 'center', gap: spacing.lg },
  stamp: { position: 'absolute', alignSelf: 'center', borderWidth: 2, borderColor: colors.ink, borderRadius: radius.ml, paddingVertical: spacing.sm, paddingHorizontal: spacing.xl, backgroundColor: alpha.white90, transform: [{ rotate: '-12deg' }] },
  fields: { flexDirection: 'row', gap: spacing.md, alignSelf: 'stretch' },
  field: { flex: 1, minWidth: 0, gap: spacing.xxs },
  fieldCenter: { alignItems: 'center' },
  link: { backgroundColor: colors.surface, borderWidth: size.hairline, borderColor: colors.hairline, borderRadius: radius.x4, padding: spacing.lg, flexDirection: 'row', alignItems: 'center', gap: spacing.lg },
  done: { width: size.chipSm, height: size.chipSm, borderRadius: size.chipSm / 2, backgroundColor: colors.surfaceMuted, alignItems: 'center', justifyContent: 'center' },
  doneOn: { backgroundColor: colors.successSoft },
  flex: { flex: 1, minWidth: 0, gap: spacing.xxs },
  head: { backgroundColor: colors.surface, paddingHorizontal: gutter, paddingBottom: spacing.sm, gap: spacing.x2 },
  topRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  back: { marginLeft: -spacing.ml },
  titles: { gap: spacing.md },
  status: { alignSelf: 'flex-start', height: spacing.x8, paddingHorizontal: spacing.lg, borderRadius: spacing.x8 / 2, flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  statusOk: { backgroundColor: colors.successSoft },
  statusOff: { backgroundColor: colors.surfaceSelected },
  dot: { width: 7, height: 7, borderRadius: 3.5 },
  actions: { flexDirection: 'row', gap: spacing.sm },
  action: { flex: 1, minWidth: 0, alignItems: 'center', gap: spacing.sm },
  circle: { width: CIRCLE, height: CIRCLE, borderRadius: CIRCLE / 2, backgroundColor: colors.surfaceSelected, alignItems: 'center', justifyContent: 'center' },
  circleOn: { backgroundColor: colors.successSoft },
  tabs: { paddingHorizontal: gutter, gap: spacing.x5, backgroundColor: colors.surface, borderBottomWidth: size.hairline, borderBottomColor: colors.border },
  body: { paddingTop: spacing.x3, paddingHorizontal: gutter, gap: spacing.x2 },
  pinned: { position: 'absolute', left: 0, right: 0, zIndex: 2 },
  bar: { position: 'absolute', top: 0, left: 0, right: 0, zIndex: 3, backgroundColor: colors.surface, paddingHorizontal: gutter, flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  hidden: { opacity: 0 },
  card: { backgroundColor: colors.surface, borderWidth: size.hairline, borderColor: colors.hairline, borderRadius: radius.x4, paddingVertical: spacing.xs, paddingHorizontal: spacing.x2 },
  line: { flexDirection: 'row', gap: spacing.lg, paddingVertical: spacing.xl },
  lineBorder: { borderBottomWidth: size.hairline, borderBottomColor: colors.hairline },
});
