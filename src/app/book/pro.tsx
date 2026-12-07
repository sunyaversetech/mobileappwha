import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { BookingHeader } from '@/components/common/BookingFlow';
import { AppText, Avatar, Button, Icon, Screen, StickyFooter, Tap } from '@/components/ui';
import { aud, bookingInfo } from '@/lib/booking';
import { useApp } from '@/store/AppStore';
import { colors, gutter, radius, shadows, spacing } from '@/theme';

const AVATAR = 68;
const CARD_MIN = 172;
const ANY = 'Any professional';

/** Step 2 of 5: pick a professional, or "Any professional" (TeamPro). */
export default function BookPro() {
  const { booking, setBooking } = useApp();
  const b = bookingInfo(booking);
  const pros = [
    ...(b.solo ? [] : [{ init: '', name: ANY, note: 'For the most available times', any: true }]),
    ...b.team.map((m) => ({ init: m.init, name: m.name, note: b.solo ? 'Selected for you' : m.role, any: false })),
  ];
  const [pick, setPick] = useState(() => Math.max(0, pros.findIndex((x) => x.name === (booking.pro?.name ?? ANY))));

  const next = () => {
    const p = pros[pick];
    setBooking({ pro: p.any ? undefined : { init: p.init, name: p.name } });
    router.push('/book/time');
  };

  return (
    <Screen>
      <BookingHeader title="Select professional" step={2} />
      <ScrollView contentContainerStyle={styles.grid} showsVerticalScrollIndicator={false}>
        {pros.map((p, i) => {
          const on = pick === i;
          return (
            <Tap key={`${p.name}${i}`} accessibilityState={{ selected: on }} onPress={() => setPick(i)} style={[styles.card, on && styles.cardOn]}>
              {p.any ? (
                <View style={[styles.any, { width: AVATAR, height: AVATAR, borderRadius: AVATAR / 2 }]}>
                  <Icon name="users" size={30} color="accent" />
                </View>
              ) : (
                <Avatar initials={p.init} size={AVATAR} />
              )}
              <AppText variant="rowTitle" align="center">
                {p.name}
              </AppText>
              <AppText variant="caption" color="inkMuted" align="center">
                {p.note}
              </AppText>
            </Tap>
          );
        })}
      </ScrollView>
      <StickyFooter summary={b.group ? `From ${aud(b.cls?.price ?? 0)}` : aud(b.total)} summarySub={b.group ? 'Group class' : b.svcLabel} shadow>
        <Button label="Continue" size="md" elevated onPress={next} />
      </StickyFooter>
    </Screen>
  );
}

const styles = StyleSheet.create({
  grid: { paddingTop: spacing.x2, paddingHorizontal: gutter, paddingBottom: spacing.x6, flexDirection: 'row', flexWrap: 'wrap', gap: spacing.lg },
  card: {
    width: '48.3%',
    minHeight: CARD_MIN,
    borderRadius: radius.x4,
    borderWidth: 2,
    borderColor: colors.hairline,
    backgroundColor: colors.surface,
    paddingVertical: spacing.x3,
    paddingHorizontal: spacing.lg,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.md,
  },
  cardOn: { borderColor: colors.primary, ...shadows.card },
  any: { backgroundColor: colors.surfaceSelected, alignItems: 'center', justifyContent: 'center' },
});
