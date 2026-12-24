import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { useMyDeals, usePointsBalance } from '@/api/hooks/useAccount';
import { useUnreadCount } from '@/api/hooks/useNotifications';
import { useToReview } from '@/api/hooks/useReviews';
import { AccountSheet } from '@/components/common/AccountSheet';
import { NAV_CLEARANCE } from '@/components/navigation/FloatingNav';
import { AppText, Avatar, Button, ConfirmSheet, CountBadge, Icon, IconButton, MenuRow, Screen, ScrollBody, Tap, useTopInset } from '@/components/ui';
import { useApp } from '@/store/AppStore';
import { useAuth } from '@/store/AuthStore';
import { colors, palette, radius, size, spacing } from '@/theme';

/** Profile tab. */
export default function Profile() {
  const { user, signedIn } = useApp();
  const points = usePointsBalance();
  const { signOut, user: me } = useAuth();
  const [sw, setSw] = useState(false);
  const [logout, setLogout] = useState(false);
  const top = useTopInset(spacing.xs);
  const unread = useUnreadCount();
  const toReview = useToReview().left.length;
  const activeDeals = useMyDeals('active').data?.counts.active ?? 0;

  return (
    <Screen>
      <ScrollBody padTop={top} padBottom={NAV_CLEARANCE} gap={spacing.xl}>
        <View style={styles.head}>
          <AppText variant="hero">Profile</AppText>
          <IconButton
            icon="bell"
            tone="muted"
            iconSize={size.iconLg}
            accessibilityLabel={`Notifications, ${unread} unread`}
            onPress={() => router.push('/notifications')}
            badge={unread ? <CountBadge count={unread} bordered /> : undefined}
            style={styles.bell}
          />
        </View>

        {signedIn ? (
          <View style={styles.me}>
            <Avatar initials={user.initials} image={me?.image} size={size.avatarLg} />
            <View style={styles.flex}>
              <AppText variant="sectionTitle">{`${user.first} ${user.last}`.trim() || user.email}</AppText>
              <AppText variant="body" color="inkMuted">
                {user.email}
              </AppText>
            </View>
            <Button label="Switch" icon="switchAccount" variant="outline" size="xs" onPress={() => setSw(true)} accessibilityLabel="Switch account" />
          </View>
        ) : (
          <View style={styles.me}>
            <Avatar initials="" size={size.avatarLg} />
            <View style={styles.flex}>
              <AppText variant="sectionTitle">Guest</AppText>
              <AppText variant="body" color="inkMuted">
                Log in to see your tickets and bookings
              </AppText>
            </View>
            <Button label="Log in" size="xs" onPress={() => router.push('/auth')} />
          </View>
        )}

        <Tap onPress={() => router.push('/rewards')} style={styles.rewards}>
          <View style={styles.flex}>
            <AppText variant="eyebrow" tracking="label" color="link">
              WHA Rewards
            </AppText>
            <AppText variant="rowTitleLg" weight="bold">
              {`${points.toLocaleString('en-AU')} points`}
            </AppText>
          </View>
          <Icon name="chevronRight" size={size.icon} color="link" />
        </Tap>

        <View>
          <MenuRow icon="tag" label="My deals" right={activeDeals ? <CountBadge count={activeDeals} /> : undefined} onPress={() => router.push('/deals')} />
          <MenuRow icon="star" label="To review" right={toReview ? <CountBadge count={toReview} /> : undefined} onPress={() => router.push('/to-review')} />
          <MenuRow icon="heart" label="Saved" onPress={() => router.push('/saved')} />
          <MenuRow icon="help" label="Help & support" onPress={() => router.push('/help')} />
          <MenuRow icon="settings" label="Settings" onPress={() => router.push('/settings')} last />
        </View>

        <Tap onPress={() => router.push('/add-business')} style={styles.biz}>
          <Icon name="building" size={size.iconLg + 2} color="onPrimary" />
          <View style={styles.flex}>
            <AppText variant="rowTitle" color="onPrimary">
              WHA for Business
            </AppText>
            <AppText variant="bodySm" color={palette.slate300}>
              Add your business · list events or services
            </AppText>
          </View>
          <Icon name="chevronRight" size={size.icon} color="onPrimary" />
        </Tap>

        {signedIn ? <MenuRow icon="logout" label="Log out" bold chevron={false} first onPress={() => setLogout(true)} style={styles.logout} /> : null}
      </ScrollBody>

      <AccountSheet visible={sw} onClose={() => setSw(false)} />
      <ConfirmSheet
        visible={logout}
        onClose={() => setLogout(false)}
        title="Log out of What’s Happening Australia?"
        message="You’ll need to log in again to see your tickets, bookings and saved items."
        confirmLabel="Log out"
        onConfirm={async () => {
          setLogout(false);
          await signOut();
          router.replace('/');
        }}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, minWidth: 0, gap: spacing.xxs },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  bell: { marginRight: -spacing.sm },
  me: { flexDirection: 'row', alignItems: 'center', gap: spacing.xl, paddingTop: spacing.sm, paddingBottom: spacing.ml },
  rewards: { flexDirection: 'row', alignItems: 'center', gap: spacing.xl, paddingVertical: spacing.xl, paddingHorizontal: spacing.x2, borderRadius: radius.x5, backgroundColor: colors.surfaceSelected },
  biz: { marginTop: spacing.sm, flexDirection: 'row', alignItems: 'center', gap: spacing.xl, padding: spacing.x2, borderRadius: radius.x4, backgroundColor: colors.surfaceDark },
  logout: { marginTop: spacing.sm },
});
