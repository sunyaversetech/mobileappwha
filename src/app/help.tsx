import { StyleSheet, View } from 'react-native';
import { AppText, GroupLabel, Header, Icon, MenuRow, Screen, ScrollBody, Tap, TextField } from '@/components/ui';
import { colors, radius, size, spacing, type IconName } from '@/theme';

const ARTICLES = ['Where are my tickets?', 'How do I cancel or reschedule?', 'Getting a refund', 'Booked as a guest'];
const CONTACT: { icon: IconName; title: string; sub: string }[] = [
  { icon: 'chat', title: 'Chat with us', sub: '9 am – 6 pm, 7 days' },
  { icon: 'mail', title: 'Email support', sub: 'support@whatshappening.com.au' },
];

/** Help & support (HelpSupport). */
export default function HelpSupport() {
  return (
    <Screen>
      <Header title="Help & support" large />
      <ScrollBody padTop={spacing.x4} padBottom={spacing.x10} gap={spacing.x3}>
        <TextField shape="pill" icon="search" placeholder="Search help articles" accessibilityLabel="Search help" containerStyle={styles.search} />
        <GroupLabel plain>POPULAR</GroupLabel>
        <View>
          {ARTICLES.map((a, i) => (
            <MenuRow key={a} icon="document" label={a} last={i === ARTICLES.length - 1} />
          ))}
        </View>
        <GroupLabel plain>CONTACT US</GroupLabel>
        <View style={styles.grid}>
          {CONTACT.map((c) => (
            <Tap key={c.title} style={styles.card}>
              <Icon name={c.icon} size={size.iconMd} />
              <AppText variant="body" weight="semibold">
                {c.title}
              </AppText>
              <AppText variant="caption" color="inkMuted">
                {c.sub}
              </AppText>
            </Tap>
          ))}
        </View>
      </ScrollBody>
    </Screen>
  );
}

const styles = StyleSheet.create({
  search: { marginBottom: spacing.xs },
  grid: { flexDirection: 'row', gap: spacing.ml },
  card: { flex: 1, minWidth: 0, padding: spacing.x2, gap: spacing.md, borderRadius: radius.x4, borderWidth: size.hairline, borderColor: colors.hairline, backgroundColor: colors.surface },
});
