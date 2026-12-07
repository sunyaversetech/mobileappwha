import { StyleSheet, View } from 'react-native';
import { AppText } from '@/components/ui';
import { colors, radius, spacing } from '@/theme';

const BOX = 52;

/** Square "14 / DEC" date tile (order summaries, confirmations). */
export function DateBadge({ day, mon, size = BOX }: { day: string; mon: string; size?: number }) {
  return (
    <View style={[styles.box, { width: size, height: size }]}>
      <AppText variant="cardTitle" lineHeight={20}>
        {day}
      </AppText>
      <AppText variant="eyebrow" weight="bold" tracking="label" color="link">
        {mon}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { borderRadius: radius.x2, backgroundColor: colors.surfaceSelected, alignItems: 'center', justifyContent: 'center', gap: spacing.none },
});
