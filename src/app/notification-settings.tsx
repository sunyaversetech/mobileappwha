import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { AppText, GroupLabel, Header, Screen, ScrollBody, SwitchRow } from '@/components/ui';
import { spacing } from '@/theme';

const SECTIONS = [
  {
    title: 'YOUR BOOKINGS',
    rows: [
      ['Booking updates', 'Confirmations, changes and cancellations'],
      ['Reminders', 'The day before your event or booking'],
      ['Messages', 'When a business replies to you'],
    ],
  },
  {
    title: 'DISCOVER',
    rows: [
      ['Saved event updates', 'Price drops and tickets selling fast'],
      ['What’s on near you', 'A weekly pick of events in Canberra'],
      ['Offers and news', 'Occasional updates from WHA'],
    ],
  },
] as const;

/** Notification preferences (NotificationSettings). */
export default function NotificationSettings() {
  const [on, setOn] = useState([true, true, true, true, false, false]);
  const flip = (i: number) => setOn(on.map((v, j) => (j === i ? !v : v)));

  return (
    <Screen>
      <Header title="Notifications" large />
      <ScrollBody padTop={spacing.x4} padBottom={spacing.x10} gap={spacing.x3}>
        {SECTIONS.map((sec, si) => (
          <View key={sec.title}>
            <GroupLabel plain style={styles.label}>
              {sec.title}
            </GroupLabel>
            {sec.rows.map(([label, sub], ri) => {
              const i = si * 3 + ri;
              return <SwitchRow key={label} label={label} sub={sub} value={on[i]} onChange={() => flip(i)} />;
            })}
          </View>
        ))}
        <AppText variant="caption" color="inkMuted" lineHeight={18}>
          Booking updates are also emailed to you so you never miss a change.
        </AppText>
      </ScrollBody>
    </Screen>
  );
}

const styles = StyleSheet.create({
  label: { marginBottom: spacing.xs },
});
