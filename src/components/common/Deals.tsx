import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { AppText, Button, Icon, Tap } from '@/components/ui';
import type { Deal } from '@/data/promos';
import { colors, gutter, radius, size, spacing } from '@/theme';
import { Coupon } from './Coupon';

/** Blue "first deal · +N more" bar under a detail page header (EventDetail, TeamProvider). */
export function DealsTeaser({ deals, onPress, style }: { deals: Deal[]; onPress: () => void; style?: StyleProp<ViewStyle> }) {
  if (!deals.length) return null;
  return (
    <Tap onPress={onPress} accessibilityLabel="See deals" style={[styles.teaser, style]}>
      <View style={styles.teaserIcon}>
        <Icon name="tag" size={15} color="accent" strokeWidth={2.1} />
      </View>
      <AppText variant="body" weight="semibold" numberOfLines={1} style={styles.flex}>
        {deals[0].title}
      </AppText>
      <AppText variant="bodySm" weight="semibold" color="link">
        {deals.length > 1 ? `+${deals.length - 1} more` : 'View'}
      </AppText>
      <Icon name="chevronRight" size={size.iconSm} color="link" />
    </Tap>
  );
}

export type DealListProps = {
  /** Copy under "App-only deals". */
  intro: string;
  deals: Deal[];
  /** Deal ids already claimed (button reads "View code"). */
  claimed: Record<string, boolean>;
  onClaim: (d: Deal) => void;
};

/** "App-only deals" intro, coupon cards with Claim / View code, and the small print (Deals tab). */
export function DealList({ intro, deals, claimed, onClaim }: DealListProps) {
  return (
    <View style={styles.list}>
      <View style={styles.intro}>
        <View style={styles.circle}>
          <Icon name="tag" size={size.icon} color="accent" strokeWidth={2.1} />
        </View>
        <View style={styles.flex}>
          <AppText variant="rowTitle">App-only deals</AppText>
          <AppText variant="bodySm" color="inkSoft" lineHeight={19}>
            {intro}
          </AppText>
        </View>
      </View>
      {deals.map((d) => {
        const on = !!claimed[d.id];
        return (
          <Coupon key={d.id} big={d.big} small={d.small}>
            <AppText variant="eyebrow" tracking="label" color="accent">
              {d.tag}
            </AppText>
            <AppText variant="rowTitle">{d.title}</AppText>
            <AppText variant="bodySm" color="inkMuted">
              {d.terms}
            </AppText>
            <View style={styles.foot}>
              <AppText variant="caption" color="inkMuted" style={styles.flex}>
                {d.ends}
                {d.left ? (
                  <AppText variant="caption" weight="semibold">
                    {` · ${d.left}`}
                  </AppText>
                ) : null}
              </AppText>
              <Button label={on ? 'View code' : 'Claim'} variant={on ? 'secondary' : 'primary'} size="xs" accessibilityLabel={`${on ? 'View code for' : 'Claim'} ${d.title}`} onPress={() => onClaim(d)} />
            </View>
          </Coupon>
        );
      })}
      <AppText variant="caption" color="inkMuted" lineHeight={18}>
        Deals are set by each business. One claim per person, while stocks last. Terms are shown on each deal.
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, minWidth: 0, gap: spacing.xxs },
  teaser: { marginHorizontal: gutter, height: size.buttonMd, borderRadius: radius.x2, backgroundColor: colors.surfaceSelected, paddingHorizontal: spacing.xl, flexDirection: 'row', alignItems: 'center', gap: spacing.ml },
  teaserIcon: { width: size.chipXs, height: size.chipXs, borderRadius: size.chipXs / 2, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' },
  list: { gap: spacing.lg },
  intro: { backgroundColor: colors.surfaceSelected, borderRadius: radius.x4, padding: spacing.x2, flexDirection: 'row', alignItems: 'flex-start', gap: spacing.lg },
  circle: { width: size.chipMd, height: size.chipMd, borderRadius: size.chipMd / 2, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' },
  foot: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.md, marginTop: spacing.md },
});
