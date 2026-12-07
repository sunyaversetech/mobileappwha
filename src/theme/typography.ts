import type { TextStyle } from 'react-native';

/**
 * Font families loaded in src/app/_layout.tsx.
 * React Native picks a weight by family name, so every weight is its own family.
 */
export const fontFamily = {
  body: {
    regular: 'Inter_400Regular',
    medium: 'Inter_500Medium',
    semibold: 'Inter_600SemiBold',
    bold: 'Inter_700Bold',
  },
  display: {
    regular: 'SpaceGrotesk_500Medium',
    medium: 'SpaceGrotesk_500Medium',
    semibold: 'SpaceGrotesk_600SemiBold',
    bold: 'SpaceGrotesk_700Bold',
  },
  label: {
    regular: 'ChakraPetch_600SemiBold',
    medium: 'ChakraPetch_600SemiBold',
    semibold: 'ChakraPetch_600SemiBold',
    bold: 'ChakraPetch_700Bold',
  },
} as const;

export type FontRole = keyof typeof fontFamily;
export type FontWeight = keyof typeof fontFamily.body;

/** Font size scale (px). */
export const fontSize = {
  tiny: 9,
  micro: 10,
  eyebrow: 11,
  caption: 12,
  small: 13,
  body: 14,
  bodyLg: 15,
  input: 16,
  h6: 17,
  h5: 18,
  lead: 19,
  h4: 20,
  h3: 22,
  h2: 24,
  h1: 26,
  title: 28,
  titleLg: 30,
  display: 34,
  displayLg: 36,
  hero: 40,
  heroLg: 44,
} as const;

export type FontSize = keyof typeof fontSize;

/** Letter spacing tokens (px). */
export const letterSpacing = {
  tightest: -0.8,
  tighter: -0.5,
  tight: -0.3,
  snug: -0.2,
  none: 0,
  wide: 0.4,
  wider: 0.6,
  label: 1,
  labelWide: 1.2,
  eyebrow: 1.4,
  eyebrowWide: 1.6,
  caps: 2.4,
} as const;

/** Line heights used with the scale above. */
export const lineHeight = {
  tight: 1.15,
  snug: 1.25,
  normal: 1.4,
  relaxed: 1.5,
} as const;

export const font = (role: FontRole, weight: FontWeight): string => fontFamily[role][weight];

/**
 * Text presets. Most text in the app is one of these; `AppText` also accepts
 * size / weight / family overrides for the rest.
 */
export const textVariants = {
  hero: { fontFamily: fontFamily.display.bold, fontSize: fontSize.titleLg, lineHeight: 36, letterSpacing: letterSpacing.tightest },
  screenTitle: { fontFamily: fontFamily.display.bold, fontSize: fontSize.h1, lineHeight: 32, letterSpacing: letterSpacing.tighter },
  pageTitle: { fontFamily: fontFamily.display.bold, fontSize: fontSize.h2, lineHeight: 30, letterSpacing: letterSpacing.tight },
  title: { fontFamily: fontFamily.display.bold, fontSize: fontSize.h3, lineHeight: 26, letterSpacing: letterSpacing.tight },
  sectionTitle: { fontFamily: fontFamily.display.bold, fontSize: fontSize.h4, lineHeight: 26, letterSpacing: letterSpacing.tight },
  headerTitle: { fontFamily: fontFamily.display.bold, fontSize: fontSize.h4, lineHeight: 26 },
  cardTitle: { fontFamily: fontFamily.display.bold, fontSize: fontSize.h5, lineHeight: 23 },
  subTitle: { fontFamily: fontFamily.display.bold, fontSize: fontSize.h6, lineHeight: 22 },
  railTitle: { fontFamily: fontFamily.display.bold, fontSize: fontSize.input, lineHeight: 20 },
  bodyLg: { fontFamily: fontFamily.body.regular, fontSize: fontSize.bodyLg, lineHeight: 22 },
  body: { fontFamily: fontFamily.body.regular, fontSize: fontSize.body, lineHeight: 20 },
  bodySm: { fontFamily: fontFamily.body.regular, fontSize: fontSize.small, lineHeight: 18 },
  caption: { fontFamily: fontFamily.body.regular, fontSize: fontSize.caption, lineHeight: 16 },
  rowTitle: { fontFamily: fontFamily.body.semibold, fontSize: fontSize.bodyLg, lineHeight: 20 },
  rowTitleLg: { fontFamily: fontFamily.body.semibold, fontSize: fontSize.input, lineHeight: 22 },
  button: { fontFamily: fontFamily.body.semibold, fontSize: fontSize.bodyLg, lineHeight: 20 },
  buttonLg: { fontFamily: fontFamily.body.semibold, fontSize: fontSize.input, lineHeight: 20 },
  eyebrow: { fontFamily: fontFamily.label.semibold, fontSize: fontSize.eyebrow, lineHeight: 14, letterSpacing: letterSpacing.eyebrowWide, textTransform: 'uppercase' },
  label: { fontFamily: fontFamily.label.semibold, fontSize: fontSize.caption, lineHeight: 16, letterSpacing: letterSpacing.eyebrowWide, textTransform: 'uppercase' },
  badge: { fontFamily: fontFamily.label.bold, fontSize: fontSize.micro, lineHeight: 12, letterSpacing: letterSpacing.label, textTransform: 'uppercase' },
  stat: { fontFamily: fontFamily.display.bold, fontSize: fontSize.h3, lineHeight: 26, letterSpacing: letterSpacing.tight },
} satisfies Record<string, TextStyle>;

export type TextVariant = keyof typeof textVariants;
