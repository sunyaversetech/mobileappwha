import { StyleSheet, View } from 'react-native';
import { router, type Href } from 'expo-router';
import { useInbox, useMarkRead } from '@/api/hooks/useNotifications';
import type { ApiNotification } from '@/api/services/notifications';
import { LoadState } from '@/components/common/LoadState';
import { AppText, Button, Dot, GroupLabel, Header, Icon, IconButton, Screen, ScrollBody, Tap } from '@/components/ui';
import { isToday, timeAgo } from '@/lib/time';
import { usePullRefresh } from '@/lib/usePullRefresh';
import { useApp } from '@/store/AppStore';
import { colors, gutter, size, spacing, toIconName } from '@/theme';

const GROUPS = ['Today', 'Earlier'] as const;

/** Notifications for the current account (personal or business). */
export default function Notifications() {
  const { signedIn } = useApp();
  const inbox = useInbox();
  const markRead = useMarkRead();
  const refresh = usePullRefresh(inbox);
  const list = inbox.data?.pages.flatMap((p) => p.items) ?? [];
  const hasUnread = list.some((n) => !n.read);

  const open = (n: ApiNotification) => {
    if (!n.read) markRead.mutate([n.id]);
    if (n.href) router.push(n.href as Href);
  };

  return (
    <Screen>
      <Header
        title="Notifications"
        large
        right={<IconButton icon="settings" iconSize={21} accessibilityLabel="Notification settings" onPress={() => router.push('/notification-settings')} style={styles.gear} />}
      />
      <ScrollBody padX={0} padTop={spacing.md} refreshControl={signedIn ? refresh : undefined}>
        {!signedIn ? (
          <View style={styles.guest}>
            <AppText variant="body" color="inkMuted" align="center">
              Log in to see updates on your bookings, tickets and saved places.
            </AppText>
            <Button label="Log in" size="sm" onPress={() => router.push('/auth')} />
          </View>
        ) : (
          <LoadState skeleton="people" query={inbox} empty={{ when: !list.length, icon: 'bell', title: 'Nothing new yet', body: 'Updates on your bookings, tickets and saved places show up here.' }} style={styles.state}>
            {hasUnread ? (
              <View style={styles.markRow}>
                <Tap onPress={() => markRead.mutate('all')} style={styles.mark}>
                  <AppText variant="body" weight="semibold" color="link">
                    Mark all as read
                  </AppText>
                </Tap>
              </View>
            ) : null}
            {GROUPS.map((g) => {
              const items = list.filter((n) => (g === 'Today') === isToday(n.created_at));
              if (!items.length) return null;
              return (
                <View key={g}>
                  <GroupLabel plain style={styles.group}>
                    {g.toUpperCase()}
                  </GroupLabel>
                  {items.map((n) => (
                    <Tap key={n.id} onPress={() => open(n)} style={[styles.row, !n.read && styles.unread]}>
                      <View style={styles.icon}>
                        <Icon name={toIconName(n.icon)} size={19} />
                      </View>
                      <View style={styles.text}>
                        <AppText variant="rowTitle" weight={n.read ? 'semibold' : 'bold'}>
                          {n.title}
                        </AppText>
                        <AppText variant="bodySm" color="inkMuted" lineHeight={19}>
                          {n.body}
                        </AppText>
                        <AppText variant="caption" color="inkFaint">
                          {timeAgo(n.created_at)}
                        </AppText>
                      </View>
                      {n.read ? null : (
                        <View style={styles.dot} accessibilityLabel="Unread">
                          <Dot size={9} color={colors.accent} />
                        </View>
                      )}
                    </Tap>
                  ))}
                </View>
              );
            })}
            {inbox.hasNextPage ? (
              <View style={styles.more}>
                <Button label="Show older" variant="outline" size="sm" loading={inbox.isFetchingNextPage} onPress={() => inbox.fetchNextPage()} />
              </View>
            ) : null}
          </LoadState>
        )}
      </ScrollBody>
    </Screen>
  );
}

const styles = StyleSheet.create({
  gear: { marginRight: -spacing.ml },
  guest: { alignItems: 'center', gap: spacing.lg, paddingHorizontal: gutter, paddingTop: spacing.x6 },
  state: { paddingTop: spacing.x6, paddingHorizontal: gutter },
  markRow: { paddingTop: spacing.md, paddingHorizontal: gutter, alignItems: 'flex-end' },
  mark: { minHeight: size.chipMd, justifyContent: 'center' },
  group: { marginTop: spacing.lg, marginBottom: spacing.xs, marginHorizontal: gutter },
  row: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.lg, paddingVertical: spacing.xl, paddingHorizontal: gutter, borderBottomWidth: size.hairline, borderBottomColor: colors.hairline, backgroundColor: colors.surface },
  unread: { backgroundColor: colors.surfaceTint },
  icon: { width: size.chip, height: size.chip, borderRadius: size.chip / 2, backgroundColor: colors.surfaceSelected, alignItems: 'center', justifyContent: 'center' },
  text: { flex: 1, minWidth: 0, gap: 3 },
  dot: { marginTop: spacing.sm },
  more: { alignItems: 'center', paddingVertical: spacing.x2 },
});
