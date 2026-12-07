import { memo } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';
import { SvgXml } from 'react-native-svg';
import { colors, icons, size as sizes, type ColorToken, type IconName } from '@/theme';

export type IconProps = {
  name: IconName;
  size?: number;
  color?: ColorToken | (string & {});
  /** Stroke width in the 24-unit artboard. */
  strokeWidth?: number;
  /** Fill colour for stroke icons (e.g. a saved heart). */
  fill?: ColorToken | (string & {});
  style?: StyleProp<ViewStyle>;
};

const resolve = (c?: string) => (c && c in colors ? colors[c as ColorToken] : c);

function IconBase({ name, size = sizes.icon, color = 'ink', strokeWidth = 2.2, fill, style }: IconProps) {
  const def = icons[name];
  const c = resolve(color) ?? colors.ink;
  const f = resolve(fill);
  const body = def.markup.replace(/currentColor/g, c);
  const attrs = 'multicolor' in def && def.multicolor
    ? ''
    : 'filled' in def && def.filled
      ? `fill="${c}"`
      : `fill="${f ?? 'none'}" stroke="${c}" stroke-width="${strokeWidth}" stroke-linecap="round" stroke-linejoin="round"`;
  const xml = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" ${attrs}>${body}</svg>`;
  return <SvgXml xml={xml} width={size} height={size} style={style} />;
}

export const Icon = memo(IconBase);
