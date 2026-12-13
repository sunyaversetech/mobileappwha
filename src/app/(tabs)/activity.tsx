import { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { useMyBookings } from '@/api/hooks/useBookings';
import { useMyRatings } from '@/api/hooks/useReviews';
import { useMyTickets } from '@/api/hooks/useTickets';
import { Artwork } from '@/components/common/Artwork';
import { LoadState, combineQueries } from '@/components/common/LoadState';
import { NAV_CLEARANCE } from '@/components/navigation/FloatingNav';
import { AppText, Button, Chip, Dot, Icon, Screen, ScrollBody, TabHeader, Tap, UnderlineTabs } from '@/components/ui';
import { JUST_BOOKED, buildActivity, type ActivityEntry, type ActivityType } from '@/data/activity';
import { usePullRefresh } from '@/lib/usePullRefresh';
import { useApp } from '@/store/AppStore';
import { alpha, colors, gutter, palette, radius, size, spacing } from '@/theme';

type Filter = 'All' | ActivityType;
const FILTERS: Filter[] = ['All', 'Tickets', 'Bookings'];
const THUMB = 72;
const NEXT_H = 200;

/** Activity tab — upcoming and past tickets and bookings (MyTickets). */
export default function Activity() {
  const { booked, signedIn } = useApp();
  const [tab, setTab] = useState<'up' | 'past'>('up');
  const [filter, setFilter] = useState<Filter>('All');
  const up = tab === 'up';

  const tickets = useMyTickets();
  const bookings = useMyBookings(up ? 'upcoming' : 'past');
  const query = combineQueries(tickets, bookings);
  const refresh = usePullRefresh(tickets, bookings);
  const syncing = tickets.isFetching || bookings.isFetching;
  const all = useMemo(
    () => buildActivity({ tickets: tickets.data ?? [], bookings: bookings.data?.pages.flatMap((p) => p.items) ?? [], up, justBooked: booked, syncing }),
    [tickets.data, bookings.data, up, booked, syncing],
  );
  const rids = useMemo(() => [...new Set(all.flatMap((x) => (x.rid ? [x.rid] : [])))], [all]);
  const given = useMyRatings(rids).ratings;

  const list = all.filter((x) => filter === 'All' || x.type === filter);
  const next = up && filter === 'All' ? list.find((x) => x.grp !== JUST_BOOKED) : undefined;
  const rest = next ? list.filter((x) => x !== next) : list;
  const groups: { title: string; items: ActivityEntry[] }[] = [];
  rest.forEach((x) => {
    const g = groups.find((y) => y.title === x.grp);
    if (g) g.items.push(x);
    else groups.push({ title: x.grp, items: [x] });
  });

  return (
    <Screen>
      <TabHeader title="Activity">
        <UnderlineTabs
          items={[
            { key: 'up', label: 'Upcoming' },
            { key: 'past', label: 'Past' },
          ]}
          value={tab}
          onChange={setTab}
        />
      </TabHeader>
      <ScrollBody padTop={spacing.x2} padBottom={NAV_CLEARANCE} gap={spacing.x2} refreshControl={signedIn ? refresh : undefined}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.bleed} contentContainerStyle={styles.chips}>
          {FILTERS.map((f) => (
            <Chip key={f} label={f} tone="medium" selected={filter === f} onPress={() => setFilter(f)} />
          ))}
        </ScrollView>

        <LoadState query={query} style={styles.empty}>
          {next ? (
            <Tap onPress={() => router.push(next.href)} pressedOpacity={0.85} style={styles.next}>
              <Artwork img={next.img} focusY={next.focusY} icon={next.icon ?? 'ticket'} radius={0} style={StyleSheet.absoluteFill} />
              <LinearGradient colors={[alpha.navy0, alpha.navy88]} locations={[0.25, 1]} style={StyleSheet.absoluteFill} />
              <View style={styles.nextTag}>
                <AppText variant="caption" weight="bold">{`Next up · ${next.when}`}</AppText>
              </View>
              <View style={styles.nextBottom}>
                <View style={styles.flex}>
                  <AppText variant="sectionTitle" lineHeight={24} color="onPrimary">
                    {next.title}
                  </AppText>
                  <AppText variant="bodySm" color={palette.blue100}>
                    {next.meta}
                  </AppText>
                </View>
                <View style={styles.nextCta}>
                  <AppText variant="bodySm" weight="bold">
                    {next.cta}
                  </AppText>
                </View>
              </View>
            </Tap>
          ) : null}

          {groups.map((g) => (
            <View key={g.title} style={styles.group}>
              <AppText variant="cardTitle" style={styles.groupTitle}>
                {g.title}
              </AppText>
              {g.items.map((t) => {
                const stars = t.rid ? given[t.rid] : undefined;
                const canReview = !t.up && !t.cancelled && !!t.rid && !stars;
                return (
                  <View key={t.id} style={styles.item}>
                    <Tap onPress={() => router.push(t.href)} style={[styles.row, t.cancelled && styles.dim]}>
                      <Artwork img={t.img} focusY={t.focusY} icon={t.icon ?? 'ticket'} iconSize={size.iconXl} radius={radius.x3} width={THUMB} height={THUMB} />
                      <View style={styles.rowText}>
                        <View style={styles.kind}>
                          <Dot size={7} color={t.cancelled ? colors.ink : t.up ? colors.success : colors.inkFaint} />
                          <AppText variant="caption" weight="semibold" color="inkMuted">{`${t.kind} · ${t.status}`}</AppText>
                        </View>
                        <AppText variant="rowTitleLg" weight="bold" lineHeight={20}>
                          {t.title}
                        </AppText>
                        <AppText variant="bodySm" color="inkMuted" numberOfLines={1}>
                          {t.meta}
                        </AppText>
                      </View>
                      <Icon name="chevronRight" size={size.icon} color="inkFaint" />
                    </Tap>
                    {!t.up ? (
                      <View style={styles.actions}>
                        {canReview ? (
                          <Tap onPress={() => router.push({ pathname: '/write-review', params: { business: t.rid } })} style={[styles.action, styles.actionDark]}>
                            <Icon name="starFilled" size={13} color="wattle" />
                            <AppText variant="caption" weight="semibold" color="onPrimary">
                              Leave a review
                            </AppText>
                          </Tap>
                        ) : null}
                        {stars ? (
                          <Tap onPress={() => t.again && router.push(t.again)} style={[styles.action, styles.actionOutline]}>
                            <Icon name="starFilled" size={13} color="wattle" />
                            <AppText variant="caption" weight="semibold">{`You rated ${stars} · View`}</AppText>
                          </Tap>
                        ) : null}
                        {t.again ? (
                          <Tap onPress={() => t.again && router.push(t.again)} style={[styles.action, styles.actionSoft]}>
                            <AppText variant="caption" weight="semibold">
                              {t.againLabel ?? 'Book again'}
                            </AppText>
                          </Tap>
                        ) : null}
                      </View>
                    ) : null}
                  </View>
                );
              })}
            </View>
          ))}

          {bookings.hasNextPage && filter !== 'Tickets' ? (
            <Button label="Show more" variant="outline" size="sm" loading={bookings.isFetchingNextPage} onPress={() => bookings.fetchNextPage()} style={styles.more} />
          ) : null}

          {list.length === 0 ? (
            <View style={styles.empty}>
              <AppText variant="cardTitle">Nothing here yet</AppText>
              <AppText variant="body" color="inkMuted" align="center">
                {!signedIn
                  ? 'Log in to see your bookings and tickets.'
                  : up
                    ? 'Book an event or service and it will show up here.'
                    : 'Your past bookings and tickets will appear here.'}
              </AppText>
              {signedIn ? (
                <Button label="Explore" size="sm" onPress={() => router.navigate('/explore')} style={styles.emptyBtn} />
              ) : (
                <Button label="Log in" size="sm" onPress={() => router.push('/auth')} style={styles.emptyBtn} />
              )}
            </View>
          ) : null}
        </LoadState>
      </ScrollBody>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, minWidth: 0, gap: 3 },
  bleed: { marginHorizontal: -gutter, flexGrow: 0 },
  chips: { gap: spacing.md, paddingHorizontal: gutter },
  next: { height: NEXT_H, borderRadius: radius.x5, overflow: 'hidden' },
  nextTag: { position: 'absolute', top: spacing.lg, left: spacing.lg, height: size.chipXs, paddingHorizontal: spacing.lg, borderRadius: size.chipXs / 2, backgroundColor: colors.surface, justifyContent: 'center' },
  nextBottom: { position: 'absolute', left: spacing.x2, right: spacing.x2, bottom: spacing.xl, flexDirection: 'row', alignItems: 'flex-end', gap: spacing.lg },
  nextCta: { height: size.chip, paddingHorizontal: spacing.xl, borderRadius: size.chip / 2, backgroundColor: colors.surface, justifyContent: 'center' },
  group: { gap: spacing.x2 },
  groupTitle: { marginTop: spacing.sm },
  item: { gap: spacing.md },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.xl, paddingVertical: spacing.xs },
  dim: { opacity: 0.55 },
  rowText: { flex: 1, minWidth: 0, gap: 3 },
  kind: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  actions: { flexDirection: 'row', gap: spacing.md, paddingLeft: THUMB + spacing.xl, marginTop: -spacing.xs },
  action: { height: size.chipMd, paddingHorizontal: spacing.lg, borderRadius: size.chipMd / 2, flexDirection: 'row', alignItems: 'center', gap: 5 },
  actionDark: { backgroundColor: colors.primary },
  actionOutline: { borderWidth: size.hairline, borderColor: colors.border },
  actionSoft: { backgroundColor: colors.surfaceMuted },
  empty: { paddingVertical: spacing.x14, paddingHorizontal: spacing.lg, alignItems: 'center', gap: spacing.md },
  emptyBtn: { marginTop: spacing.md },
  more: { alignSelf: 'center' },
});
