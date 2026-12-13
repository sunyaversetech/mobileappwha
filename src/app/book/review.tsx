import { StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { Artwork } from '@/components/common/Artwork';
import { BookingHeader, SlotExpired } from '@/components/common/BookingFlow';
import { LoadScreen } from '@/components/common/LoadState';
import { AppText, Button, Icon, Screen, ScrollBody, StickyFooter, Tap } from '@/components/ui';
import { aud, useBookingInfo, type BookingInfo } from '@/lib/booking';
import { colors, radius, size, spacing } from '@/theme';

const THUMB = 56;

/** Step 4 of 5: when, where, what you're booking, notes and the cancellation policy (BookReview). */
export default function BookReview() {
  const { query, b } = useBookingInfo();
  if (!b) return <LoadScreen query={query} title="Review booking" />;
  return <ReviewBody b={b} />;
}

function ReviewBody({ b }: { b: BookingInfo }) {
  const next = () => router.push('/book/pay');

  return (
    <Screen>
      <BookingHeader title="Review booking" step={4} hold />
      <ScrollBody padTop={spacing.x2} padBottom={spacing.x6} gap={spacing.x3}>
        <SlotExpired />

        <View style={styles.card}>
          <View style={styles.biz}>
            <Artwork img={b.p.img} focusY={b.p.focusY} icon="building" iconSize={size.iconLg} radius={radius.xl} width={THUMB} height={THUMB} />
            <View style={styles.flex}>
              <AppText variant="rowTitleLg" weight="bold">
                {b.p.name}
              </AppText>
              <View style={styles.rating}>
                <AppText variant="bodySm" weight="bold">
                  {b.p.rating}
                </AppText>
                <Icon name="starFilled" size={size.iconSm} color={colors.wattle} fill={colors.wattle} />
                <AppText variant="bodySm" color="inkMuted" numberOfLines={1} style={styles.shrink}>
                  {`(${b.p.reviews}) · ${b.p.place.sub}`}
                </AppText>
              </View>
            </View>
          </View>
          <View style={styles.row}>
            <Icon name="calendar" size={size.iconMd} />
            <View style={styles.flex}>
              <AppText variant="rowTitle">{b.when}</AppText>
              <AppText variant="bodySm" color="inkMuted">
                {[b.range, b.proName].filter(Boolean).join(' · ')}
              </AppText>
            </View>
            <Tap onPress={() => router.back()} accessibilityLabel="Change date and time">
              <AppText variant="body" weight="semibold" color="link">
                Change
              </AppText>
            </Tap>
          </View>
          <View style={styles.row}>
            <Icon name="pin" size={size.iconMd} />
            <View style={styles.flex}>
              <AppText variant="rowTitle">{b.where.label}</AppText>
              <AppText variant="bodySm" color="inkMuted">
                {b.where.sub}
              </AppText>
            </View>
          </View>
        </View>

        <View style={styles.section}>
          <AppText variant="cardTitle">Your booking</AppText>
          {b.lines.map((l) => (
            <View key={l.id} style={styles.line}>
              <View style={styles.flex}>
                <AppText variant="rowTitle">{l.name}</AppText>
                <AppText variant="bodySm" color="inkMuted">
                  {l.sub}
                </AppText>
              </View>
              <AppText variant="rowTitle">{aud(l.price)}</AppText>
            </View>
          ))}
          <View style={styles.total}>
            <AppText variant="rowTitleLg" weight="bold">
              Total
            </AppText>
            <AppText variant="sectionTitle">{`${b.item?.from ? 'From ' : ''}${aud(b.total)}`}</AppText>
          </View>
        </View>

        <View style={styles.policy}>
          <AppText variant="cardTitle">Cancellation policy</AppText>
          <AppText variant="body" color="inkMuted" lineHeight={21}>
            {b.policy}
          </AppText>
        </View>
      </ScrollBody>

      <StickyFooter summary={aud(b.total)} summarySub={`${b.item?.name ?? b.svcLabel} · ${b.shortDate}${b.start ? ` · ${b.start}` : ''}`} shadow>
        <Button label="Continue" size="md" elevated onPress={next} />
      </StickyFooter>

    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, minWidth: 0, gap: spacing.xxs },
  shrink: { flexShrink: 1 },
  card: { backgroundColor: colors.surface, borderWidth: size.hairline, borderColor: colors.hairline, borderRadius: radius.x4, paddingTop: spacing.xl, paddingHorizontal: spacing.x2, paddingBottom: spacing.xs },
  biz: { flexDirection: 'row', alignItems: 'center', gap: spacing.lg, paddingBottom: spacing.lg },
  rating: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  row: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.lg, paddingVertical: spacing.lg, borderTopWidth: size.hairline, borderTopColor: colors.hairline },
  section: { gap: spacing.lg },
  line: { flexDirection: 'row', justifyContent: 'space-between', gap: spacing.lg },
  total: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: spacing.lg, borderTopWidth: size.hairline, borderTopColor: colors.hairline },
  policy: { gap: spacing.sm },
});
