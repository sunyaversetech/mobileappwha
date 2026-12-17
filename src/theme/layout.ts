import { Platform, type ViewStyle } from 'react-native';
import { palette } from './colors';

/** Spacing scale (px). */
export const spacing = {
  none: 0,
  hair: 1,
  xxs: 2,
  xs: 4,
  sm: 6,
  md: 8,
  ml: 10,
  lg: 12,
  xl: 14,
  x2: 16,
  x3: 18,
  x4: 20,
  x5: 22,
  x6: 24,
  x7: 26,
  x8: 28,
  x9: 30,
  x10: 32,
  x12: 36,
  x14: 40,
  x16: 48,
  x20: 54,
} as const;

/** Horizontal page gutter used by almost every screen. */
export const gutter = spacing.x4;

/** Corner radius scale (px). */
export const radius = {
  none: 0,
  xxs: 2,
  xs: 3,
  sm: 4,
  md: 6,
  ml: 8,
  lg: 10,
  xl: 12,
  x2: 14,
  x3: 16,
  x4: 18,
  x5: 20,
  x6: 22,
  x7: 24,
  x8: 26,
  x9: 28,
  x10: 34,
  pill: 999,
} as const;

/** Common control heights (px). */
export const size = {
  hairline: 1,
  /** Full-width photo at the top of event and business pages. */
  hero: 290,
  /** Emphasised outline (inputs, outline buttons, selected cards, dashed add tiles). */
  border: 1.5,
  /** Selected choice cards and tiles. */
  borderBold: 2,
  /** Progress tracks and step bars. */
  progress: 6,
  stepBar: 4,
  /** Status tags ("Confirmed", "Next") and their larger tappable version. */
  tag: 26,
  tagLg: 30,
  /** Unread dot on icon buttons. */
  badgeDot: 9,
  dot: 8,
  iconSm: 14,
  icon: 18,
  iconMd: 20,
  iconLg: 22,
  iconXl: 26,
  iconHero: 40,
  touch: 44,
  chip: 40,
  chipMd: 36,
  chipSm: 32,
  chipXs: 28,
  input: 52,
  field: 50,
  segment: 42,
  button: 54,
  buttonMd: 48,
  buttonLg: 56,
  avatarSm: 36,
  avatar: 48,
  avatarLg: 64,
  avatarXl: 80,
  thumb: 48,
  thumbLg: 64,
  navBar: 68,
  navItem: 56,
  headerTop: 54,
  sheetHandleW: 40,
  sheetHandleH: 5,
  toggleW: 48,
  toggleH: 28,
  toggleKnob: 22,
  radio: 24,
} as const;

type Shadow = Pick<ViewStyle, 'shadowColor' | 'shadowOffset' | 'shadowOpacity' | 'shadowRadius' | 'elevation'>;

const shadow = (y: number, blur: number, opacity: number, elevation: number, color: string = palette.navy900): Shadow =>
  Platform.select<Shadow>({
    android: { elevation, shadowColor: color },
    default: { shadowColor: color, shadowOffset: { width: 0, height: y }, shadowOpacity: opacity, shadowRadius: blur / 2 },
  }) as Shadow;

/** Shadow presets (iOS shadow + Android elevation). */
export const shadows = {
  none: {} as Shadow,
  knob: shadow(1, 3, 0.25, 2),
  chip: shadow(2, 8, 0.12, 2),
  soft: shadow(4, 12, 0.08, 3),
  card: shadow(8, 24, 0.08, 4),
  raised: shadow(8, 20, 0.22, 8),
  button: shadow(10, 24, 0.18, 6),
  floating: shadow(14, 34, 0.14, 10),
  sheet: shadow(-8, 24, 0.06, 12),
  pin: shadow(8, 18, 0.3, 8),
} as const;

/** Durations for small UI animations (ms). */
/** Text inputs: no focus ring (the browser draws one on web). */
export const noFocusRing = { outlineWidth: 0 } as const;

export const motion = {
  fast: 160,
  base: 280,
  toast: 1800,
  /** One half of the loading skeleton's fade. */
  pulse: 850,
} as const;
