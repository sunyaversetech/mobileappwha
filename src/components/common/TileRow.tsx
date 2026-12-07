import type { ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { AppText, Icon, Tap } from '@/components/ui';
import { colors, radius, size, spacing, type IconName } from '@/theme';

export type TileRowProps = {
  icon: IconName;
  title: string;
  sub?: string;
  onPress?: () => void;
  /** Bordered card instead of a hairline list row (contact options). */
  boxed?: boolean;
  /** Hide the bottom hairline. */
  last?: boolean;
  chevron?: boolean;
  /** Icon tile size (40 in lists, 44 in detail headers). */
  tile?: number;
  tileColor?: string;
  iconColor?: string;
  right?: ReactNode;
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
};

/** Row with a tinted rounded icon tile, title + sub and a chevron (support, calendar and contact lists). */
export function TileRow({ icon, title, sub, onPress, boxed, last, chevron = true, tile = size.chip, tileColor = colors.surfaceSelected, iconColor = colors.link, right, accessibilityLabel, style }: TileRowProps) {
  const body = (
    <>
      <View style={[styles.tile, { width: tile, height: tile, borderRadius: tile > size.chip ? radius.x2 : radius.xl, backgroundColor: tileColor }]}>
        <Icon name={icon} size={size.iconMd} color={iconColor} />
      </View>
      <View style={styles.text}>
        <AppText variant="rowTitle" numberOfLines={1}>
          {title}
        </AppText>
        {sub ? (
          <AppText variant="bodySm" color="inkMuted">
            {sub}
          </AppText>
        ) : null}
      </View>
      {right}
      {chevron && onPress ? <Icon name="chevronRight" size={size.icon} color="inkFaint" /> : null}
    </>
  );
  const s = [styles.row, boxed ? styles.boxed : !last && styles.line, style];
  return onPress ? (
    <Tap onPress={onPress} accessibilityLabel={accessibilityLabel ?? title} style={s}>
      {body}
    </Tap>
  ) : (
    <View style={s}>{body}</View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.xl, paddingVertical: spacing.xl },
  line: { borderBottomWidth: size.hairline, borderBottomColor: colors.hairline },
  boxed: { paddingHorizontal: spacing.x2, borderWidth: size.hairline, borderColor: colors.hairline, borderRadius: radius.x3, backgroundColor: colors.surface },
  tile: { alignItems: 'center', justifyContent: 'center' },
  text: { flex: 1, minWidth: 0, gap: spacing.xxs },
});
