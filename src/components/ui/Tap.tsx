import { Pressable, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';

export type TapProps = Omit<PressableProps, 'style'> & {
  style?: StyleProp<ViewStyle> | ((pressed: boolean) => StyleProp<ViewStyle>);
  /** Opacity while pressed. */
  pressedOpacity?: number;
};

/** Pressable with the app's standard pressed feedback. */
export function Tap({ style, pressedOpacity = 0.7, accessibilityRole = 'button', ...rest }: TapProps) {
  return (
    <Pressable
      accessibilityRole={accessibilityRole}
      hitSlop={4}
      {...rest}
      style={({ pressed }) => [
        typeof style === 'function' ? style(pressed) : style,
        pressed && !rest.disabled ? { opacity: pressedOpacity } : null,
      ]}
    />
  );
}
