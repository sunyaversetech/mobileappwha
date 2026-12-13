import type { ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import type { ImageSource } from '@/assets/images';
import { AppImage, AppText, Icon } from '@/components/ui';
import { colors, size, spacing, type IconName } from '@/theme';

export type ArtworkProps = {
  img?: ImageSource | null;
  focusY?: number;
  /** Fallback category icon when there is no image. */
  icon: IconName;
  /** Optional caps label under the fallback icon. */
  label?: string;
  iconSize?: number;
  iconColor?: string;
  background?: string;
  radius: number;
  height?: number;
  width?: number;
  children?: ReactNode;
  style?: StyleProp<ViewStyle>;
};

/** Photo / illustration box that falls back to a category icon on ice blue. */
export function Artwork({ img, focusY, icon, label, iconSize = size.iconHero, iconColor = colors.accent, background = colors.surfaceIce, radius, height, width, children, style }: ArtworkProps) {
  return (
    <View style={[styles.box, { borderRadius: radius, height, width, backgroundColor: background }, style]}>
      {img ? (
        <AppImage source={img} focusY={focusY} />
      ) : (
        <View style={styles.fallback}>
          <Icon name={icon} size={iconSize} color={iconColor} strokeWidth={1.7} />
          {label ? (
            <AppText variant="label" tracking="eyebrow" color="link">
              {label}
            </AppText>
          ) : null}
        </View>
      )}
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  fallback: { alignItems: 'center', gap: spacing.md },
});
