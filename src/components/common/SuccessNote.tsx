import { StyleSheet, View } from 'react-native';
import { AppText, Icon } from '@/components/ui';
import { colors, spacing } from '@/theme';

const BADGE = 60;

/** Green tick, title and message shown when a sheet's task is done. */
export function SuccessNote({ title, message }: { title: string; message: string }) {
  return (
    <View style={styles.wrap}>
      <View style={styles.badge}>
        <Icon name="check" size={28} color="success" strokeWidth={2.6} />
      </View>
      <AppText variant="sectionTitle" align="center">
        {title}
      </AppText>
      <AppText variant="bodyLg" color="inkSoft" align="center">
        {message}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', gap: spacing.ml, paddingTop: spacing.ml, paddingBottom: spacing.xs },
  badge: { width: BADGE, height: BADGE, borderRadius: BADGE / 2, backgroundColor: colors.successSoft, alignItems: 'center', justifyContent: 'center' },
});
