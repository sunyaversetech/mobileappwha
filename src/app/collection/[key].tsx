import { StyleSheet, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { useCollection } from '@/api/hooks/useWhatsOn';
import { Coupon } from '@/components/common/Coupon';
import { LoadState } from '@/components/common/LoadState';
import { RankRow } from '@/components/common/RankRow';
import { AppImage, AppText, IconButton, Screen, ScrollBody, useTopInset } from '@/components/ui';
import { signalColor } from '@/data/feed';
import { openRef } from '@/lib/nav';
import { alpha, colors, gutter, size, spacing } from '@/theme';

const HERO = 236;

/** Full-page collection opened from the Explore feed. */
export default function CollectionPage() {
  const { key } = useLocalSearchParams<{ key: string }>();
  const q = useCollection(key ?? '');
  const top = useTopInset(spacing.xs);
  const coll = q.data?.collection;
  const n = (q.data?.items.length ?? 0) + (q.data?.deals.length ?? 0);

  return (
    <Screen statusBar="light">
      <View style={[styles.hero, { height: HERO + top - spacing.x14, backgroundColor: coll?.bg ?? colors.surfaceDark }]}>
        {coll?.img ? <AppImage source={coll.img} /> : null}
        <LinearGradient colors={[alpha.navy10, alpha.navy80]} style={StyleSheet.absoluteFill} />
        <IconButton icon="chevronLeft" tone="white" iconSize={size.iconLg} strokeWidth={2.4} accessibilityLabel="Back to Explore" onPress={() => router.back()} style={[styles.back, { top }]} />
        {coll ? (
          <View style={styles.heroText}>
            <AppText variant="eyebrow" tracking="eyebrow" color="gold">
              {`Collection · ${n} ${n === 1 ? 'pick' : 'picks'}`}
            </AppText>
            <AppText variant="screenTitle" lineHeight={30} color="onPrimary">
              {coll.title}
            </AppText>
            <AppText variant="body" color={alpha.white88}>
              {coll.sub}
            </AppText>
          </View>
        ) : null}
      </View>
      <ScrollBody padTop={spacing.sm}>
        <LoadState skeleton="cards" query={q} empty={{ when: n === 0, icon: 'search', title: 'Nothing here near you yet', body: 'Try another city from Explore.' }}>
          {q.data?.items.map((c, i) => (
            <RankRow
              key={`${c.ref.kind}-${c.id}`}
              n={c.rank ?? i + 1}
              title={c.title}
              meta={c.line1}
              sig={c.sig1}
              sigColor={c.kind === 'info' ? colors.link : signalColor[c.kind]}
              right={c.right}
              icon={c.icon}
              img={c.img}
              tileBg={colors.surfaceIce}
              tileInk={colors.accent}
              tileSize={size.thumbLg}
              divider="bottom"
              onPress={() => openRef(c.ref, 'explore')}
            />
          ))}
          {q.data?.deals.map((d) => (
            <Coupon key={d.id} variant="rail" big={d.big} small={d.small} onPress={() => openRef({ kind: 'service', id: d.businessId }, 'deals')} style={styles.deal}>
              <AppText variant="body" weight="bold" numberOfLines={1}>
                {d.title}
              </AppText>
              <AppText variant="caption" color="inkMuted" numberOfLines={1}>
                {d.biz}
              </AppText>
              <AppText variant="caption" weight="semibold" color="warning">
                {d.ends}
              </AppText>
            </Coupon>
          ))}
        </LoadState>
      </ScrollBody>
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: { overflow: 'hidden' },
  back: { position: 'absolute', left: spacing.x2 },
  heroText: { position: 'absolute', left: gutter, right: gutter, bottom: spacing.x2, gap: spacing.xs },
  deal: { marginTop: spacing.ml },
});
