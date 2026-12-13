import type { ImageSourcePropType } from 'react-native';
import { illustrations, type IllustrationName } from './illustrations';

/** Raster photos shipped with the app. */
export const photos = {
  logo: require('./images/logo.png'),
  albatross: require('./images/event-albatross.jpg'),
  nightOwls: require('./images/event-night-owls.jpg'),
  ssaPujari: require('./images/service-ssa-pujari.jpg'),
  cleaning: require('./images/service-cleaning.jpg'),
  tennis: require('./images/service-tennis.jpg'),
} satisfies Record<string, ImageSourcePropType>;

export type PhotoName = keyof typeof photos;

/** Any artwork key: a photo or a vector illustration. */
export type ImageKey = PhotoName | IllustrationName;

export const isIllustration = (key: ImageKey): key is IllustrationName => key in illustrations;

/** A bundled artwork key, or a remote image URL from the API. */
export type ImageSource = ImageKey | (string & {});

export const isImageKey = (src: string): src is ImageKey => src in photos || src in illustrations;

export { illustrations };
