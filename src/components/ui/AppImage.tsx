import { StyleSheet, View, type ImageStyle, type StyleProp, type ViewStyle } from 'react-native';
import { Image } from 'expo-image';
import { SvgXml } from 'react-native-svg';
import { illustrations, isIllustration, isImageKey, photos, type ImageKey, type ImageSource } from '@/assets/images';

export type AppImageProps = {
  /** Bundled artwork key or remote URL; null/empty shows `fallback`. */
  source: ImageSource | null | undefined;
  /** Artwork used when there is no image. */
  fallback?: ImageKey;
  /** Vertical focus for cover-cropped photos, 0–100 (like CSS object-position y). */
  focusY?: number;
  /** `cover` fills and crops (default); `contain` shows the whole artwork. */
  fit?: 'cover' | 'contain';
  /** Extra styles for the image. It always fills its parent absolutely: size the parent, not the image. */
  style?: StyleProp<ViewStyle>;
};

/** Renders a design photo or vector illustration, filling its parent (which must have a size). */
export function AppImage({ source: src, fallback = 'galleryLakeDusk', focusY = 50, fit = 'cover', style }: AppImageProps) {
  const source: ImageSource = src || fallback;
  if (!isImageKey(source)) {
    return (
      <Image
        source={{ uri: source }}
        placeholder={photos.logo}
        placeholderContentFit="contain"
        contentFit={fit}
        contentPosition={{ top: `${focusY}%`, left: '50%' }}
        style={[styles.fill, style as StyleProp<ImageStyle>]}
        transition={120}
        cachePolicy="memory-disk"
      />
    );
  }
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
