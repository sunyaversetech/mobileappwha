import type { ReactNode } from 'react';
import { StyleSheet, TextInput, View, type StyleProp, type TextInputProps, type ViewStyle } from 'react-native';
import { colors, fontFamily, fontSize, noFocusRing, radius, size, spacing, type IconName } from '@/theme';
import { AppText } from './AppText';
import { Checkbox } from './Controls';
import { Icon } from './Icon';
import { useRevealOnFocus } from './KeyboardScroll';
import { Tap } from './Tap';

export type TextFieldProps = TextInputProps & {
  label?: string;
  hint?: string;
  error?: string;
  icon?: IconName;
  right?: ReactNode;
  /** `box` = rounded 16px field (forms); `pill` = rounded search bar. */
  shape?: 'box' | 'pill';
  multiline?: boolean;
  containerStyle?: StyleProp<ViewStyle>;
};

/** Labelled input used in sign-in, checkout and business forms. */
export function TextField({ label, hint, error, icon, right, shape = 'box', multiline, containerStyle, style, onFocus, ...rest }: TextFieldProps) {
  const reveal = useRevealOnFocus();
  return (
    <View style={[styles.wrap, containerStyle]}>
      {label ? (
        <AppText variant="bodySm" weight="semibold" color="inkSoft">
          {label}
        </AppText>
      ) : null}
      <View
        style={[
          styles.field,
          shape === 'pill' && styles.pill,
          multiline && styles.multi,
          error ? styles.error : null,
        ]}
      >
        {icon ? <Icon name={icon} size={size.iconMd} color="inkMuted" /> : null}
        <TextInput
          placeholderTextColor={colors.inkFaint}
          multiline={multiline}
          textAlignVertical={multiline ? 'top' : 'center'}
          onFocus={(e) => {
            reveal?.();
            onFocus?.(e);
          }}
          {...rest}
          style={[styles.input, multiline && styles.inputMulti, style]}
        />
        {right}
      </View>
      {error ? (
        <AppText variant="caption" color="danger">
          {error}
        </AppText>
      ) : hint ? (
        <AppText variant="caption" color="inkMuted">
          {hint}
        </AppText>
      ) : null}
    </View>
  );
}

/** Checkbox with a wrapping label (opt-ins, "save my details"). */
export function CheckRow({ checked, onChange, children, style }: { checked: boolean; onChange: (v: boolean) => void; children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return (
    <Tap accessibilityRole="checkbox" accessibilityState={{ checked }} onPress={() => onChange(!checked)} style={[styles.check, style]}>
      <Checkbox selected={checked} />
      <AppText variant="body" color="inkSoft" style={styles.checkText}>
        {children}
      </AppText>
    </Tap>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: spacing.sm },
  check: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.lg },
  checkText: { flex: 1 },
  field: {
    minHeight: size.field,
    borderRadius: radius.x2,
    borderWidth: size.border,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    paddingHorizontal: spacing.xl,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.ml,
  },
  pill: { minHeight: size.input, borderRadius: size.input / 2, paddingHorizontal: spacing.x2 },
  multi: { minHeight: 110, alignItems: 'flex-start', paddingVertical: spacing.lg },
  error: { borderColor: colors.danger },
  input: { flex: 1, minWidth: 0, fontFamily: fontFamily.body.regular, fontSize: fontSize.input, color: colors.ink, paddingVertical: spacing.ml, ...noFocusRing },
  inputMulti: { paddingVertical: 0, minHeight: 84 },
});
