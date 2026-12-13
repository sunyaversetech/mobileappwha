import type { ReactNode } from 'react';
import { Share, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import type { SaveKind } from '@/api/hooks/useSaved';
import { AppText, IconButton, useTopInset } from '@/components/ui';
import type { SavedPlace } from '@/data/feed';
import { colors, shadows, size, spacing } from '@/theme';
import { SaveButton } from './SaveButton';

export type DetailTopBarProps = {
  title: string;
  /** Turns the bar white (after the hero scrolls away). */
  solid: boolean;
  /** Item id for the save heart; omit to hide it. */
  saveId?: string;
  /** What the heart saves (default: an event). */
  saveKind?: SaveKind;
  place?: SavedPlace;
  onBack?: () => void;
  /** Extra buttons before share. */
  right?: ReactNode;
};

/** Floating back / share / save bar over a hero image that turns solid on scroll (event and provider pages). */
export function DetailTopBar({ title, solid, saveId, saveKind, place, onBack, right }: DetailTopBarProps) {
  const top = useTopInset(spacing.xs);
  const tone = solid ? 'muted' : 'white';
  return (
    <View style={[styles.bar, { paddingTop: top }, solid && styles.solid]}>
      <IconButton icon="chevronLeft" tone={tone} elevated={!solid} accessibilityLabel="Back" onPress={onBack ?? (() => (router.canGoBack() ? router.back() : router.replace('/explore')))} />
      <AppText variant="subTitle" size="input" weight="semibold" numberOfLines={1} style={[styles.title, !solid && styles.hidden]}>
        {title}
      </AppText>
      {right}
      <IconButton icon="share" tone={tone} elevated={!solid} accessibilityLabel="Share" onPress={() => Share.share({ message: title })} />
      {saveId ? <SaveButton id={saveId} title={title} kind={saveKind} place={place} tone={solid ? 'soft' : 'white'} btnSize={size.touch} elevated={!solid} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { position: 'absolute', top: 0, left: 0, right: 0, zIndex: 3, flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingHorizontal: spacing.lg, paddingBottom: spacing.ml },
  solid: { backgroundColor: colors.surface, borderBottomWidth: size.hairline, borderBottomColor: colors.border, ...shadows.soft },
  title: { flex: 1, minWidth: 0 },
  hidden: { opacity: 0 },
});
