import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useAcceptInvite, useDeclineInvite, useInvites } from '@/api/hooks/useInvites';
import type { BusinessSummary } from '@/api/services/auth';
import { InfoTable } from '@/components/common/InfoTable';
import { EmptyNote, LoadState } from '@/components/common/LoadState';
import { SuccessNote } from '@/components/common/SuccessNote';
import { AppText, Avatar, Button, Header, Screen, StickyFooter } from '@/components/ui';
import { inviteLine, inviteRows } from '@/data/team';
import { initials } from '@/lib/text';
import { useApp } from '@/store/AppStore';
import { useAuth } from '@/store/AuthStore';
import { colors, gutter, size, spacing } from '@/theme';

/** A team invite, from the invite email (`whamobile://invite?id=…&token=…`), a push or the account switcher: join or decline. */
export default function InviteScreen() {
  const { id = '', token } = useLocalSearchParams<{ id?: string; token?: string }>();
  const { status, setActiveBusiness } = useAuth();
  const { set } = useApp();
  const invitesQ = useInvites();
  const [joined, setJoined] = useState<BusinessSummary | null>(null);
  const inv = invitesQ.data?.find((i) => i.id === id);
  const close = () => (router.canGoBack() ? router.back() : router.replace('/profile'));
  const accept = useAcceptInvite(setJoined);
  const decline = useDeclineInvite(close);
  const busy = accept.isPending || decline.isPending;
  const vars = { id, token: token || undefined };
  const here = `/invite?${new URLSearchParams({ id, ...(token ? { token } : {}) })}`;

  const open = async (b: BusinessSummary) => {
    await setActiveBusiness(b.id).catch(() => null);
    set({ account: 'business' });
    if (router.canDismiss()) router.dismissAll();
    router.replace('/home');
  };

  if (status !== 'signedIn') {
    return (
      <Screen>
        <Header title="Team invite" onBack={close} />
        <EmptyNote
          icon="users"
          title="Log in to join the team"
          body="Use the account the invite was sent to, or sign up with that email."
          action={<Button label="Log in" size="sm" onPress={() => router.push({ pathname: '/auth', params: { next: here } })} />}
          style={styles.state}
        />
      </Screen>
    );
  }

  return (
    <Screen>
      <Header title={joined ? 'Joined' : 'Team invite'} onBack={close} />
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.body}>
        {joined ? (
          <SuccessNote variant="page" title="You’re on the team" message={`You’ve joined ${joined.name}. Switch to it any time from your profile.`} />
        ) : (
          <LoadState skeleton="note"
            query={invitesQ}
            style={styles.state}
            empty={{ when: !inv && !token, icon: 'users', title: 'This invite is no longer open', body: 'It may have expired or already been answered. Ask the business to send a new one.' }}
          >
            {inv ? (
              <View style={styles.head}>
                <Avatar initials={initials(inv.business.name)} image={inv.business.image} size={size.touch + spacing.md} square background={colors.surfaceSelected} />
                <View style={styles.flex}>
                  <AppText variant="title">{inv.business.name}</AppText>
                  {inv.business.city ? (
                    <AppText variant="bodySm" color="inkMuted">
                      {inv.business.city}
                    </AppText>
                  ) : null}
                </View>
              </View>
            ) : null}
            <AppText variant="bodyLg" color="inkSoft" lineHeight={23}>
              {inviteLine(inv)}
            </AppText>
            {inv ? <InfoTable rows={inviteRows(inv)} /> : null}
          </LoadState>
        )}
      </ScrollView>
      {joined ? (
        <StickyFooter>
          <Button label="Not now" variant="outline" size="md" flex onPress={close} />
          <Button label={`Open ${joined.name}`} size="md" flex onPress={() => void open(joined)} />
        </StickyFooter>
      ) : inv || token ? (
        <StickyFooter>
          <Button label="Decline" variant="outline" size="md" flex disabled={busy} loading={decline.isPending} onPress={() => decline.mutate(vars)} />
          <Button label="Join team" size="md" flex disabled={busy} loading={accept.isPending} onPress={() => accept.mutate(vars)} />
        </StickyFooter>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  body: { padding: gutter, paddingTop: spacing.x3, paddingBottom: spacing.x6, gap: spacing.x2 },
  state: { marginTop: spacing.x9 },
  head: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  flex: { flex: 1, minWidth: 0, gap: spacing.xxs },
});
