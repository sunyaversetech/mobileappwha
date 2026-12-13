import { StyleSheet, View } from 'react-native';
import type { ImageSource } from '@/assets/images';
import { AppImage, AppText, Icon, Tap } from '@/components/ui';
import { colors, radius, size, spacing, type IconName } from '@/theme';

export type RankRowProps = {
  n: number;
  title: string;
  meta: string;
  sig: string;
  sigColor: string;
  right: string;
  icon: IconName;
  tileBg: string;
  tileInk?: string;
  img?: ImageSource | null;
  /** 48 in the feed card, 64 on the collection page. */
  tileSize?: number;
  /** Top hairline (feed card) or bottom hairline (collection page). */
  divider?: 'top' | 'bottom';
  onPress?: () => void;
};

/** Numbered list row: rank, artwork tile, title/meta/signal and a right value. */
export function RankRow({ n, title, meta, sig, sigColor, right, icon, tileBg, tileInk = colors.onPrimary, img, tileSize = size.thumb, divider = 'top', onPress }: RankRowProps) {
  const big = tileSize > size.thumb;
  const content = (
    <>
      <AppText variant={big ? 'cardTitle' : 'sectionTitle'} style={styles.n}>
        {n}
      </AppText>
      <View style={[styles.tile, { width: tileSize, height: tileSize, backgroundColor: tileBg }]}>
        {img ? <AppImage source={img} /> : <Icon name={icon} size={big ? size.iconXl : size.iconLg} color={tileInk} strokeWidth={big ? 1.9 : 2} />}
      </View>
      <View style={styles.text}>
        <AppText variant="rowTitle" weight="bold" numberOfLines={1}>
          {title}
        </AppText>
        <AppText variant="bodySm" color="inkMuted" numberOfLines={1}>
          {meta}
        </AppText>
        <AppText variant="caption" weight="semibold" color={sigColor}>
          {sig}
        </AppText>
      </View>
      <AppText variant="body" weight="semibold">
        {right}
      </AppText>
    </>
  );
  const style = [styles.row, big && styles.rowLg, divider === 'top' ? styles.top : styles.bottom];
  return onPress ? (
    <Tap onPress={onPress} style={style}>
      {content}
    </Tap>
  ) : (
    <View style={style}>{content}</View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.lg, paddingVertical: spacing.ml },
  rowLg: { paddingVertical: spacing.lg },
  top: { borderTopWidth: size.hairline, borderTopColor: colors.border },
  bottom: { borderBottomWidth: size.hairline, borderBottomColor: colors.hairline },
  n: { width: spacing.x5 },
  tile: { borderRadius: radius.x2, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  text: { flex: 1, minWidth: 0, gap: 1 },
});
