import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { AppText, Button, Chip, Header, Icon, Screen, ScrollBody, Sheet, Tap } from '@/components/ui';
import { usePoints } from '@/api/hooks/useAccount';
import type { PointsEntry } from '@/api/services/account';
import { LoadState } from '@/components/common/LoadState';
import { pointsValue } from '@/data/rewards';
import { usePullRefresh } from '@/lib/usePullRefresh';
import { useApp } from '@/store/AppStore';
import { colors, palette, radius, size, spacing, type IconName } from '@/theme';

type Filter = 'All' | 'Earned' | 'On the way' | 'Used';
const FILTERS: Record<Filter, (h: PointsEntry) => boolean> = {
  All: () => true,
  Earned: (h) => h.kind === 'earned',
  'On the way': (h) => h.kind === 'pending',
  Used: (h) => h.kind === 'used',
};
const KIND: Record<PointsEntry['kind'], { bg: string; col: string; icon: IconName }> = {
  used: { bg: palette.gray50, col: colors.inkSoft, icon: 'arrowDown' },
  pending: { bg: palette.amber25, col: palette.amber700, icon: 'clockCircle' },
  earned: { bg: colors.successSoft, col: colors.success, icon: 'arrowUp' },
};
const STEPS = [
  ['Book and pay on WHA', 'Events, classes and services you pay for in the app all count.'],
  ['Get 1% back as points', 'Every A$1 you pay earns 1 point. A$93.90 earns 93 points.'],
  ['Use them at checkout', '100 points = A$1 off. Turn on “Use my points” when you pay.'],
];
const fmt = (n: number) => n.toLocaleString('en-AU');
const shortDate = (iso: string) => new Date(iso).toLocaleDateString('en-AU', { day: 'numeric', month: 'short' });

/** WHA Rewards balance and points history. */
export default function Rewards() {
  const { signedIn } = useApp();
  const q = usePoints();
  const refresh = usePullRefresh(q);
  const [filter, setFilter] = useState<Filter>('All');
  const [how, setHow] = useState(false);
  const history = q.data?.history ?? [];
  const points = q.data?.balance ?? 0;
  const pending = q.data?.pending ?? 0;
  const used = -history.filter((h) => h.kind === 'used').reduce((a, h) => a + h.pts, 0);
  const shown = history.filter(FILTERS[filter]);

  return (
    <Screen>
      <Header
        title="Rewards"
        large
        border={false}
        right={
          <Tap onPress={() => setHow(true)}>
            <AppText variant="body" weight="semibold" color="link">
              How it works
            </AppText>
          </Tap>
        }
      />
      <ScrollBody padTop={spacing.xs} gap={spacing.x3} refreshControl={signedIn ? refresh : undefined}>
        <View style={styles.card}>
          <View style={styles.cardTop}>
            <AppText variant="eyebrow" tracking="label" color="link">
              WHA Rewards
            </AppText>
            <View style={styles.back}>
              <AppText variant="caption" weight="bold" color="success">
                1% back
              </AppText>
            </View>
          </View>
          <View>
            <View style={styles.balRow}>
              <AppText variant="hero" size="heroLg" lineHeight={48} style={styles.bal}>
                {fmt(points)}
              </AppText>
              <AppText variant="rowTitleLg">points</AppText>
            </View>
            <AppText variant="bodyLg" color="inkSoft">
              Worth{' '}
              <AppText variant="bodyLg" weight="bold">
                {pointsValue(points)}
              </AppText>{' '}
              off your next booking
            </AppText>
          </View>
          <View style={styles.stats}>
            {[
              ['On the way', `${fmt(pending)} pts`],
              ['Saved so far', pointsValue(used)],
            ].map(([l, v]) => (
              <View key={l} style={styles.stat}>
                <AppText variant="caption" color="inkMuted">
                  {l}
                </AppText>
                <AppText variant="rowTitleLg" weight="bold">
                  {v}
                </AppText>
              </View>
            ))}
          </View>
          <Button label="Use points on a booking" size="md" block onPress={() => router.navigate('/explore')} />
        </View>

        <View style={styles.section}>
          <AppText variant="cardTitle">Points history</AppText>
          <View style={styles.chips}>
            {(Object.keys(FILTERS) as Filter[]).map((f) => (
              <Chip key={f} label={f} tone="medium" selected={filter === f} onPress={() => setFilter(f)} />
            ))}
          </View>
          <LoadState
            query={q}
            empty={{ when: !shown.length, icon: 'points', title: signedIn ? 'No points here yet' : 'Log in to collect points', body: signedIn ? 'Points from tickets and bookings you pay for in the app show up here.' : undefined }}
          >
            {shown.map((h) => {
              const k = KIND[h.kind];
              return (
                <View key={h.id} style={styles.row}>
                  <View style={[styles.icon, { backgroundColor: k.bg }]}>
                    <Icon name={k.icon} size={size.icon} color={k.col} />
                  </View>
                  <View style={styles.flex}>
                    <AppText variant="rowTitle" numberOfLines={1}>
                      {h.title}
                    </AppText>
                    <AppText variant="caption" color="inkMuted" lineHeight={17}>
                      {h.sub}
                    </AppText>
                  </View>
                  <View style={styles.amt}>
                    <AppText variant="rowTitle" weight="bold" color={k.col}>
                      {`${h.pts > 0 ? '+' : '−'}${fmt(Math.abs(h.pts))}`}
                    </AppText>
                    <AppText variant="caption" color="inkFaint">
                      {h.kind === 'pending' ? (h.lands_at ? `Lands ${shortDate(h.lands_at)}` : 'On the way') : shortDate(h.date)}
                    </AppText>
                  </View>
                </View>
              );
            })}
          </LoadState>
          <AppText variant="caption" color="inkMuted" lineHeight={18}>
            Points are added once your booking is completed or your event has happened. Refunded or cancelled bookings don’t earn points. Points expire after 12 months with no activity.
          </AppText>
        </View>
      </ScrollBody>

      <Sheet visible={how} onClose={() => setHow(false)} title="How WHA Rewards works" gap={spacing.x2} footer={<Button label="Got it" size="md" block onPress={() => setHow(false)} />}>
        {STEPS.map(([t, d], i) => (
          <View key={t} style={styles.step}>
            <View style={styles.stepN}>
              <AppText variant="railTitle" size="body">
                {String(i + 1)}
              </AppText>
            </View>
            <View style={styles.flex}>
              <AppText variant="rowTitle">{t}</AppText>
              <AppText variant="bodySm" color="inkMuted" lineHeight={19}>
                {d}
              </AppText>
            </View>
          </View>
        ))}
      </Sheet>
    </Screen>
  );
}

const STEP = 28;
const styles = StyleSheet.create({
  flex: { flex: 1, minWidth: 0, gap: spacing.xxs },
  card: { backgroundColor: colors.surfaceSelected, borderRadius: radius.x7, padding: spacing.x4, gap: spacing.xl },
  cardTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  back: { height: 26, paddingHorizontal: spacing.ml, borderRadius: 13, backgroundColor: colors.surface, justifyContent: 'center' },
  balRow: { flexDirection: 'row', alignItems: 'baseline', gap: spacing.md },
  bal: { letterSpacing: -1 },
  stats: { flexDirection: 'row', gap: spacing.ml },
  stat: { flex: 1, backgroundColor: colors.surface, borderRadius: radius.x2, paddingVertical: spacing.ml, paddingHorizontal: spacing.lg, gap: spacing.xxs },
  section: { gap: spacing.ml },
  chips: { flexDirection: 'row', gap: spacing.md, flexWrap: 'wrap' },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.lg, paddingVertical: spacing.lg, borderBottomWidth: size.hairline, borderBottomColor: colors.hairline },
  icon: { width: size.chip, height: size.chip, borderRadius: size.chip / 2, alignItems: 'center', justifyContent: 'center' },
  amt: { alignItems: 'flex-end', gap: spacing.xxs },
  step: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.lg },
  stepN: { width: STEP, height: STEP, borderRadius: STEP / 2, backgroundColor: colors.surfaceSelected, alignItems: 'center', justifyContent: 'center' },
});
