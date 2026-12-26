import { ScrollView, StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { router, type Href } from 'expo-router';
import { canManage, useBiz, useBizPayouts, useEarnings } from '@/api/hooks/useBiz';
import { useClients } from '@/api/hooks/useBizClients';
import { useBizCalendar, useBizTeamMembers } from '@/api/hooks/useBizBookings';
import { useBizReviews } from '@/api/hooks/useReviews';
import { NAV_CLEARANCE } from '@/components/navigation/FloatingNav';
import { AppImage, AppText, Button, Card, CountBadge, Icon, Pill, Screen, Tap, useTopInset } from '@/components/ui';
import { fmtIso, needsReply, ratingSummary } from '@/data/biz';
import { plural } from '@/lib/text';
import { aud } from '@/lib/booking';
import { useApp } from '@/store/AppStore';
import { colors, gutter, radius, size, spacing, type IconName } from '@/theme';

type Tile = { label: string; sub: string; icon: IconName; href: Href; badge?: number };

const THUMB = 52;
const TILE_H = 104;

/** Business menu: identity, wallet and a grid of every business tool (BizMore menu view). */
export default function BizMenu() {
  const { user, set } = useApp();
  const { mode, summary, role } = useBiz();
  const top = useTopInset(spacing.x2);
  const listed = mode === 'listed';
  const name = summary?.name ?? 'My business';
  const reviews = useBizReviews().data ?? [];
  const r = ratingSummary(reviews);
  const needs = mode === 'new' ? 0 : needsReply(reviews);
  const pageHref: Href = mode !== 'new' && summary ? { pathname: '/provider/[id]', params: { id: summary.id } } : '/biz-setup';
  const today = useBizCalendar(1, mode === 'takes').data?.days[0]?.booked ?? 0;
  const manage = canManage(role);
  const clients = useClients(manage).data?.length;
  const teamQ = useBizTeamMembers();
  const team = teamQ.data?.filter((e) => e.is_active).length;
  const earnings = useEarnings().data;
  const last4 = useBizPayouts().data?.payouts.bank?.last4;
  const wallet = earnings ? aud(earnings.next_payout.amount) : '—';
  const walletSub = earnings ? `Next payout ${fmtIso(earnings.next_payout.date)}${last4 ? ` to ···· ${last4}` : ''}` : 'Earnings and payouts';

  const tiles: Tile[] = [
    ...(listed ? [] : [{ label: 'Calendar', sub: `Today · ${today} bookings`, icon: 'calendar' as const, href: '/bookings' as const }]),
    ...(manage ? [{ label: 'Clients', sub: clients === undefined ? 'History & contact details' : plural(clients, 'client'), icon: 'smile' as const, href: '/biz/clients' as const }] : []),
    { label: 'Catalog', sub: listed ? 'Services & hours' : 'Services, events & hours', icon: 'book', href: { pathname: '/catalog', params: { tab: 'Services' } } },
    // Deals, reports and settings are owner and admin tools: the server refuses staff.
    ...(manage ? [{ label: 'Marketing', sub: 'Deals & promo codes', icon: 'megaphone' as const, href: { pathname: '/catalog' as const, params: { tab: 'Deals' } } }] : []),
    ...(listed ? [] : [{ label: 'Team', sub: team === undefined ? 'Members, roster & time off' : `${plural(team, 'member')} · roster`, icon: 'users' as const, href: '/biz/team' as const }]),
    { label: 'Reviews', sub: r.count ? `${r.rating} average` : 'No reviews yet', icon: 'star', href: '/biz/reviews', badge: needs },
    ...(manage ? [{ label: 'Reports', sub: listed ? 'Views, taps & calls' : 'Sales, bookings & more', icon: 'chart' as const, href: '/biz/reports' as const }] : []),
    { label: 'Online profile', sub: 'How customers see you', icon: 'profileCard', href: pageHref },
    { label: 'Scan QR', sub: 'Tickets & deals', icon: 'qr', href: '/scan' },
    ...(manage ? [{ label: 'Settings', sub: 'Business, hours & bookings', icon: 'settings' as const, href: '/biz/settings' as const }] : []),
  ];

  return (
    <Screen background={colors.surfaceSoft}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={[styles.body, { paddingTop: top }]}>
        <AppText variant="hero" accessibilityRole="header">
          Menu
        </AppText>

        <Card padding={spacing.lg} style={styles.identity}>
          <View style={styles.thumb}>{summary?.image ? <AppImage source={summary.image} /> : null}</View>
          <View style={styles.flex}>
            <AppText variant="rowTitleLg" weight="bold" numberOfLines={1}>
              {name}
            </AppText>
            <Pill label={mode === 'new' ? 'Setup in progress' : listed ? 'List only' : 'Takes bookings'} tone="ice" style={styles.pill} />
          </View>
          <Button label="View page" variant="outline" size="xs" onPress={() => router.push(pageHref)} />
        </Card>

        {mode === 'takes' ? (
          <Tap onPress={() => router.push('/biz/earnings')} accessibilityLabel={`Business wallet, ${wallet}. View wallet`} style={styles.walletTap}>
            <LinearGradient colors={[colors.primary, colors.link, colors.accent]} locations={[0, 0.7, 1]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.wallet}>
              <AppText variant="bodySm" color="inkOnDarkMuted">
                Business wallet
              </AppText>
              <AppText variant="hero" color="inkOnDark">
                {wallet}
              </AppText>
              <AppText variant="bodySm" color="inkOnDarkMuted">{walletSub}</AppText>
              <View style={styles.walletBtn}>
                <AppText variant="body" weight="semibold" color="inkOnDark">
                  View wallet
                </AppText>
              </View>
            </LinearGradient>
          </Tap>
        ) : null}

        <View style={styles.grid}>
          {tiles.map((t) => (
            <Tap key={t.label} onPress={() => router.push(t.href)} accessibilityLabel={`${t.label}, ${t.sub}${t.badge ? `, ${t.badge} new` : ''}`} style={styles.tile}>
              <Icon name={t.icon} size={size.iconLg + 2} strokeWidth={1.8} />
              <View style={styles.tileText}>
                <AppText variant="rowTitleLg" weight="bold">
                  {t.label}
                </AppText>
                <AppText variant="caption" color="inkMuted" numberOfLines={1}>
                  {t.sub}
                </AppText>
              </View>
              {t.badge ? (
                <View style={styles.badge}>
                  <CountBadge count={t.badge} />
                </View>
              ) : null}
            </Tap>
          ))}
        </View>

        <Button
          label="Switch to personal account"
          icon="switchAccount"
          variant="outline"
          size="md"
          block
          style={styles.switch}
          onPress={() => {
            set({ account: 'personal' });
            router.replace('/profile');
          }}
        />
        <AppText variant="caption" color="inkFaint" align="center">{`Signed in as ${user.email}${role ? ` · ${role[0].toUpperCase()}${role.slice(1)}` : ''}`}</AppText>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, minWidth: 0, gap: spacing.xxs },
  body: { paddingHorizontal: gutter, paddingBottom: NAV_CLEARANCE, gap: spacing.ml },
  identity: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  thumb: { width: THUMB, height: THUMB, borderRadius: radius.x2, overflow: 'hidden', backgroundColor: colors.surfaceSelected },
  pill: { alignSelf: 'flex-start' },
  walletTap: { borderRadius: radius.x6, overflow: 'hidden' },
  wallet: { padding: spacing.xl, gap: spacing.sm },
  walletBtn: { alignSelf: 'flex-start', marginTop: spacing.sm, height: size.chipMd, paddingHorizontal: spacing.lg, borderRadius: size.chipMd / 2, borderWidth: size.border, borderColor: colors.inkOnDark, justifyContent: 'center' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md },
  tile: {
    flexBasis: '47%',
    flexGrow: 1,
    minHeight: TILE_H,
    padding: spacing.lg,
    borderRadius: radius.x5,
    backgroundColor: colors.surface,
    borderWidth: size.hairline,
    borderColor: colors.hairline,
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  tileText: { gap: spacing.xxs },
  badge: { position: 'absolute', top: spacing.ml, right: spacing.ml },
  switch: { marginTop: spacing.sm },
});
