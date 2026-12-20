import { StyleSheet, View } from 'react-native';
import { Redirect, router } from 'expo-router';
import { useToReview } from '@/api/hooks/useReviews';
import { Artwork } from '@/components/common/Artwork';
import { LoadState } from '@/components/common/LoadState';
import { Skeleton } from '@/components/common/Skeleton';
import { StarRating } from '@/components/common/StarRating';
import { AppText, Button, Header, Icon, Screen, ScrollBody } from '@/components/ui';
import { useApp } from '@/store/AppStore';
import { colors, radius, size, spacing } from '@/theme';

const THUMB = 60;
const DONE = 64;

/** Businesses you've completed a booking with and haven't reviewed yet (ToReview). */
export default function ToReview() {
  const { signedIn } = useApp();
  const { query, left, pending } = useToReview();
  if (!signedIn) return <Redirect href="/auth" />;

  return (
    <Screen>
      <Header title="To review" large />
      <ScrollBody gap={spacing.xl}>
        <AppText variant="bodySm" color="inkMuted" lineHeight={19}>
          How did it go? Your review helps local businesses and other people choose.
        </AppText>
        <LoadState query={query}>
          {pending ? <Skeleton count={2} /> : null}
          {left.map((r) => (
            <View key={r.businessId} style={styles.card}>
              <View style={styles.top}>
                <Artwork img={r.img} icon="building" iconSize={size.iconLg} radius={radius.x2} width={THUMB} height={THUMB} />
                <View style={styles.text}>
                  <AppText variant="rowTitle">{r.biz}</AppText>
                  <AppText variant="bodySm" color="inkMuted">
                    {r.svc}
                  </AppText>
                  <AppText variant="caption" color="inkMuted">{`Completed · ${r.when}`}</AppText>
                </View>
              </View>
              <View style={styles.rate}>
                <AppText variant="bodySm" weight="semibold" color="inkSoft">
                  Tap to rate
                </AppText>
                <StarRating
                  value={0}
                  size={size.iconXl}
                  hit={38}
                  label={(n) => `Rate ${n} out of 5`}
                  onChange={(n) => router.push({ pathname: '/write-review', params: { business: r.businessId, rating: String(n) } })}
                />
              </View>
            </View>
          ))}
          {query.hasNextPage ? (
            <Button label="Show more" variant="outline" size="sm" loading={query.isFetchingNextPage} onPress={() => query.fetchNextPage()} style={styles.more} />
          ) : null}
          {left.length === 0 && !query.hasNextPage && !pending ? (
            <View style={styles.done}>
              <View style={styles.doneIcon}>
                <Icon name="check" size={size.iconLg + 6} color="success" />
              </View>
              <AppText variant="cardTitle">All caught up</AppText>
              <AppText variant="body" color="inkMuted" align="center" lineHeight={21}>
                Thanks for reviewing. We’ll remind you after your next booking.
              </AppText>
            </View>
          ) : null}
        </LoadState>
      </ScrollBody>
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: { borderWidth: size.hairline, borderColor: colors.border, borderRadius: radius.x5, padding: spacing.xl, gap: spacing.lg },
  top: { flexDirection: 'row', alignItems: 'center', gap: spacing.lg },
  more: { alignSelf: 'center' },
  text: { flex: 1, minWidth: 0, gap: spacing.xxs },
  rate: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm, backgroundColor: colors.surfaceSoft, borderRadius: radius.x2, paddingVertical: spacing.sm, paddingHorizontal: spacing.ml },
  done: { paddingVertical: spacing.x16, paddingHorizontal: spacing.lg, alignItems: 'center', gap: spacing.ml },
  doneIcon: { width: DONE, height: DONE, borderRadius: DONE / 2, backgroundColor: colors.successSoft, alignItems: 'center', justifyContent: 'center' },
});
