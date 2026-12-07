import { Platform, StyleSheet, View } from 'react-native';
import { BlurView } from 'expo-blur';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppText, Icon, Tap } from '@/components/ui';
import { alpha, colors, radius, shadows, size, spacing, type IconName } from '@/theme';

export type NavItem = { key: string; label: string; icon: IconName; active?: boolean; onPress: () => void };

/** Frosted floating pill tab bar shared by the customer and business apps. */
export function FloatingNav({ items }: { items: NavItem[] }) {
  const insets = useSafeAreaInsets();
  return (
    <View pointerEvents="box-none" style={[styles.wrap, { bottom: Math.max(insets.bottom, spacing.x5) }]}>
      <View style={styles.shadow}>
        <BlurView intensity={Platform.OS === 'ios' ? 40 : 60} tint="light" style={styles.bar}>
          {items.map((it) => (
            <Tap
              key={it.key}
              accessibilityRole="tab"
              accessibilityState={{ selected: it.active }}
              accessibilityLabel={it.label}
              onPress={it.onPress}
              style={[styles.item, it.active && styles.itemOn]}
            >
              <Icon name={it.icon} size={size.iconLg} color={it.active ? 'ink' : 'inkMuted'} strokeWidth={it.active ? 2.3 : 2.2} />
              <AppText variant="caption" weight={it.active ? 'bold' : 'semibold'} color={it.active ? 'ink' : 'inkMuted'} numberOfLines={1}>
                {it.label}
              </AppText>
            </Tap>
          ))}
        </BlurView>
      </View>
    </View>
  );
}

/** Space to leave under scroll content so the floating nav never covers it. */
export const NAV_CLEARANCE = size.navBar + spacing.x16 + spacing.x6;

const styles = StyleSheet.create({
  wrap: { position: 'absolute', left: spacing.x2, right: spacing.x2 },
  shadow: { borderRadius: radius.x10, ...shadows.floating, backgroundColor: alpha.transparent },
  bar: {
    height: size.navBar,
    padding: spacing.sm,
    borderRadius: radius.x10,
    overflow: 'hidden',
    flexDirection: 'row',
    gap: spacing.xs,
    backgroundColor: alpha.white55,
    borderWidth: 1,
    borderColor: alpha.white75,
  },
  item: { flex: 1, minWidth: 0, height: size.navItem, borderRadius: size.navItem / 2, alignItems: 'center', justifyContent: 'center', gap: spacing.xxs },
  itemOn: { backgroundColor: colors.surfaceIce },
});
