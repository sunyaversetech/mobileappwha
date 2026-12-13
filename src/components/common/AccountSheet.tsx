import { StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { errorMessage } from '@/api/errors';
import { useInvites } from '@/api/hooks/useInvites';
import { AppText, Avatar, Icon, Radio, Sheet, Tap, useToast } from '@/components/ui';
import { bizSub } from '@/data/biz';
import { inviteSub } from '@/data/team';
import { initials } from '@/lib/text';
import { useApp } from '@/store/AppStore';
import { useAuth } from '@/store/AuthStore';
import { colors, palette, radius, size, spacing } from '@/theme';

type Account = { id: string; name: string; sub: string; init: string; image: string | null; round?: boolean };

const PERSONAL = 'personal';

/** "Switch account" sheet shared by Profile and the business home: your personal account, your businesses and teams you're invited to. */
export function AccountSheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const { account, set, user } = useApp();
  const { businesses, activeBusiness, setActiveBusiness, user: me } = useAuth();
  const toast = useToast();
  const invites = useInvites().data ?? [];
  const current = account === 'business' && activeBusiness ? activeBusiness.id : PERSONAL;
  const list: Account[] = [
    { id: PERSONAL, name: `${user.first} ${user.last}`.trim() || user.email, sub: 'Personal account', init: user.initials, image: me?.image ?? null, round: true },
    ...businesses.map((b) => ({ id: b.id, name: b.name, sub: bizSub(b), init: initials(b.name), image: b.image })),
  ];

  const pick = async (id: string) => {
    onClose();
    if (id === current) return;
    if (id === PERSONAL) {
      set({ account: 'personal' });
      router.replace('/profile');
      return;
    }
    try {
      if (id !== activeBusiness?.id) await setActiveBusiness(id);
      set({ account: 'business' });
      router.replace('/home');
    } catch (e) {
      toast(errorMessage(e), 'alert');
    }
  };

  return (
    <Sheet visible={visible} onClose={onClose} title="Switch account" gap={spacing.none}>
      <View accessibilityRole="radiogroup">
        {list.map((a) => (
          <Tap key={a.id} accessibilityRole="radio" accessibilityState={{ checked: a.id === current }} onPress={() => pick(a.id)} style={styles.row}>
            <Avatar initials={a.init} image={a.image} size={size.touch} square={!a.round} background={a.round ? colors.surfaceIce : colors.surfaceSelected} />
            <View style={styles.text}>
              <AppText variant="rowTitle">{a.name}</AppText>
              <AppText variant="bodySm" color="inkMuted">
                {a.sub}
              </AppText>
            </View>
            <Radio selected={a.id === current} size={size.iconLg} />
          </Tap>
        ))}
        {invites.map((i) => (
          <Tap
            key={i.id}
            accessibilityLabel={`Invite from ${i.business.name}`}
            onPress={() => {
              onClose();
              router.push({ pathname: '/invite', params: { id: i.id } });
            }}
            style={styles.row}
          >
            <Avatar initials={initials(i.business.name)} image={i.business.image} size={size.touch} square background={colors.surfaceSelected} />
            <View style={styles.text}>
              <AppText variant="rowTitle">{i.business.name}</AppText>
              <AppText variant="bodySm" color="link">
                {inviteSub(i)}
              </AppText>
            </View>
            <Icon name="chevronRight" size={size.iconMd} color="inkFaint" />
          </Tap>
        ))}
      </View>
      <Tap
        onPress={() => {
          onClose();
          router.push('/add-business');
        }}
        style={styles.add}
      >
        <View style={styles.addIcon}>
          <Icon name="plus" size={size.iconMd} color="link" />
        </View>
        <AppText variant="rowTitle" color="link">
          Add a business
        </AppText>
      </Tap>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.lg, paddingVertical: spacing.lg, borderBottomWidth: size.hairline, borderBottomColor: colors.hairline },
  text: { flex: 1, minWidth: 0, gap: spacing.xxs },
  add: { flexDirection: 'row', alignItems: 'center', gap: spacing.lg, paddingVertical: spacing.sm, marginTop: spacing.lg },
  addIcon: { width: size.touch, height: size.touch, borderRadius: radius.xl, borderWidth: size.border, borderStyle: 'dashed', borderColor: palette.blue300, alignItems: 'center', justifyContent: 'center' },
});
