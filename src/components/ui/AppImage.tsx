import { StyleSheet, View, type ImageStyle, type StyleProp, type ViewStyle } from 'react-native';
import { Image } from 'expo-image';
import { SvgXml } from 'react-native-svg';
import { illustrations, isIllustration, photos, type ImageKey } from '@/assets/images';

export type AppImageProps = {
  source: ImageKey;
  /** Vertical focus for cover-cropped photos, 0–100 (like CSS object-position y). */
  focusY?: number;
  /** `cover` fills and crops (default); `contain` shows the whole artwork. */
  fit?: 'cover' | 'contain';
  style?: StyleProp<ViewStyle>;
};

/** Renders a design photo or vector illustration, filling its box. */
export function AppImage({ source, focusY = 50, fit = 'cover', style }: AppImageProps) {
  if (isIllustration(source)) {
    const ratio = fit === 'cover' ? 'xMidYMid slice' : 'xMidYMid meet';
    const xml = illustrations[source].replace('<svg ', `<svg preserveAspectRatio="${ratio}" `);
    return (
      <View style={[styles.fill, style]}>
        <SvgXml xml={xml} width="100%" height="100%" />
      </View>
    );
  }
  return (
    <Image
      source={photos[source]}
      contentFit={fit}
      contentPosition={{ top: `${focusY}%`, left: '50%' }}
      style={[styles.fill, style as StyleProp<ImageStyle>]}
      transition={120}
    />
  );
}

const styles = StyleSheet.create({
  fill: { ...StyleSheet.absoluteFill, overflow: 'hidden' },
});
