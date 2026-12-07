import type { ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Path, Rect } from 'react-native-svg';
import { colors, palette, shadows, spacing } from '@/theme';

/** Stylised street map (the design's map tile) with an optional centred pin. */
export function MapPreview({ height, pin = true, children, style }: { height: number; pin?: boolean; children?: ReactNode; style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[styles.box, { height }, style]}>
      <Svg width="100%" height="100%" viewBox="0 0 366 520" preserveAspectRatio="xMidYMid slice" style={StyleSheet.absoluteFill}>
        <Rect width={366} height={520} fill={palette.mapLand} />
        <Path d="M-20 300 C 60 270, 120 330, 200 300 S 330 250, 400 280 L 400 340 C 320 310, 250 370, 180 350 S 40 330, -20 360 Z" fill={palette.mapWater} />
        <Rect x={24} y={40} width={110} height={80} rx={18} fill={palette.mapPark} />
        <Rect x={240} y={400} width={100} height={90} rx={18} fill={palette.mapPark} />
        <Path d="M0 180 H366 M0 440 H366 M90 0 V520 M270 0 V520" stroke={palette.white} strokeWidth={10} />
        <Path d="M0 90 L366 230 M40 520 L330 0" stroke={palette.white} strokeWidth={6} />
        <Path d="M0 250 H366 M183 0 V520" stroke={palette.white} strokeWidth={4} />
      </Svg>
      {pin ? (
        <View pointerEvents="none" style={styles.pinWrap}>
          <View style={styles.pin}>
            <View style={styles.pinDot} />
          </View>
        </View>
      ) : null}
      {children}
    </View>
  );
}

const PIN = 34;
const styles = StyleSheet.create({
  box: { position: 'relative', overflow: 'hidden', backgroundColor: colors.surfaceMuted },
  pinWrap: { position: 'absolute', left: '50%', top: '50%', marginLeft: -PIN / 2, marginTop: -PIN - spacing.xs },
  pin: {
    width: PIN,
    height: PIN,
    borderTopLeftRadius: PIN / 2,
    borderTopRightRadius: PIN / 2,
    borderBottomRightRadius: PIN / 2,
    transform: [{ rotate: '-45deg' }],
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadows.pin,
  },
  pinDot: { width: spacing.ml, height: spacing.ml, borderRadius: spacing.xs + 1, backgroundColor: colors.surface },
});
