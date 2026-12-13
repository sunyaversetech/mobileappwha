import { StyleSheet, View } from 'react-native';
import { AppText, Icon } from '@/components/ui';
import { colors, spacing } from '@/theme';

const BADGE = 60;
const BADGE_PAGE = 64;

/**
 * Tick, title and message shown when a task is done.
 * `sheet` (default): centred green tick inside a sheet. `page`: left-aligned blue tick filling a screen (deal or event published).
 */
export function SuccessNote({ title, message, variant = 'sheet' }: { title: string; message: string; variant?: 'sheet' | 'page' }) {
  const page = variant === 'page';
  return (
    <View style={page ? styles.page : styles.wrap}>
      <View style={[styles.badge, page && styles.badgePage]}>
        <Icon name="check" size={page ? 30 : 28} color={page ? 'ink' : 'success'} strokeWidth={2.6} />
      </View>
      <AppText variant={page ? 'pageTitle' : 'sectionTitle'} align={page ? 'left' : 'center'}>
        {title}
      </AppText>
      <AppText variant="bodyLg" color={page ? 'inkMuted' : 'inkSoft'} align={page ? 'left' : 'center'} lineHeight={page ? 23 : undefined}>
        {message}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', gap: spacing.ml, paddingTop: spacing.ml, paddingBottom: spacing.xs },
  page: { gap: spacing.md, paddingTop: spacing.x9 },
  badge: { width: BADGE, height: BADGE, borderRadius: BADGE / 2, backgroundColor: colors.successSoft, alignItems: 'center', justifyContent: 'center' },
  badgePage: { width: BADGE_PAGE, height: BADGE_PAGE, borderRadius: BADGE_PAGE / 2, backgroundColor: colors.surfaceSelected },
});
