import type { ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { AppText, Icon, Radio, Tap } from '@/components/ui';
import { colors, radius, size, spacing, type IconName } from '@/theme';

export type ChoiceCardProps = {
  title: string;
  sub?: string;
  /** Small blue line under the sub ("Free listing"). */
  note?: string;
  /** Icon in a tinted tile on the left. */
  icon?: IconName;
  selected: boolean;
  onPress: () => void;
  /** Replaces the radio on the right (e.g. "Upload" / "Uploaded"). */
  right?: ReactNode;
  /** Align content to the top (multi-line subs). */
  top?: boolean;
  /** `radio` for one-of-many, `button` for toggles. */
  role?: 'radio' | 'button';
  style?: StyleProp<ViewStyle>;
};

/** Bordered option card with a radio; the border turns navy when selected (pause length, booking model, ID type…). */
export function ChoiceCard({ title, sub, note, icon, selected, onPress, right, top, role = 'radio', style }: ChoiceCardProps) {
  return (
    <Tap
      onPress={onPress}
      accessibilityRole={role}
      accessibilityState={role === 'radio' ? { checked: selected } : { selected }}
      accessibilityLabel={[title, sub].filter(Boolean).join(', ')}
      style={[styles.card, top && styles.top, selected && styles.on, style]}
    >
      {icon ? (
        <View style={styles.tile}>
          <Icon name={icon} size={size.iconMd} strokeWidth={2} />
        </View>
      ) : null}
      <View style={styles.text}>
        <AppText variant="rowTitle" weight={note || icon ? 'bold' : 'semibold'}>
          {title}
        </AppText>
        {sub ? (
          <AppText variant="bodySm" color="inkMuted">
            {sub}
          </AppText>
        ) : null}
        {note ? (
          <AppText variant="caption" weight="semibold" color="link">
            {note}
          </AppText>
        ) : null}
      </View>
      {right ?? <Radio selected={selected} size={size.iconLg} />}
    </Tap>
  );
}

const styles = StyleSheet.create({
  card: {
    minHeight: size.buttonLg + spacing.xs,
    borderRadius: radius.x3,
    borderWidth: size.borderBold,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    paddingVertical: spacing.ml,
    paddingHorizontal: spacing.xl,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.lg,
  },
  top: { alignItems: 'flex-start' },
  on: { borderColor: colors.primary },
  tile: { width: size.chip, height: size.chip, borderRadius: radius.xl, backgroundColor: colors.surfaceSelected, alignItems: 'center', justifyContent: 'center' },
  text: { flex: 1, minWidth: 0, gap: spacing.xxs },
});
