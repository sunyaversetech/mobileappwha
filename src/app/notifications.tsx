import { StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { AppText, Dot, GroupLabel, Header, Icon, IconButton, Screen, ScrollBody, Tap } from '@/components/ui';
import { isUnread, notificationsFor, type Notification } from '@/data/notifications';
import { useApp } from '@/store/AppStore';
import { colors, gutter, size, spacing } from '@/theme';

const GROUPS = ['Today', 'Earlier'] as const;

/** Notifications for the current account (personal or business). */
export default function Notifications() {
  const { account, notifSeen, set } = useApp();
  const list = notificationsFor(account);
  const hasUnread = list.some((n) => isUnread(n, notifSeen));

  const open = (n: Notification) => {
    set({ notifSeen: { ...notifSeen, [n.id]: true } });
    router.push(n.href);
  };
  const markAll = () => set({ notifSeen: { ...notifSeen, ...Object.fromEntries(list.map((n) => [n.id, true])) } });

  return (
    <Screen>
      <Header
        title="Notifications"
        large
        right={<IconButton icon="settings" iconSize={21} accessibilityLabel="Notification settings" onPress={() => router.push('/notification-settings')} style={styles.gear} />}
      />
      <ScrollBody padX={0} padTop={spacing.md}>
        {hasUnread ? (
          <View style={styles.markRow}>
            <Tap onPress={markAll} style={styles.mark}>
              <AppText variant="body" weight="semibold" color="link">
                Mark all as read
              </AppText>
            </Tap>
          </View>
        ) : null}
        {GROUPS.map((g) => {
          const items = list.filter((n) => n.g === g);
          if (!items.length) return null;
          return (
            <View key={g}>
              <GroupLabel plain style={styles.group}>
                {g.toUpperCase()}
              </GroupLabel>
              {items.map((n) => {
                const unread = isUnread(n, notifSeen);
                return (
                  <Tap key={n.id} onPress={() => open(n)} style={[styles.row, unread && styles.unread]}>
                    <View style={styles.icon}>
                      <Icon name={n.icon} size={19} />
                    </View>
                    <View style={styles.text}>
                      <AppText variant="rowTitle" weight={unread ? 'bold' : 'semibold'}>
                        {n.title}
                      </AppText>
                      <AppText variant="bodySm" color="inkMuted" lineHeight={19}>
                        {n.body}
                      </AppText>
                      <AppText variant="caption" color="inkFaint">
                        {n.time}
                      </AppText>
                    </View>
                    {unread ? (
                      <View style={styles.dot} accessibilityLabel="Unread">
                        <Dot size={9} color={colors.accent} />
                      </View>
                    ) : null}
                  </Tap>
                );
              })}
            </View>
          );
        })}
      </ScrollBody>
    </Screen>
  );
}

const styles = StyleSheet.create({
  gear: { marginRight: -spacing.ml },
  markRow: { paddingTop: spacing.md, paddingHorizontal: gutter, alignItems: 'flex-end' },
  mark: { minHeight: size.chipMd, justifyContent: 'center' },
  group: { marginTop: spacing.lg, marginBottom: spacing.xs, marginHorizontal: gutter },
  row: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.lg, paddingVertical: spacing.xl, paddingHorizontal: gutter, borderBottomWidth: size.hairline, borderBottomColor: colors.hairline, backgroundColor: colors.surface },
  unread: { backgroundColor: colors.surfaceTint },
  icon: { width: size.chip, height: size.chip, borderRadius: size.chip / 2, backgroundColor: colors.surfaceSelected, alignItems: 'center', justifyContent: 'center' },
  text: { flex: 1, minWidth: 0, gap: 3 },
  dot: { marginTop: spacing.sm },
});
