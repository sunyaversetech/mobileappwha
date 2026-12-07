import type { ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { router } from 'expo-router';
import { colors, gutter, size, spacing, type IconName } from '@/theme';
import { AppText } from './AppText';
import { IconButton } from './Button';
import { Icon } from './Icon';
import { useTopInset } from './Screen';

export type HeaderProps = {
  title?: string;
  /** Small filled icon before the title (e.g. Ask WHA's sparkle). */
  titleIcon?: IconName;
  subtitle?: string;
  /** Called by the back button. Defaults to router.back(). Pass `null` to hide it. */
  onBack?: (() => void) | null;
  backIcon?: IconName;
  right?: ReactNode;
  /** Content under the title row (tabs, search…). */
  children?: ReactNode;
  border?: boolean;
  /** Larger page title (22px) like Saved / Activity. */
  large?: boolean;
  background?: string;
  style?: StyleProp<ViewStyle>;
};

/** Standard top bar: back chevron, title, optional right actions and a bottom slot. */
export function Header({ title, titleIcon, subtitle, onBack, backIcon = 'chevronLeft', right, children, border = true, large, background = colors.surface, style }: HeaderProps) {
  const top = useTopInset(spacing.xs);
  const back = onBack === undefined ? () => (router.canGoBack() ? router.back() : router.replace('/')) : onBack;
  return (
    <View style={[styles.wrap, { paddingTop: top, backgroundColor: background }, border && styles.border, style]}>
      <View style={styles.row}>
        {back ? <IconButton icon={backIcon} accessibilityLabel="Back" onPress={back} style={styles.back} /> : null}
        <View style={styles.titles}>
          {title ? (
            <View style={styles.titleRow}>
              {titleIcon ? <Icon name={titleIcon} size={size.icon} color="accent" /> : null}
              <AppText variant={large ? 'title' : 'headerTitle'} numberOfLines={1} style={styles.shrink}>
                {title}
              </AppText>
            </View>
          ) : null}
          {subtitle ? (
            <AppText variant="bodySm" color="inkMuted" numberOfLines={1}>
              {subtitle}
            </AppText>
          ) : null}
        </View>
        {right}
      </View>
      {children}
    </View>
  );
}

/** Big tab-page title (Activity, Bookings, Catalog…) with optional actions and a tab row underneath. */
export function TabHeader({ title, right, children, style }: { title: string; right?: ReactNode; children?: ReactNode; style?: StyleProp<ViewStyle> }) {
  const top = useTopInset(spacing.xs);
  return (
    <View style={[styles.tabWrap, { paddingTop: top }, style]}>
      <View style={styles.tabRow}>
        <AppText variant="hero" accessibilityRole="header" style={styles.shrink}>
          {title}
        </AppText>
        {right ? <View style={styles.tabRight}>{right}</View> : null}
      </View>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  tabWrap: { paddingHorizontal: gutter, backgroundColor: colors.surface, borderBottomWidth: size.hairline, borderBottomColor: colors.hairline, gap: spacing.sm },
  tabRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.md },
  tabRight: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  wrap: { paddingHorizontal: gutter, paddingBottom: spacing.ml },
  border: { borderBottomWidth: size.hairline, borderBottomColor: colors.hairline },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, minHeight: size.touch },
  back: { marginLeft: -spacing.ml },
  titles: { flex: 1, minWidth: 0 },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  shrink: { flexShrink: 1 },
});
