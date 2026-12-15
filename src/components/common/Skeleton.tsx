import { useEffect, useState, type ReactNode } from 'react';
import { AccessibilityInfo, Animated, Easing, Platform, StyleSheet, View, type DimensionValue, type StyleProp, type ViewStyle } from 'react-native';
import { colors, gutter, motion, radius, size, spacing } from '@/theme';

/**
 * The page's shape while it loads:
 * - rows: list rows with a square thumbnail (bookings, events, services)
 * - people: rows with a round avatar (clients, team, reviews, notifications)
 * - list: plain rows without a picture (settings, cards on file)
 * - cards: picture cards (deals, collections, the Explore feed)
 * - detail: a full-width photo with a title and text (event and business pages)
 * - form: labelled fields and a button (editors, checkout)
 * - stats: number tiles, a chart and rows (earnings, reports)
 * - chips: a wrap of time slots or options
 * - blocks: full-width tappable rows (time slots)
 * - note: one summary card
 */
export type SkeletonKind = 'rows' | 'people' | 'list' | 'cards' | 'detail' | 'form' | 'stats' | 'chips' | 'blocks' | 'note';

const DEFAULT_COUNT: Record<SkeletonKind, number> = { rows: 5, people: 5, list: 6, cards: 3, detail: 4, form: 4, stats: 3, chips: 9, blocks: 6, note: 1 };
/** How faint the shapes get at the low point of the fade. */
const PULSE_LOW = 0.45;
const LINE = { title: 16, text: 12, heading: 24 };
const CARD_IMAGE = 150;
const TILE_H = 76;
const CHART_H = 170;
const CHIP_W = 86;
const BLOCK_H = 110;

/** One fade for the whole skeleton, so every shape pulses together. Still when the person has reduced motion on. */
function usePulse() {
  const [opacity] = useState(() => new Animated.Value(1));
  useEffect(() => {
    let loop: Animated.CompositeAnimation | null = null;
    let live = true;
    const half = (toValue: number) => Animated.timing(opacity, { toValue, duration: motion.pulse, easing: Easing.inOut(Easing.ease), useNativeDriver: Platform.OS !== 'web' });
    void AccessibilityInfo.isReduceMotionEnabled()
      .catch(() => false)
      .then((reduce) => {
        if (!live || reduce) return;
        loop = Animated.loop(Animated.sequence([half(PULSE_LOW), half(1)]));
        loop.start();
      });
    return () => {
      live = false;
      loop?.stop();
    };
  }, [opacity]);
  return opacity;
}

/** A grey placeholder shape. */
export function Bone({ w = '100%', h = LINE.text, r = radius.md, style }: { w?: DimensionValue; h?: number; r?: number; style?: StyleProp<ViewStyle> }) {
  return <View style={[styles.bone, { width: w, height: h, borderRadius: r }, style]} />;
}

function Row({ thumb }: { thumb: 'square' | 'circle' | 'none' }) {
  return (
    <View style={styles.row}>
      {thumb === 'none' ? null : <Bone w={size.thumb} h={size.thumb} r={thumb === 'circle' ? size.thumb / 2 : radius.x2} />}
      <View style={styles.texts}>
        <Bone w="68%" h={LINE.title} />
        <Bone w="42%" />
      </View>
    </View>
  );
}

const repeat = (n: number, draw: (i: number) => ReactNode) => Array.from({ length: n }, (_, i) => draw(i));

function Shapes({ kind, count }: { kind: SkeletonKind; count: number }) {
  switch (kind) {
    case 'rows':
    case 'people':
    case 'list':
      return <View style={styles.rows}>{repeat(count, (i) => <Row key={i} thumb={kind === 'rows' ? 'square' : kind === 'people' ? 'circle' : 'none'} />)}</View>;
    case 'cards':
      return (
        <View style={styles.stack}>
          {repeat(count, (i) => (
            <View key={i} style={styles.card}>
              <Bone h={CARD_IMAGE} r={radius.none} />
              <View style={styles.cardText}>
                <Bone w="72%" h={LINE.title} />
                <Bone w="48%" />
              </View>
            </View>
          ))}
        </View>
      );
    case 'detail':
      return (
        <View>
          <Bone h={size.hero} r={radius.none} />
          <View style={styles.detail}>
            <Bone w="78%" h={LINE.heading} />
            <Bone w="46%" />
            <View style={styles.lines}>{repeat(count, (i) => <Bone key={i} w={i === count - 1 ? '58%' : '100%'} />)}</View>
            <Bone h={BLOCK_H} r={radius.x4} />
          </View>
        </View>
      );
    case 'form':
      return (
        <View style={styles.stack}>
          <Bone w="62%" h={LINE.heading} />
          <Bone w="86%" />
          {repeat(count, (i) => (
            <View key={i} style={styles.field}>
              <Bone w="30%" />
              <Bone h={size.field} r={radius.x3} />
            </View>
          ))}
          <Bone h={size.button} r={size.button / 2} style={styles.button} />
        </View>
      );
    case 'stats':
      return (
        <View style={styles.stack}>
          <View style={styles.tiles}>{repeat(3, (i) => <Bone key={i} w="auto" h={TILE_H} r={radius.x3} style={styles.tile} />)}</View>
          <Bone h={CHART_H} r={radius.x4} />
          <View style={styles.rows}>{repeat(count, (i) => <Row key={i} thumb="none" />)}</View>
        </View>
      );
    case 'chips':
      return <View style={styles.chips}>{repeat(count, (i) => <Bone key={i} w={CHIP_W} h={size.chip} r={size.chip / 2} />)}</View>;
    case 'blocks':
      return <View style={styles.blocks}>{repeat(count, (i) => <Bone key={i} h={size.buttonLg} r={radius.x2} />)}</View>;
    case 'note':
      return (
        <View style={[styles.note, styles.stack]}>
          {repeat(count, (i) => (
            <View key={i} style={styles.lines}>
              <Bone w="58%" h={LINE.title} />
              <Bone />
              <Bone w="76%" />
            </View>
          ))}
        </View>
      );
  }
}

export type SkeletonProps = {
  kind?: SkeletonKind;
  /** How many rows, cards, fields or chips (each kind has a sensible default). */
  count?: number;
  /** Page gutters, for a skeleton that fills a whole screen. */
  padded?: boolean;
  style?: StyleProp<ViewStyle>;
};

/** Pulsing placeholder shaped like the content that's loading. */
export function Skeleton({ kind = 'rows', count, padded, style }: SkeletonProps) {
  const opacity = usePulse();
  return (
    <Animated.View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel="Loading"
      style={[styles.wrap, padded && kind !== 'detail' && styles.padded, { opacity }, style]}
    >
      <Shapes kind={kind} count={count ?? DEFAULT_COUNT[kind]} />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignSelf: 'stretch' },
  padded: { paddingHorizontal: gutter, paddingTop: spacing.x3 },
  bone: { backgroundColor: colors.skeleton },
  rows: { gap: spacing.xl },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.lg, minHeight: size.thumb },
  texts: { flex: 1, gap: spacing.md },
  stack: { gap: spacing.x2 },
  card: { borderRadius: radius.x4, borderWidth: size.hairline, borderColor: colors.hairline, overflow: 'hidden', backgroundColor: colors.surface },
  cardText: { padding: spacing.x2, gap: spacing.md },
  detail: { paddingHorizontal: gutter, paddingTop: spacing.x4, gap: spacing.ml },
  lines: { gap: spacing.md, paddingVertical: spacing.xs },
  field: { gap: spacing.md },
  button: { marginTop: spacing.md },
  tiles: { flexDirection: 'row', gap: spacing.md },
  tile: { flex: 1 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md },
  blocks: { gap: spacing.ml },
  note: { borderRadius: radius.x4, backgroundColor: colors.surfaceSoft, padding: spacing.x2 },
});
