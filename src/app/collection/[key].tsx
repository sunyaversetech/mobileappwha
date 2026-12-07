import { StyleSheet, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { RankRow } from '@/components/common/RankRow';
import { AppImage, AppText, IconButton, Screen, ScrollBody, useTopInset } from '@/components/ui';
import { COLLECTIONS, EAT, collectionCount, signalColor, toCard } from '@/data/feed';
import { openItem } from '@/lib/nav';
import { alpha, colors, gutter, size, spacing } from '@/theme';

const HERO = 236;

/** Full-page collection opened from the Explore feed. */
export default function CollectionPage() {
  const { key } = useLocalSearchParams<{ key: string }>();
  const coll = COLLECTIONS.find((c) => c.key === key) ?? COLLECTIONS[0];
  const top = useTopInset(spacing.xs);
  const n = collectionCount(coll);

  return (
    <Screen statusBar="light">
      <View style={[styles.hero, { height: HERO + top - spacing.x14, backgroundColor: coll.bg }]}>
        <AppImage source={coll.img} />
        <LinearGradient colors={[alpha.navy10, alpha.navy80]} style={StyleSheet.absoluteFill} />
        <IconButton icon="chevronLeft" tone="white" iconSize={size.iconLg} strokeWidth={2.4} accessibilityLabel="Back to Explore" onPress={() => router.back()} style={[styles.back, { top }]} />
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
      </View>
      <ScrollBody padTop={spacing.sm}>
        {coll.key === 'eat'
          ? EAT.map((r) => (
              <RankRow key={r.n} n={r.n} title={r.title} meta={r.meta} sig={r.sig} sigColor={r.hot ? colors.warning : colors.link} right={`★ ${r.rating}`} icon="utensils" tileBg={r.bg} tileSize={size.thumbLg} divider="bottom" />
            ))
          : coll.items.map((it, i) => {
              const c = toCard(it);
              return (
                <RankRow
                  key={it.id}
                  n={i + 1}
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
                  onPress={() => openItem(it)}
                />
              );
            })}
      </ScrollBody>
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: { overflow: 'hidden' },
  back: { position: 'absolute', left: spacing.x2 },
  heroText: { position: 'absolute', left: gutter, right: gutter, bottom: spacing.x2, gap: spacing.xs },
});
