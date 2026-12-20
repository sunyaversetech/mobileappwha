import { StyleSheet, View } from 'react-native';
import { Redirect } from 'expo-router';
import { useQueryClient } from '@tanstack/react-query';
import { accountKeys, usePushSettings } from '@/api/hooks/useAccount';
import { useApiMutation } from '@/api/hooks/useApiMutation';
import { isPoint } from '@/api/hooks/useWhatsOn';
import { accountApi, type PushSettings } from '@/api/services/account';
import { LoadState } from '@/components/common/LoadState';
import { AppText, GroupLabel, Header, Screen, ScrollBody, SwitchRow } from '@/components/ui';
import { useApp } from '@/store/AppStore';
import { spacing } from '@/theme';

type Key = keyof PushSettings;

const sections = (city: string): { title: string; rows: [Key, string, string][] }[] => [
  {
    title: 'YOUR BOOKINGS',
    rows: [
      ['booking_updates', 'Booking updates', 'Confirmations, changes and cancellations'],
      ['reminders', 'Reminders', 'The day before your event or booking'],
      ['messages', 'Messages', 'When a business replies to you'],
    ],
  },
  {
    title: 'DISCOVER',
    rows: [
      ['saved_updates', 'Saved event updates', 'Price drops and tickets selling fast'],
      ['weekly_picks', 'What’s on near you', `A weekly pick of events in ${city}`],
      ['offers', 'Offers and news', 'Occasional updates from WHA'],
    ],
  },
];

/** Notification preferences (NotificationSettings). */
export default function NotificationSettings() {
  const { signedIn, city } = useApp();
  const settings = usePushSettings();
  const qc = useQueryClient();
  const save = useApiMutation((patch: Partial<PushSettings>) => accountApi.updatePushSettings(patch), {
    onSuccess: (s) => qc.setQueryData(accountKeys.push, s),
    onError: () => {
      void qc.invalidateQueries({ queryKey: accountKeys.push });
      return false;
    },
  });
  const flip = (k: Key) => {
    const cur = settings.data;
    if (!cur) return;
    qc.setQueryData(accountKeys.push, { ...cur, [k]: !cur[k] });
    save.mutate({ [k]: !cur[k] });
  };

  if (!signedIn) return <Redirect href="/auth" />;

  return (
    <Screen>
      <Header title="Notifications" large />
      <ScrollBody padTop={spacing.x4} padBottom={spacing.x10} gap={spacing.x3}>
        <LoadState skeleton="list" query={settings}>
          {sections(isPoint(city) ? 'your area' : city).map((sec) => (
            <View key={sec.title}>
              <GroupLabel plain style={styles.label}>
                {sec.title}
              </GroupLabel>
              {sec.rows.map(([key, label, sub]) => (
                <SwitchRow key={key} label={label} sub={sub} value={!!settings.data?.[key]} onChange={() => flip(key)} />
              ))}
            </View>
          ))}
          <AppText variant="caption" color="inkMuted" lineHeight={18}>
            Booking updates are also emailed to you so you never miss a change.
          </AppText>
        </LoadState>
      </ScrollBody>
    </Screen>
  );
}

const styles = StyleSheet.create({
  label: { marginBottom: spacing.xs },
});
