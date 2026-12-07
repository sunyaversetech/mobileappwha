import { ScrollView, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { colors, gutter, radius, shadows, size, spacing } from '@/theme';
import { AppText } from './AppText';
import { CountBadge } from './Controls';
import { Tap } from './Tap';

export type TabItem<K extends string> = {
  key: K;
  label: string;
  count?: number | string;
  /** Blue number badge after the label. */
  badge?: number;
  /** Second line under the label (Segmented only, e.g. a price). */
  sub?: string;
};

export type UnderlineTabsProps<K extends string> = {
  items: TabItem<K>[];
  value: K;
  onChange: (k: K) => void;
  /** `fill` = equal widths across the row; `start` = packed left with gaps. */
  layout?: 'fill' | 'start' | 'scroll';
  height?: number;
  style?: StyleProp<ViewStyle>;
};

/** Text tabs with a navy underline on the active tab. */
export function UnderlineTabs<K extends string>({ items, value, onChange, layout = 'start', height = size.buttonMd, style }: UnderlineTabsProps<K>) {
  const tabs = items.map((t) => {
    const on = t.key === value;
    return (
      <Tap
        key={t.key}
        accessibilityRole="tab"
        accessibilityState={{ selected: on }}
        onPress={() => onChange(t.key)}
        style={[styles.tab, { height }, layout === 'fill' && styles.flex, on && styles.tabOn]}
      >
        <AppText variant="rowTitle" color={on ? 'ink' : 'inkMuted'} numberOfLines={1}>
          {t.label}
          {t.count !== undefined ? ` · ${t.count}` : ''}
        </AppText>
        {t.badge ? <CountBadge count={t.badge} /> : null}
      </Tap>
    );
  });
  if (layout === 'scroll') {
    return (
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={style} contentContainerStyle={styles.scroll}>
        {tabs}
      </ScrollView>
    );
  }
  return <View style={[styles.row, layout === 'start' && styles.gap, style]}>{tabs}</View>;
}

export type SegmentedProps<K extends string> = {
  items: TabItem<K>[];
  value: K;
  onChange: (k: K) => void;
  /** 42px segments with 15px labels (auth screens). */
  large?: boolean;
  style?: StyleProp<ViewStyle>;
};

/** Grey track with a white raised pill on the active segment. */
export function Segmented<K extends string>({ items, value, onChange, large, style }: SegmentedProps<K>) {
  return (
    <View style={[styles.segTrack, style]}>
      {items.map((t) => {
        const on = t.key === value;
        return (
          <Tap key={t.key} accessibilityRole="tab" accessibilityState={{ selected: on }} onPress={() => onChange(t.key)} style={[styles.seg, large && styles.segLg, t.sub ? styles.segTall : null, on && styles.segOn]}>
            <AppText variant="rowTitle" size={large ? 'bodyLg' : 'body'} color={on ? 'ink' : 'inkMuted'} numberOfLines={1}>
              {t.label}
            </AppText>
            {t.sub ? (
              <AppText variant="caption" weight="medium" color={on ? 'ink' : 'inkMuted'} numberOfLines={1}>
                {t.sub}
              </AppText>
            ) : null}
          </Tap>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row' },
  gap: { gap: spacing.x6 },
  scroll: { gap: spacing.x6, paddingHorizontal: gutter },
  flex: { flex: 1 },
  tab: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 5, borderBottomWidth: 3, borderBottomColor: 'transparent' },
  tabOn: { borderBottomColor: colors.ink },
  segTrack: { flexDirection: 'row', padding: spacing.xs, borderRadius: radius.x7, backgroundColor: colors.surfaceChip, gap: spacing.xs },
  seg: { flex: 1, height: size.chip, borderRadius: radius.x5, alignItems: 'center', justifyContent: 'center' },
  segLg: { height: size.segment, borderRadius: size.segment / 2 },
  segTall: { height: 'auto', minHeight: size.input, paddingVertical: spacing.sm, borderRadius: radius.lg, gap: 1 },
  segOn: { backgroundColor: colors.surface, ...shadows.chip },
});
