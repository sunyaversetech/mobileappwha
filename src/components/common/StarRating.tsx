import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { Icon, Tap } from '@/components/ui';
import { colors } from '@/theme';

export type StarRatingProps = {
  value: number;
  /** Omit for a read-only display. */
  onChange?: (n: number) => void;
  /** Star glyph size. */
  size: number;
  /** Touch box per star (defaults to the glyph size). */
  hit?: number;
  hitHeight?: number;
  strokeWidth?: number;
  /** Label used for each star's accessibility text. */
  label?: (n: number) => string;
  style?: StyleProp<ViewStyle>;
};

/** Five stars, gold when on, outlined grey when off; tappable when `onChange` is set. */
export function StarRating({ value, onChange, size, hit = size, hitHeight, strokeWidth = 1.6, label, style }: StarRatingProps) {
  return (
    <View style={[styles.row, style]} accessibilityRole={onChange ? 'radiogroup' : undefined}>
      {[1, 2, 3, 4, 5].map((n) => {
        const on = n <= value;
        const star = <Icon name="star" size={size} color={on ? colors.wattle : colors.borderStrong} fill={on ? colors.wattle : colors.surface} strokeWidth={strokeWidth} />;
        return onChange ? (
          <Tap
            key={n}
            accessibilityRole="radio"
            accessibilityState={{ checked: n === value }}
            accessibilityLabel={label ? label(n) : `${n} star${n > 1 ? 's' : ''}`}
            onPress={() => onChange(n)}
            style={[styles.hit, { width: hit, height: hitHeight ?? hit }]}
          >
            {star}
          </Tap>
        ) : (
          <View key={n}>{star}</View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row' },
  hit: { alignItems: 'center', justifyContent: 'center' },
});
