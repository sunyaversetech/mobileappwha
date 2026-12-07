import { StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { StarRating } from '@/components/common/StarRating';
import { AppImage, AppText, Header, Icon, Screen, ScrollBody } from '@/components/ui';
import { REVIEW_ITEMS } from '@/data/account';
import { useApp } from '@/store/AppStore';
import { colors, radius, size, spacing } from '@/theme';

const THUMB = 60;
const DONE = 64;

/** Bookings waiting for a review (ToReview). */
export default function ToReview() {
  const { reviewed } = useApp();
  const left = REVIEW_ITEMS.filter((r) => !reviewed.includes(r.id));

  return (
    <Screen>
      <Header title="To review" large />
      <ScrollBody gap={spacing.xl}>
        <AppText variant="bodySm" color="inkMuted" lineHeight={19}>
          How did it go? Your review helps local businesses and other people choose.
        </AppText>
        {left.map((r) => (
          <View key={r.id} style={styles.card}>
            <View style={styles.top}>
              <View style={styles.thumb}>
                <AppImage source={r.img} focusY={r.focusY} />
              </View>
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
                onChange={(n) => router.push({ pathname: '/write-review', params: { id: r.id, rating: String(n) } })}
              />
            </View>
          </View>
        ))}
        {left.length === 0 ? (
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
      </ScrollBody>
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: { borderWidth: size.hairline, borderColor: colors.border, borderRadius: radius.x5, padding: spacing.xl, gap: spacing.lg },
  top: { flexDirection: 'row', alignItems: 'center', gap: spacing.lg },
  thumb: { width: THUMB, height: THUMB, borderRadius: radius.x2, overflow: 'hidden' },
  text: { flex: 1, minWidth: 0, gap: spacing.xxs },
  rate: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm, backgroundColor: colors.surfaceSoft, borderRadius: radius.x2, paddingVertical: spacing.sm, paddingHorizontal: spacing.ml },
  done: { paddingVertical: spacing.x16, paddingHorizontal: spacing.lg, alignItems: 'center', gap: spacing.ml },
  doneIcon: { width: DONE, height: DONE, borderRadius: DONE / 2, backgroundColor: colors.successSoft, alignItems: 'center', justifyContent: 'center' },
});
