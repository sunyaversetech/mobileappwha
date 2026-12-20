/**
 * WH Australia colour tokens.
 *
 * `palette` holds every raw colour used in the design. Screens and components
 * should prefer the semantic names in `colors` so a re-skin only touches this file.
 */
export const palette = {
  // Brand navy
  navy900: '#051E3A',
  navy800: '#0B2A4F',
  navy700: '#1B3354',
  navyInk: '#0A1626',

  // Signal blue
  blue600: '#2A59B2',
  blue500: '#3771DB',
  blue300: '#9DB6E3',
  blue200: '#C9D6EE',
  blue100: '#E8F0FD',
  blue75: '#E9F0FD',
  blue50: '#EEF3FD',
  blue25: '#F5F8FE',
  blue10: '#F7F9FE',

  // Neutrals / slate
  white: '#FFFFFF',
  black: '#000000',
  slate800: '#1E2A3A',
  slate700: '#3D4B60',
  slate600: '#5B6B82',
  slate500: '#4A5B70',
  slate400: '#8492A6',
  slate300: '#A9BAD3',
  slate250: '#A9B8CF',
  slate200: '#C3CBD8',
  gray400: '#C9D3E3',
  gray350: '#C9D3E1',
  gray300: '#D5DCE7',
  gray250: '#DCE3EE',
  gray200: '#E3E9F2',
  gray175: '#E6EBF3',
  gray150: '#E8EDF4',
  gray100: '#EDF0F6',
  gray75: '#F1F4F9',
  gray60: '#F2F5FA',
  gray50: '#F3F5F9',
  gray25: '#F7F8FC',

  // Greens
  green700: '#1C7A45',
  green600: '#1C9B52',
  green500: '#12A150',
  green300: '#9FD8B0',
  green200: '#BFE6CF',
  green150: '#CDEBD8',
  green50: '#E7F6EE',

  // Wattle / amber
  amber800: '#B26A00',
  amber700: '#C98A0B',
  amber600: '#D97706',
  wattle400: '#F2B33D',
  gold300: '#FFD27A',
  amber100: '#FDEEDD',
  amber50: '#FFF4E0',
  amber25: '#FFF6E0',

  // Reds
  red600: '#C2412D',
  red50: '#FDECEA',

  // Map preview
  mapLand: '#EEF2F7',
  mapWater: '#CFE0F7',
  mapPark: '#DCEFE1',

  // Accents used by illustrations, avatars and collection tiles
  violet50: '#F3E8FD',
  violet200: '#C7B8F5',
  teal200: '#8FD3D8',
  sky100: '#CFE6F2',
  sky300: '#9DC3F5',
  ocean500: '#3E86B4',
  rose300: '#F5A9C0',
  peach300: '#F5C28A',
  sand300: '#F2C97D',
} as const;

/** Artwork tile colours used behind category icons (food list, collections). */
export const tiles = {
  ember: '#C7692A',
  plum: '#8C3B5E',
  saffron: '#D99A2B',
  rose: '#C77DA8',
  cocoa: '#6B4A36',
  ocean: '#2A59B2',
  basil: '#4E8C4A',
  olive: '#7A9A3A',
  jade: '#3E8E6E',
  grape: '#5B3E8C',
  caramel: '#C98F5A',
  sage: '#86B36A',
  blush: '#C9799E',
  midnight: '#1D3B78',
  indigo: '#2B3E78',
  mauve: '#9C6B8E',
} as const;

/** Translucent colours (overlays, glass, scrims). */
export const alpha = {
  scrim: 'rgba(11,27,51,0.45)',
  scrimSoft: 'rgba(11,27,51,0.35)',
  overlay: 'rgba(5,30,58,0.4)',
  navy88: 'rgba(5,30,58,0.88)',
  navy80: 'rgba(5,30,58,0.8)',
  navy75: 'rgba(5,30,58,0.75)',
  navy55: 'rgba(5,30,58,0.55)',
  navy10: 'rgba(5,30,58,0.1)',
  navy0: 'rgba(5,30,58,0)',
  white96: 'rgba(255,255,255,0.96)',
  white92: 'rgba(255,255,255,0.92)',
  white90: 'rgba(255,255,255,0.9)',
  white88: 'rgba(255,255,255,0.88)',
  white85: 'rgba(255,255,255,0.85)',
  white80: 'rgba(255,255,255,0.8)',
  white75: 'rgba(255,255,255,0.75)',
  white70: 'rgba(255,255,255,0.7)',
  white55: 'rgba(255,255,255,0.55)',
  white35: 'rgba(255,255,255,0.35)',
  white18: 'rgba(255,255,255,0.18)',
  white14: 'rgba(255,255,255,0.14)',
  white10: 'rgba(255,255,255,0.1)',
  white08: 'rgba(255,255,255,0.08)',
  white05: 'rgba(255,255,255,0.05)',
  blue55: 'rgba(55,113,219,0.55)',
  blue18: 'rgba(55,113,219,0.18)',
  blue14: 'rgba(55,113,219,0.14)',
  blue12: 'rgba(55,113,219,0.12)',
  blue10: 'rgba(55,113,219,0.10)',
  blue0: 'rgba(55,113,219,0)',
  green14: 'rgba(28,155,82,0.14)',
  /** Soft page grey (gray25) at 0%, for fades into the soft surface. */
  soft0: 'rgba(247,248,252,0)',
  transparent: 'transparent',
} as const;

/** Semantic colour roles. */
export const colors = {
  // Text
  ink: palette.navy900,
  inkSoft: palette.slate700,
  inkMuted: palette.slate600,
  inkFaint: palette.slate400,
  inkOnDark: palette.white,
  inkOnDarkMuted: alpha.white85,
  link: palette.blue600,
  accent: palette.blue500,
  gold: palette.gold300,

  // Surfaces
  surface: palette.white,
  surfaceSoft: palette.gray25,
  surfaceMuted: palette.gray75,
  /** Placeholder shapes while content loads. */
  skeleton: palette.gray150,
  surfaceChip: palette.gray60,
  surfaceIce: palette.blue100,
  surfaceSelected: palette.blue50,
  surfaceTint: palette.blue10,
  surfaceDark: palette.navy900,
  surfaceDarkRaised: palette.navy800,
  /** Near-black navy behind the scanner. */
  surfaceDarkInk: palette.navyInk,

  // Lines
  border: palette.gray200,
  hairline: palette.gray100,
  borderBlue: palette.blue200,
  borderDashed: palette.blue300,
  borderStrong: palette.gray400,
  borderInput: palette.gray175,

  // Controls
  primary: palette.navy900,
  onPrimary: palette.white,
  action: palette.blue500,
  disabled: palette.gray250,
  disabledInk: palette.slate600,
  track: palette.gray300,
  trackOn: palette.navy900,
  radioBorder: palette.gray350,
  handle: palette.gray300,

  // Status
  success: palette.green600,
  successStrong: palette.green700,
  successSoft: palette.green50,
  successBorder: palette.green200,
  live: palette.green500,
  warning: palette.amber600,
  warningStrong: palette.amber800,
  warningSoft: palette.amber50,
  warningBorder: palette.sand300,
  danger: palette.red600,
  dangerSoft: palette.red50,
  wattle: palette.wattle400,
  // Charts
  chartBar: palette.blue300,
  chartBarSoft: palette.blue200,
  chartBarOn: palette.navy900,

  // Overlays
  overlay: alpha.overlay,
  scrim: alpha.scrim,
} as const;

export type ColorToken = keyof typeof colors;
