import { StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { AppText, Avatar, Icon, Radio, Sheet, Tap } from '@/components/ui';
import { initials } from '@/lib/text';
import { useApp, type AccountKey } from '@/store/AppStore';
import { colors, palette, radius, size, spacing } from '@/theme';

type Account = { id: AccountKey; name: string; sub: string; init: string; round?: boolean };

const ACCOUNTS: Account[] = [
  { id: 'personal', name: 'Alex Morgan', sub: 'Personal account', init: 'AM', round: true },
  { id: 'barber', name: 'Fade Theory Barbers', sub: 'Business · Takes bookings on WHA', init: 'FT' },
  { id: 'massage', name: 'Kingston Remedial Massage', sub: 'Business · List only', init: 'KR' },
];

/** "Switch account" sheet shared by Profile and the business home. */
export function AccountSheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const { account, set, newBiz } = useApp();
  const list: Account[] = newBiz ? [...ACCOUNTS, { id: 'new', name: newBiz.name, sub: 'Business · Setup in progress', init: initials(newBiz.name) }] : ACCOUNTS;

  const pick = (id: AccountKey) => {
    onClose();
    if (id === account) return;
    set({ account: id, bizMode: id === 'massage' ? 'listed' : id === 'new' ? 'new' : 'takes' });
    router.replace(id === 'personal' ? '/profile' : '/home');
  };

  return (
    <Sheet visible={visible} onClose={onClose} title="Switch account" gap={spacing.none}>
      <View accessibilityRole="radiogroup">
        {list.map((a) => (
          <Tap key={a.id} accessibilityRole="radio" accessibilityState={{ checked: a.id === account }} onPress={() => pick(a.id)} style={styles.row}>
            <Avatar initials={a.init} size={size.touch} square={!a.round} background={a.round ? colors.surfaceIce : colors.surfaceSelected} />
            <View style={styles.text}>
              <AppText variant="rowTitle">{a.name}</AppText>
              <AppText variant="bodySm" color="inkMuted">
                {a.sub}
              </AppText>
            </View>
            <Radio selected={a.id === account} size={size.iconLg} />
          </Tap>
        ))}
      </View>
      <Tap onPress={() => { onClose(); router.push('/add-business'); }} style={styles.add}>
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
