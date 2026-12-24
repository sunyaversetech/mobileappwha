import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { Logo } from '@/components/brand';
import { errorMessage } from '@/api/errors';
import { AppText, ConfirmSheet, GroupLabel, Header, MenuRow, Screen, ScrollBody, Tap, useToast } from '@/components/ui';
import { useApp } from '@/store/AppStore';
import { LEGAL_URLS, openUrl } from '@/lib/links';
import { useAuth } from '@/store/AuthStore';
import { colors, size, spacing } from '@/theme';

/** Settings — account, preferences, delete account and legal footer. */
/** The website's legal pages (it has no licences page). */
const LEGAL: [string, string][] = [
  ['Terms', LEGAL_URLS.terms],
  ['Privacy', LEGAL_URLS.privacy],
];

export default function Settings() {
  const { city } = useApp();
  const [del, setDel] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const { deleteAccount } = useAuth();
  const toast = useToast();

  const confirmDelete = async () => {
    setDeleting(true);
    try {
      await deleteAccount();
      setDel(false);
      router.replace('/');
    } catch (e) {
      toast(errorMessage(e), 'alert');
    } finally {
      setDeleting(false);
    }
  };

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
            {LEGAL.map(([l, url]) => (
              <Tap key={l} onPress={() => void openUrl(url)} accessibilityRole="link">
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
        onConfirm={() => void confirmDelete()}
        confirmLoading={deleting}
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
