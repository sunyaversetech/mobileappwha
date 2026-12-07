import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { colors, radius, shadows, size, spacing, type IconName } from '@/theme';
import { AppText } from './AppText';
import { Icon } from './Icon';
import { Tap } from './Tap';

/* ---------- Chip ---------- */

export type ChipProps = {
  label: string;
  selected?: boolean;
  onPress?: () => void;
  icon?: IconName;
  /** `pill` = 40px filter chip; `medium` = 36px; `small` = 32px; `soft` = grey chip; `outline` = navy border. */
  tone?: 'pill' | 'medium' | 'soft' | 'small' | 'outline';
  trailing?: string;
  style?: StyleProp<ViewStyle>;
};

/** Selectable pill (filters, sort options, time slots…). */
export function Chip({ label, selected, onPress, icon, tone = 'pill', trailing, style }: ChipProps) {
  const h = tone === 'small' ? size.chipSm : tone === 'medium' ? size.chipMd : size.chip;
  const bg = selected ? colors.primary : tone === 'soft' ? colors.surfaceChip : colors.surface;
  const fg = selected ? colors.onPrimary : colors.ink;
  const border = selected ? colors.primary : tone === 'soft' ? colors.surfaceChip : tone === 'outline' ? colors.ink : colors.border;
  return (
    <Tap
      onPress={onPress}
      accessibilityState={{ selected }}
      style={[styles.chip, { height: h, borderRadius: h / 2, backgroundColor: bg, borderColor: border }, style]}
    >
      {icon ? <Icon name={icon} size={size.icon} color={fg} /> : null}
      <AppText variant="rowTitle" size={tone === 'small' || tone === 'medium' ? 'small' : 'body'} color={fg} numberOfLines={1}>
        {label}
      </AppText>
      {trailing ? (
        <AppText variant="caption" weight="semibold" color={selected ? colors.inkOnDarkMuted : 'inkFaint'}>
          {trailing}
        </AppText>
      ) : null}
    </Tap>
  );
}

/* ---------- Toggle ---------- */

export type ToggleProps = { value: boolean; onChange?: (v: boolean) => void; accessibilityLabel?: string };

/** iOS-style switch (48×28) from the design. */
export function Toggle({ value, onChange, accessibilityLabel }: ToggleProps) {
  return (
    <Tap
      accessibilityRole="switch"
      accessibilityState={{ checked: value }}
      accessibilityLabel={accessibilityLabel}
      onPress={() => onChange?.(!value)}
      style={[styles.track, { backgroundColor: value ? colors.trackOn : colors.track, justifyContent: value ? 'flex-end' : 'flex-start' }]}
    >
      <View style={styles.knob} />
    </Tap>
  );
}

/* ---------- Radio / check marks ---------- */

export type RadioProps = { selected?: boolean; size?: number; style?: StyleProp<ViewStyle> };

/** Radio dot: thick navy ring when selected. */
export function Radio({ selected, size: s = size.radio, style }: RadioProps) {
  return (
    <View
      style={[
        { width: s, height: s, borderRadius: s / 2 },
        selected ? { borderWidth: Math.round(s * 0.32), borderColor: colors.primary } : { borderWidth: 2, borderColor: colors.borderStrong },
        style,
      ]}
    />
  );
}

/** Filled navy circle with tick when selected, grey ring otherwise. */
export function CheckCircle({ selected, size: s = size.radio, style }: RadioProps) {
  return (
    <View
      style={[
        styles.center,
        { width: s, height: s, borderRadius: s / 2 },
        selected ? { backgroundColor: colors.primary } : { borderWidth: 2, borderColor: colors.radioBorder },
        style,
      ]}
    >
      {selected ? <Icon name="check" size={Math.round(s * 0.58)} color="onPrimary" strokeWidth={3.2} /> : null}
    </View>
  );
}

/** Square checkbox. */
export function Checkbox({ selected, size: s = size.iconLg, style }: RadioProps) {
  return (
    <View
      style={[
        styles.center,
        { width: s, height: s, borderRadius: radius.md },
        selected ? { backgroundColor: colors.primary } : { borderWidth: 2, borderColor: colors.radioBorder },
        style,
      ]}
    >
      {selected ? <Icon name="check" size={Math.round(s * 0.64)} color="onPrimary" strokeWidth={3} /> : null}
    </View>
  );
}

/* ---------- Badges ---------- */

/** Small blue count bubble (unread, deals). */
export function CountBadge({ count, bordered, tone = 'blue' }: { count: number | string; bordered?: boolean; tone?: 'blue' | 'navy' | 'green' }) {
  const bg = tone === 'navy' ? colors.primary : tone === 'green' ? colors.success : colors.action;
  return (
    <View style={[styles.count, { backgroundColor: bg }, bordered && styles.countBorder]}>
      <AppText variant="caption" weight="bold" color="onPrimary" size={bordered ? 'eyebrow' : 'caption'} lineHeight={14}>
        {count}
      </AppText>
    </View>
  );
}

export type PillTone = 'ice' | 'green' | 'amber' | 'navy' | 'grey' | 'white' | 'wattle' | 'red';

const pillTones: Record<PillTone, { bg: string; fg: string }> = {
  ice: { bg: colors.surfaceSelected, fg: colors.link },
  green: { bg: colors.successSoft, fg: colors.successStrong },
  amber: { bg: colors.warningSoft, fg: colors.warningStrong },
  navy: { bg: colors.primary, fg: colors.onPrimary },
  grey: { bg: colors.surfaceChip, fg: colors.inkMuted },
  white: { bg: colors.surface, fg: colors.ink },
  wattle: { bg: colors.wattle, fg: colors.ink },
  red: { bg: colors.dangerSoft, fg: colors.danger },
};

/** Status pill (Confirmed, Upcoming, Free…). */
export function Pill({ label, tone = 'ice', icon, caps, style }: { label: string; tone?: PillTone; icon?: IconName; caps?: boolean; style?: StyleProp<ViewStyle> }) {
  const t = pillTones[tone];
  return (
    <View style={[styles.pill, { backgroundColor: t.bg }, style]}>
      {icon ? <Icon name={icon} size={size.iconSm - 2} color={t.fg} strokeWidth={2.6} /> : null}
      <AppText variant={caps ? 'badge' : 'caption'} weight={caps ? undefined : 'bold'} color={t.fg} numberOfLines={1}>
        {label}
      </AppText>
    </View>
  );
}

/** Coloured dot used for live / hot / info signals. */
export function Dot({ color, size: s = size.dot }: { color: string; size?: number }) {
  return <View style={{ width: s, height: s, borderRadius: s / 2, backgroundColor: color }} />;
}

/** Hairline divider. */
export function Divider({ inset = 0, style }: { inset?: number; style?: StyleProp<ViewStyle> }) {
  return <View style={[{ height: size.hairline, backgroundColor: colors.hairline, marginLeft: inset }, style]} />;
}

/** Sheet drag handle. */
export function Handle() {
  return <View style={styles.handle} />;
}

const styles = StyleSheet.create({
  chip: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.sm, paddingHorizontal: spacing.x2, borderWidth: 1 },
  track: { width: size.toggleW, height: size.toggleH, borderRadius: size.toggleH / 2, padding: 3, flexDirection: 'row' },
  knob: { width: size.toggleKnob, height: size.toggleKnob, borderRadius: size.toggleKnob / 2, backgroundColor: colors.surface, ...shadows.knob },
  center: { alignItems: 'center', justifyContent: 'center' },
  count: { minWidth: size.iconLg, height: size.iconLg, paddingHorizontal: 7, borderRadius: size.iconLg / 2, alignItems: 'center', justifyContent: 'center' },
  countBorder: { minWidth: size.iconMd, height: size.iconMd, borderRadius: size.iconMd / 2, paddingHorizontal: 5, borderWidth: 2, borderColor: colors.surface },
  pill: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs, height: 24, paddingHorizontal: spacing.md, borderRadius: radius.lg, alignSelf: 'flex-start' },
  handle: { alignSelf: 'center', width: size.sheetHandleW, height: size.sheetHandleH, borderRadius: radius.xs, backgroundColor: colors.border },
});
