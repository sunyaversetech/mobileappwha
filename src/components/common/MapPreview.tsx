import { useImperativeHandle, useRef, useState, type ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Path, Rect } from 'react-native-svg';
import { AppText, Icon, IconButton, Tap } from '@/components/ui';
import { PLACE_ZOOM, type LatLng, type MapHandle } from '@/lib/leaflet';
import { colors, palette, radius, shadows, size, spacing } from '@/theme';
import { LeafletMap } from './LeafletMap';

export type MapPreviewProps = {
  height: number;
  /** Centred pin (the point the map is about). */
  pin?: boolean;
  /** Where the map is centred; without it the drawn map shows. */
  center?: LatLng | null;
  zoom?: number;
  /** Drag and pinch the map; otherwise it's a still picture. */
  interactive?: boolean;
  /** The centre after the person drags the map. */
  onMove?: (c: LatLng) => void;
  /** Tapping a still map (e.g. directions). */
  onPress?: () => void;
  accessibilityLabel?: string;
  mapRef?: React.Ref<MapHandle>;
  /** Zoom in / out buttons (top right). */
  zoomControls?: boolean;
  /** Expand / shrink button above the zoom buttons. */
  onExpand?: () => void;
  expanded?: boolean;
  /** Note in the bottom-left corner, e.g. how to move the pin. */
  hint?: string;
  /** Buttons and labels over the map. */
  children?: ReactNode;
  style?: StyleProp<ViewStyle>;
};

/** Leaflet map with a centred pin, over the design's drawn map, which shows while tiles load or when there's no place. */
export function MapPreview({ height, pin = true, center, zoom = PLACE_ZOOM, interactive, onMove, onPress, accessibilityLabel, mapRef, zoomControls, onExpand, expanded, hint, children, style }: MapPreviewProps) {
  const [ready, setReady] = useState(false);
  const map = useRef<MapHandle>(null);
  useImperativeHandle(mapRef, () => ({
    zoomIn: () => map.current?.zoomIn(),
    zoomOut: () => map.current?.zoomOut(),
    setView: (c, z) => map.current?.setView(c, z),
  }));
  const body = (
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
      {center ? (
        <View style={[StyleSheet.absoluteFill, !ready && styles.loading]} pointerEvents={interactive ? 'auto' : 'none'}>
          <LeafletMap center={center} zoom={zoom} interactive={interactive} onMove={onMove} onReady={() => setReady(true)} ref={map} />
        </View>
      ) : null}
      {pin ? (
        <View pointerEvents="none" style={styles.pinWrap}>
          <View style={styles.pin}>
            <View style={styles.pinDot} />
          </View>
        </View>
      ) : null}
      {onExpand ? (
        <IconButton icon={expanded ? 'shrink' : 'expand'} tone="white" square size={size.chip} iconSize={size.icon} accessibilityLabel={expanded ? 'Shrink map' : 'Expand map'} onPress={onExpand} style={styles.expand} />
      ) : null}
      {zoomControls ? (
        <View style={[styles.zoom, onExpand && styles.zoomLow]}>
          <IconButton icon="plus" tone="white" square size={size.chip} iconSize={size.iconSm + 2} strokeWidth={2.6} accessibilityLabel="Zoom in" onPress={() => map.current?.zoomIn()} style={styles.zoomIn} />
          <IconButton icon="minus" tone="white" square size={size.chip} iconSize={size.iconSm + 2} strokeWidth={2.6} accessibilityLabel="Zoom out" onPress={() => map.current?.zoomOut()} style={styles.zoomOut} />
        </View>
      ) : null}
      {hint ? (
        <View pointerEvents="none" style={styles.hint}>
          <Icon name="move" size={size.iconSm} color="inkSoft" />
          <AppText variant="caption" weight="semibold" color="inkSoft">
            {hint}
          </AppText>
        </View>
      ) : null}
      {children}
    </View>
  );
  return onPress ? (
    <Tap onPress={onPress} accessibilityRole="button" accessibilityLabel={accessibilityLabel} pressedOpacity={0.9}>
      {body}
    </Tap>
  ) : (
    body
  );
}

/** A map with a title and note under it, in a rounded card. `onTouchChange` says when a finger is on it, so the page can stop scrolling. */
export function MapCard({ title, sub, onTouchChange, children, style }: { title: string; sub?: string; onTouchChange?: (on: boolean) => void; children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[styles.card, style]} onTouchStart={() => onTouchChange?.(true)} onTouchEnd={() => onTouchChange?.(false)} onTouchCancel={() => onTouchChange?.(false)}>
      {children}
      <View style={styles.cardText}>
        <AppText variant="rowTitle">{title}</AppText>
        {sub ? (
          <AppText variant="bodySm" color="inkMuted">
            {sub}
          </AppText>
        ) : null}
      </View>
    </View>
  );
}

const PIN = 34;
/** Inside the zoom block's border, so the corners line up. */
const ZOOM_INNER_R = radius.xl - size.hairline;
const styles = StyleSheet.create({
  box: { position: 'relative', overflow: 'hidden', backgroundColor: colors.surfaceMuted },
  // Kept mounted so tiles load, but hidden until they have.
  loading: { opacity: 0 },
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
  expand: { position: 'absolute', top: spacing.ml, right: spacing.ml, borderWidth: size.hairline, borderColor: colors.border, ...shadows.soft },
  // Each button rounds its own outer corners, so the pair looks like one rounded block without clipping (which would also drop the shadow on iOS).
  zoom: { position: 'absolute', top: spacing.ml, right: spacing.ml, borderRadius: radius.xl, borderWidth: size.hairline, borderColor: colors.border, backgroundColor: colors.surface, ...shadows.soft },
  zoomLow: { top: spacing.ml + size.chip + spacing.md },
  zoomIn: { borderBottomWidth: size.hairline, borderBottomColor: colors.border, borderRadius: ZOOM_INNER_R, borderBottomLeftRadius: 0, borderBottomRightRadius: 0 },
  zoomOut: { borderRadius: ZOOM_INNER_R, borderTopLeftRadius: 0, borderTopRightRadius: 0 },
  hint: { position: 'absolute', left: spacing.ml, bottom: spacing.ml, height: size.chipXs, paddingHorizontal: spacing.ml, borderRadius: size.chipXs / 2, backgroundColor: colors.surface, flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  card: { backgroundColor: colors.surface, borderWidth: size.hairline, borderColor: colors.hairline, borderRadius: radius.x4, overflow: 'hidden' },
  cardText: { paddingTop: spacing.xl, paddingHorizontal: spacing.x2, paddingBottom: spacing.x2, gap: spacing.xxs },
});
