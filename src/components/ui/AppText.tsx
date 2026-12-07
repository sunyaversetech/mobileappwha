import { Text, type TextProps, type TextStyle, type StyleProp } from 'react-native';
import {
  colors,
  fontFamily,
  fontSize,
  letterSpacing as tracking,
  textVariants,
  type ColorToken,
  type FontRole,
  type FontSize,
  type FontWeight,
  type TextVariant,
} from '@/theme';

export type AppTextProps = TextProps & {
  /** Preset from theme/typography. Defaults to `body`. */
  variant?: TextVariant;
  /** Override size token. */
  size?: FontSize;
  /** Override weight (keeps the variant's family). */
  weight?: FontWeight;
  /** Override family role (body = Inter, display = Space Grotesk, label = Chakra Petch). */
  family?: FontRole;
  /** Colour token or raw colour from the palette. */
  color?: ColorToken | (string & {});
  align?: TextStyle['textAlign'];
  tracking?: keyof typeof tracking;
  lineHeight?: number;
  uppercase?: boolean;
  style?: StyleProp<TextStyle>;
};

const roleOf = (family: string): FontRole =>
  (Object.keys(fontFamily) as FontRole[]).find((r) => Object.values(fontFamily[r]).includes(family as never)) ?? 'body';

const weightOf = (family: string, role: FontRole): FontWeight =>
  (Object.keys(fontFamily[role]) as FontWeight[]).find((w) => fontFamily[role][w] === family) ?? 'regular';

export function AppText({
  variant = 'body',
  size,
  weight,
  family,
  color = 'ink',
  align,
  tracking: trackingKey,
  lineHeight,
  uppercase,
  style,
  ...rest
}: AppTextProps) {
  const base: TextStyle = textVariants[variant];
  const baseRole = roleOf(base.fontFamily as string);
  const role = family ?? baseRole;
  const w = weight ?? weightOf(base.fontFamily as string, baseRole);
  const resolvedSize = size ? fontSize[size] : base.fontSize;
  const resolvedColor = color in colors ? colors[color as ColorToken] : color;

  return (
    <Text
      {...rest}
      style={[
        base,
        { fontFamily: fontFamily[role][w], color: resolvedColor },
        size && { fontSize: resolvedSize, lineHeight: lineHeight ?? Math.round((resolvedSize ?? 14) * 1.38) },
        !size && lineHeight ? { lineHeight } : null,
        align && { textAlign: align },
        trackingKey && { letterSpacing: tracking[trackingKey] },
        uppercase && { textTransform: 'uppercase' },
        style,
      ]}
    />
  );
}
