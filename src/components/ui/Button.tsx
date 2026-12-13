import type { ReactNode } from 'react';
import { ActivityIndicator, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { colors, radius, shadows, size, spacing, type IconName } from '@/theme';
import { AppText } from './AppText';
import { Icon } from './Icon';
import { Tap } from './Tap';

export type ButtonVariant = 'primary' | 'outline' | 'outlineLight' | 'dashed' | 'secondary' | 'ghost' | 'link' | 'ice' | 'light' | 'success' | 'done';
export type ButtonSize = 'xl' | 'lg' | 'ml' | 'md' | 'sm' | 'xs';

export type ButtonProps = {
  label: string;
  onPress?: () => void;
  variant?: ButtonVariant;
  size?: ButtonSize;
  icon?: IconName;
  /** Custom leading node (e.g. a brand logo). */
  leading?: ReactNode;
  trailingIcon?: IconName;
  disabled?: boolean;
  /** Shows a spinner in place of the icon and ignores presses (a request is in flight). */
  loading?: boolean;
  /** Stretch to fill the row. */
  block?: boolean;
  flex?: boolean;
  elevated?: boolean;
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
};

const heights: Record<ButtonSize, number> = { xl: size.buttonLg, lg: size.button, ml: size.input, md: size.buttonMd, sm: size.chip, xs: size.chipSm };
const pads: Record<ButtonSize, number> = { xl: spacing.x6, lg: spacing.x6, ml: spacing.x6, md: spacing.x4, sm: spacing.x2, xs: spacing.lg };

const palettes: Record<ButtonVariant, { bg: string; fg: string; border?: string }> = {
  primary: { bg: colors.primary, fg: colors.onPrimary },
  outline: { bg: colors.surface, fg: colors.ink, border: colors.ink },
  /** Dashed blue "+ Add …" row at the end of a list. */
  dashed: { bg: colors.surface, fg: colors.link, border: colors.borderDashed },
  /** White outline on dark backgrounds (scanner). */
  outlineLight: { bg: 'transparent', fg: colors.onPrimary, border: colors.surface },
  secondary: { bg: colors.surface, fg: colors.ink, border: colors.border },
  ghost: { bg: colors.surfaceChip, fg: colors.ink },
  link: { bg: 'transparent', fg: colors.link },
  ice: { bg: colors.surfaceIce, fg: colors.ink },
  light: { bg: colors.surface, fg: colors.ink },
  success: { bg: colors.success, fg: colors.onPrimary },
  /** Toggled-on state (reminder set, on the waitlist). */
  done: { bg: colors.successSoft, fg: colors.success, border: colors.successBorder },
};

/** Pill button used across the app (primary navy, outline, ghost…). */
export function Button({
  label,
  onPress,
  variant = 'primary',
  size: s = 'lg',
  icon,
  leading,
  trailingIcon,
  disabled,
  loading,
  block,
  flex,
  elevated,
  accessibilityLabel,
  style,
}: ButtonProps) {
  const p = disabled && !loading && variant === 'primary' ? { bg: colors.disabled, fg: colors.disabledInk } : palettes[variant];
  const h = heights[s];
  const textSize = s === 'xl' || s === 'lg' ? 'input' : s === 'md' || s === 'ml' ? 'bodyLg' : s === 'sm' ? 'body' : 'small';
  const iconSize = s === 'xs' ? size.iconSm : size.icon;
  return (
    <Tap
      onPress={onPress}
      disabled={disabled || loading}
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ disabled: disabled || loading, busy: loading }}
      style={[
        styles.base,
        { height: h, borderRadius: h / 2, paddingHorizontal: variant === 'link' ? 0 : pads[s], backgroundColor: p.bg },
        p.border ? { borderWidth: size.border, borderColor: p.border } : null,
        variant === 'dashed' && styles.dashed,
        block && styles.block,
        flex && styles.flex,
        elevated && shadows.button,
        style,
      ]}
    >
      {loading ? <ActivityIndicator size="small" color={p.fg} /> : leading}
      {icon && !loading ? <Icon name={icon} size={iconSize} color={p.fg} /> : null}
      <AppText variant="button" size={textSize} color={p.fg} numberOfLines={1}>
        {label}
      </AppText>
      {trailingIcon ? <Icon name={trailingIcon} size={iconSize} color={p.fg} /> : null}
    </Tap>
  );
}

export type IconButtonProps = {
  icon: IconName;
  onPress?: () => void;
  accessibilityLabel: string;
  /** `plain` = no background; `soft` = grey circle; `white` = white circle; `ice` = blue tint; `dark` = navy. */
  tone?: 'plain' | 'soft' | 'muted' | 'white' | 'ice' | 'dark' | 'outline';
  size?: number;
  iconSize?: number;
  iconColor?: string;
  strokeWidth?: number;
  fill?: string;
  /** Rounded square instead of circle. */
  square?: boolean;
  elevated?: boolean;
  badge?: ReactNode;
  style?: StyleProp<ViewStyle>;
};

const tones = {
  plain: { bg: 'transparent', fg: colors.ink },
  soft: { bg: colors.surfaceChip, fg: colors.ink },
  muted: { bg: colors.surfaceMuted, fg: colors.ink },
  white: { bg: colors.surface, fg: colors.ink },
  ice: { bg: colors.surfaceIce, fg: colors.ink },
  dark: { bg: colors.primary, fg: colors.onPrimary },
  outline: { bg: colors.surface, fg: colors.ink },
} as const;

/** Round icon-only button (back, close, share, save…). */
export function IconButton({
  icon,
  onPress,
  accessibilityLabel,
  tone = 'plain',
  size: s = size.touch,
  iconSize = size.iconLg,
  iconColor,
  strokeWidth,
  fill,
  square,
  elevated,
  badge,
  style,
}: IconButtonProps) {
  const t = tones[tone];
  return (
    <Tap
      onPress={onPress}
      accessibilityLabel={accessibilityLabel}
      style={[
        styles.icon,
        { width: s, height: s, borderRadius: square ? radius.xl : s / 2, backgroundColor: t.bg },
        tone === 'outline' && { borderWidth: 1, borderColor: colors.border },
        elevated && shadows.soft,
        style,
      ]}
    >
      <Icon name={icon} size={iconSize} color={iconColor ?? t.fg} strokeWidth={strokeWidth} fill={fill} />
      {badge ? <View style={styles.badge}>{badge}</View> : null}
    </Tap>
  );
}

const styles = StyleSheet.create({
  base: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.md },
  block: { alignSelf: 'stretch' },
  dashed: { borderStyle: 'dashed' },
  flex: { flex: 1 },
  icon: { alignItems: 'center', justifyContent: 'center' },
  badge: { position: 'absolute', top: spacing.xs, right: spacing.xxs },
});
