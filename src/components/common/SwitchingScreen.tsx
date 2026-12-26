import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { AppText, Avatar } from '@/components/ui';
import { initials } from '@/lib/text';
import { useApp } from '@/store/AppStore';
import { colors, radius, size, spacing } from '@/theme';
import { Artwork } from './Artwork';

const LOGO = size.avatar * 1.5;

/**
 * Covers the app while it switches to a business: the business's logo and name
 * with a spinner, until its dashboard is ready to show. Sits above the
 * navigator in the root layout; shows nothing the rest of the time.
 */
export function SwitchingScreen() {
  const { switching } = useApp();
  if (!switching) return null;
  return (
    <View accessible accessibilityRole="progressbar" accessibilityLabel={`Opening ${switching.name}`} accessibilityViewIsModal style={styles.cover}>
      {switching.image ? (
        <Artwork img={switching.image} icon="building" radius={radius.x3} width={LOGO} height={LOGO} />
      ) : (
        <Avatar initials={initials(switching.name)} size={LOGO} square background={colors.primary} color={colors.onPrimary} />
      )}
      <View style={styles.text}>
        <AppText variant="eyebrow" tracking="label" color="link">
          Business account
        </AppText>
        <AppText variant="sectionTitle" align="center" numberOfLines={2}>
          {`Opening ${switching.name}`}
        </AppText>
      </View>
      <ActivityIndicator size="small" color={colors.inkMuted} />
    </View>
  );
}

const styles = StyleSheet.create({
  cover: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, zIndex: 10, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center', gap: spacing.x3, paddingHorizontal: spacing.x6 },
  text: { alignItems: 'center', gap: spacing.xs },
});
