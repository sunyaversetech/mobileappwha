import { ScrollView, StyleSheet, View } from 'react-native';
import { BarChart } from '@/components/common/BarChart';
import { AppText, Card, Header, Screen } from '@/components/ui';
import { EARN_DAYS, EARN_NOTE, EARN_TX, EARN_WEEK, PAYOUT, type EarnTx } from '@/data/biz';
import { colors, gutter, radius, size, spacing, type ColorToken } from '@/theme';

const CHART_H = 86;
const TONE: Record<EarnTx['tone'], ColorToken> = { in: 'success', out: 'inkMuted', payout: 'ink' };

/** Next payout, this week's earnings by day and recent money in and out (BizMore earnings view). */
export default function BizEarnings() {
  return (
    <Screen background={colors.surfaceSoft}>
      <Header title="Earnings" />
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.body}>
        <Card tone="ice" padding={spacing.xl} gap={spacing.sm} radius={radius.x5}>
          <AppText variant="eyebrow" color="link">
            Next payout
          </AppText>
          <AppText variant="stat" size="display" lineHeight={38}>
            {PAYOUT.amount}
          </AppText>
          <AppText variant="body" color="inkSoft">{`${PAYOUT.date} · to ${PAYOUT.bank} ···· ${PAYOUT.last4}`}</AppText>
        </Card>

        <Card padding={spacing.x2} gap={spacing.ml}>
          <View style={styles.head}>
            <AppText variant="cardTitle">This week</AppText>
            <AppText variant="body" weight="bold">
              {EARN_WEEK.total}
            </AppText>
          </View>
          <BarChart
            data={EARN_DAYS.map((d) => ({ ...d, aria: `${d.label}, A$${d.value}` }))}
            height={CHART_H}
            active={EARN_WEEK.today}
            accessibilityLabel="Earnings by day"
          />
        </Card>

        <AppText variant="cardTitle" style={styles.section}>
          Activity
        </AppText>
        <Card padding={spacing.none} style={styles.list}>
          {EARN_TX.map((t, i) => (
            <View key={t.title} style={[styles.tx, i === EARN_TX.length - 1 && styles.last]}>
              <View style={styles.flex}>
                <AppText variant="body" weight="semibold">
                  {t.title}
                </AppText>
                <AppText variant="caption" color="inkMuted">
                  {t.sub}
                </AppText>
              </View>
              <AppText variant="body" weight="bold" color={TONE[t.tone]}>
                {t.amt}
              </AppText>
            </View>
          ))}
        </Card>
        <AppText variant="caption" color="inkMuted" lineHeight={18}>
          {EARN_NOTE}
        </AppText>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, minWidth: 0, gap: spacing.xxs },
  body: { padding: gutter, paddingTop: spacing.x2, gap: spacing.ml },
  head: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', gap: spacing.md },
  section: { marginTop: spacing.xs },
  list: { paddingHorizontal: spacing.x2 },
  tx: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: spacing.md, borderBottomWidth: size.hairline, borderBottomColor: colors.hairline },
  last: { borderBottomWidth: 0 },
});
