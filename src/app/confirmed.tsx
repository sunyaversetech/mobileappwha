import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { router, type Href } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { DateBadge } from '@/components/common/DateBadge';
import { CalendarSheet } from '@/components/common/DetailSheets';
import { AppText, Button, Icon, Screen, Tap, useBottomInset, useToast, useTopInset } from '@/components/ui';
import { useApp, type Confirmation } from '@/store/AppStore';
import { alpha, colors, palette, radius, shadows, size, spacing } from '@/theme';

const BADGE = 76;
const RING = 12;

/** Shown if the screen is opened without a fresh order (e.g. deep link). */
const FALLBACK: Confirmation = {
  heading: 'You’re going!',
  message: 'We’ve sent your tickets and receipt to your email. Order #WHA-30915',
  day: '14',
  mon: 'DEC',
  title: 'Albatross Live in Newcastle',
  meta: 'Mon 6:00 pm · The Hamilton Station Hotel',
  line: '2 × Early bird VIP',
  amount: 'A$93.90 paid',
  ctaLabel: 'View my tickets',
  ctaHref: '/ticket/a',
  earn: 93,
  ptsNote: 'Available after the event',
};

/** Success screen after paying for tickets, registering or booking a service (Confirmed). */
export default function Confirmed() {
  const { confirmation, setCalendar } = useApp();
  const c = confirmation ?? FALLBACK;
  const toast = useToast();
  const top = useTopInset(spacing.x14);
  const bottom = useBottomInset(spacing.lg);
  const [cal, setCal] = useState(false);

  const go = (href: Href) => {
    router.dismissAll();
    router.push(href);
  };

  return (
    <Screen background={colors.surfaceSoft}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={[styles.body, { paddingTop: top }]}>
        <LinearGradient colors={[colors.successSoft, colors.surfaceSoft]} locations={[0, 0.4]} style={StyleSheet.absoluteFill} pointerEvents="none" />
        <View style={styles.ring}>
          <View style={styles.badge}>
            <Icon name="check" size={36} color="onPrimary" strokeWidth={3} />
          </View>
        </View>
        <View style={styles.texts}>
          <AppText variant="hero" size="title" lineHeight={34} align="center" tracking="tighter">
            {c.heading}
          </AppText>
          <AppText variant="bodyLg" color="inkMuted" align="center">
            {c.message}
          </AppText>
        </View>

        <View style={styles.card}>
          <View style={styles.cardTop}>
            <DateBadge day={c.day} mon={c.mon} />
            <View style={styles.flex}>
              <AppText variant="rowTitle">{c.title}</AppText>
              <AppText variant="bodySm" color="inkMuted">
                {c.meta}
              </AppText>
            </View>
          </View>
          <View style={styles.cardFoot}>
            <AppText variant="body" color="inkMuted" style={styles.flex}>
              {c.line}
            </AppText>
            <AppText variant="body" weight="semibold">
              {c.amount}
            </AppText>
          </View>
        </View>

        {c.earn > 0 ? (
          <Tap onPress={() => go('/rewards')} style={styles.points}>
            <View style={styles.ptsIcon}>
              <Icon name="points" size={size.iconMd} color={palette.amber700} strokeWidth={1.8} />
            </View>
            <View style={styles.flex}>
              <AppText variant="rowTitle" weight="bold">{`+${c.earn} points on the way`}</AppText>
              <AppText variant="caption">{`${c.used ? `You used ${c.used.toLocaleString('en-AU')} pts on this. ` : ''}${c.ptsNote}`}</AppText>
            </View>
            <Icon name="chevronRight" size={size.iconSm + 2} />
          </Tap>
        ) : null}

        <View style={styles.pair}>
          <Button label="Add to calendar" variant="outline" size="md" flex onPress={() => setCal(true)} />
          <Button label="Add to Wallet" variant="outline" size="md" flex onPress={() => toast('Added to Wallet', 'check')} />
        </View>
      </ScrollView>

      <View style={[styles.foot, { paddingBottom: bottom }]}>
        <Button label={c.ctaLabel} size="lg" block elevated onPress={() => go(c.ctaHref)} />
        <Tap onPress={() => router.dismissAll()} style={styles.back}>
          <AppText variant="bodyLg" weight="semibold">
            Back to explore
          </AppText>
        </Tap>
      </View>

      <CalendarSheet
        visible={cal}
        onClose={() => setCal(false)}
        when={c.meta}
        onPick={(name) => {
          setCalendar(c.title, name);
          setCal(false);
          toast(`Added to ${name}`, 'calendarCheck');
        }}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, minWidth: 0, gap: spacing.xxs },
  body: { flexGrow: 1, paddingHorizontal: spacing.x6, paddingBottom: spacing.x6, alignItems: 'center', gap: spacing.x5 },
  ring: { width: BADGE + RING * 2, height: BADGE + RING * 2, borderRadius: (BADGE + RING * 2) / 2, backgroundColor: alpha.green14, alignItems: 'center', justifyContent: 'center' },
  badge: { width: BADGE, height: BADGE, borderRadius: BADGE / 2, backgroundColor: colors.success, alignItems: 'center', justifyContent: 'center' },
  texts: { alignItems: 'center', gap: spacing.md },
  card: { alignSelf: 'stretch', backgroundColor: colors.surface, borderWidth: size.hairline, borderColor: colors.hairline, borderRadius: radius.x4, overflow: 'hidden', ...shadows.card },
  cardTop: { flexDirection: 'row', alignItems: 'center', gap: spacing.lg, padding: spacing.x2 },
  cardFoot: { flexDirection: 'row', gap: spacing.lg, paddingVertical: spacing.xl, paddingHorizontal: spacing.x2, borderTopWidth: size.border, borderTopColor: colors.border, borderStyle: 'dashed' },
  points: { alignSelf: 'stretch', backgroundColor: palette.amber25, borderRadius: radius.x3, paddingVertical: spacing.lg, paddingHorizontal: spacing.xl, flexDirection: 'row', alignItems: 'center', gap: spacing.lg },
  ptsIcon: { width: size.chipMd, height: size.chipMd, borderRadius: size.chipMd / 2, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' },
  pair: { alignSelf: 'stretch', flexDirection: 'row', gap: spacing.ml },
  foot: { paddingTop: spacing.xl, paddingHorizontal: spacing.x4, gap: spacing.sm },
  back: { minHeight: size.touch, alignItems: 'center', justifyContent: 'center' },
});
