import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { Logo } from '@/components/brand';
import { AppText, ConfirmSheet, GroupLabel, Header, MenuRow, Screen, ScrollBody, Tap } from '@/components/ui';
import { useApp } from '@/store/AppStore';
import { colors, size, spacing } from '@/theme';

/** Settings — account, preferences, delete account and legal footer. */
export default function Settings() {
  const { city } = useApp();
  const [del, setDel] = useState(false);

  return (
    <Screen>
      <Header title="Settings" large />
      <ScrollBody padTop={spacing.lg} gap={spacing.ml}>
        <GroupLabel plain style={styles.label}>
          ACCOUNT
        </GroupLabel>
        <View>
          <MenuRow icon="user" label="Personal details" onPress={() => router.push('/edit-profile')} />
          <MenuRow icon="creditCard" label="Payment methods" onPress={() => router.push('/payment-methods')} />
          <MenuRow icon="pin" label="Home city" value={city} onPress={() => router.push('/location')} last />
        </View>
        <GroupLabel plain style={styles.label}>
          PREFERENCES
        </GroupLabel>
        <View>
          <MenuRow icon="bell" label="Notifications" onPress={() => router.push('/notification-settings')} />
          <MenuRow icon="lock" label="Privacy & security" onPress={() => router.push('/privacy')} last />
        </View>
        <View style={styles.delete}>
          <MenuRow icon="trash" label="Delete account" sub="Permanently delete your account and data" bold chevron={false} last onPress={() => setDel(true)} />
        </View>

        <View style={styles.footer}>
          <View style={styles.logo}>
            <Logo width={56} />
          </View>
          <AppText variant="caption" color="inkMuted" align="center" lineHeight={18}>
            {'What’s Happening Australia is operated by\n'}
            <AppText variant="caption" weight="semibold">
              Sunyaverse Pty Ltd
            </AppText>
            {' · ABN 12 345 678 901'}
          </AppText>
          <View style={styles.links}>
            {['Terms', 'Privacy', 'Licences'].map((l) => (
              <Tap key={l}>
                <AppText variant="caption" weight="semibold" color="link">
                  {l}
                </AppText>
              </Tap>
            ))}
          </View>
          <AppText variant="caption" color="inkFaint">
            Version 1.0.0 · © 2026 Sunyaverse Pty Ltd
          </AppText>
        </View>
      </ScrollBody>

      <ConfirmSheet
        visible={del}
        onClose={() => setDel(false)}
        title="Delete your account?"
        message="This permanently removes your profile, saved items and booking history. Past tickets will no longer be available. This can’t be undone."
        cancelLabel="Keep my account"
        confirmLabel="Delete account"
        onConfirm={() => {
          setDel(false);
          router.replace('/');
        }}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  label: { marginTop: spacing.md },
  delete: { marginTop: spacing.xl, borderTopWidth: size.hairline, borderTopColor: colors.hairline },
  footer: { marginTop: spacing.x5, alignItems: 'center', gap: spacing.ml },
  logo: { opacity: 0.9 },
  links: { flexDirection: 'row', gap: spacing.xl },
});
