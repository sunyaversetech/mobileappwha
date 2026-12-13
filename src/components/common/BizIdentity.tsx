import { StyleSheet, View } from 'react-native';
import type { ImageSource } from '@/assets/images';
import { AppText, Avatar, Icon, Tap } from '@/components/ui';
import { initials } from '@/lib/text';
import { colors, radius, size, spacing } from '@/theme';
import { Artwork } from './Artwork';

export type BizIdentityProps = {
  name: string;
  /** Logo photo; without one the initials show on navy. */
  img?: ImageSource | null;
  eyebrow: string;
  /** Show a chevron after the name and make the block a button (account switcher). */
  onPress?: () => void;
  accessibilityLabel?: string;
};

/** Business logo, small caps label and name (business home and setup headers). */
export function BizIdentity({ name, img, eyebrow, onPress, accessibilityLabel }: BizIdentityProps) {
  const body = (
    <>
      {img ? (
        <Artwork img={img} icon="building" radius={radius.x2} width={size.avatar} height={size.avatar} />
      ) : (
        <Avatar initials={initials(name)} size={size.avatar} square background={colors.primary} color={colors.onPrimary} style={styles.logo} />
      )}
      <View style={styles.text}>
        <AppText variant="eyebrow" tracking="label" color="link">
          {eyebrow}
        </AppText>
        <View style={styles.nameRow}>
          <AppText variant="headerTitle" lineHeight={24} numberOfLines={1} style={styles.shrink}>
            {name}
          </AppText>
          {onPress ? <Icon name="chevronDown" size={size.icon} strokeWidth={2.4} /> : null}
        </View>
      </View>
    </>
  );
  return onPress ? (
    <Tap onPress={onPress} accessibilityLabel={accessibilityLabel ?? name} style={styles.row}>
      {body}
    </Tap>
  ) : (
    <View style={styles.row}>{body}</View>
  );
}

const styles = StyleSheet.create({
  row: { flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', gap: spacing.lg },
  logo: { borderRadius: radius.x2 },
  text: { flex: 1, minWidth: 0, gap: spacing.xxs },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  shrink: { flexShrink: 1 },
});
