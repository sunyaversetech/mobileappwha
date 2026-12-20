import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { useBizPayouts, useEarnings } from '@/api/hooks/useBiz';
import { BarChart } from '@/components/common/BarChart';
import { LoadState } from '@/components/common/LoadState';
import { AppText, Button, Card, Header, Screen } from '@/components/ui';
import { dayParts, payoutLine, toIso, txAmount, type EarnTx } from '@/data/biz';
import { aud } from '@/lib/booking';
import { timeAgo } from '@/lib/time';
import { usePullRefresh } from '@/lib/usePullRefresh';
import { colors, gutter, radius, size, spacing, type ColorToken } from '@/theme';

const CHART_H = 86;
const TONE: Record<EarnTx['tone'], ColorToken> = { in: 'success', out: 'inkMuted', payout: 'ink' };

/** Next payout, this week's earnings by day and recent money in and out (BizMore earnings view). */
export default function BizEarnings() {
  const q = useEarnings();
  const payouts = useBizPayouts();
  const refresh = usePullRefresh(q);
  const [today] = useState(() => toIso(new Date()));
  const e = q.data;
  const bank = payouts.data?.payouts.bank;
  const days = e?.week.days ?? [];
  const tx = e?.transactions ?? [];
  const active = days.findIndex((d) => d.date === today);

  return (
    <Screen background={colors.surfaceSoft}>
      <Header title="Earnings" />
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.body} refreshControl={refresh}>
        <LoadState skeleton="stats" query={q}>
          {e ? (
            <>
              <Card tone="ice" padding={spacing.xl} gap={spacing.sm} radius={radius.x5}>
                <AppText variant="eyebrow" color="link">
                  Next payout
                </AppText>
                <AppText variant="stat" size="display" lineHeight={38}>
                  {aud(e.next_payout.amount)}
                </AppText>
                <AppText variant="body" color="inkSoft">
                  {payoutLine(e.next_payout.date, bank)}
                </AppText>
                {e.pending > 0 ? <AppText variant="bodySm" color="inkMuted">{`${aud(e.pending)} more once bookings and events are over`}</AppText> : null}
                {!e.payouts_set_up ? <Button label="Set up payouts" size="sm" onPress={() => router.push('/biz-setup')} style={styles.start} /> : null}
              </Card>

              <Card padding={spacing.x2} gap={spacing.ml}>
                <View style={styles.head}>
                  <AppText variant="cardTitle">This week</AppText>
                  <AppText variant="body" weight="bold">
                    {`${aud(e.week.total)} earned`}
                  </AppText>
                </View>
                <BarChart
                  data={days.map((d) => {
                    const p = dayParts(d.date);
                    return { label: p.dow, value: d.amount, aria: `${p.label}, ${aud(d.amount)}` };
                  })}
                  height={CHART_H}
                  active={active < 0 ? undefined : active}
                  accessibilityLabel="Earnings by day"
                />
              </Card>

              <AppText variant="cardTitle" style={styles.section}>
                Activity
              </AppText>
              <Card padding={spacing.none} style={styles.list}>
                {tx.map((t, i) => (
                  <View key={`${t.at}-${i}`} style={[styles.tx, i === tx.length - 1 && styles.last]}>
                    <View style={styles.flex}>
                      <AppText variant="body" weight="semibold">
                        {t.title}
                      </AppText>
                      <AppText variant="caption" color="inkMuted">
                        {`${t.sub} · ${timeAgo(t.at)}`}
                      </AppText>
                    </View>
                    <AppText variant="body" weight="bold" color={TONE[t.tone]}>
                      {txAmount(t)}
                    </AppText>
                  </View>
                ))}
                {tx.length === 0 ? (
                  <AppText variant="body" color="inkMuted" style={styles.tx}>
                    No money in or out yet.
                  </AppText>
                ) : null}
              </Card>
              <AppText variant="caption" color="inkMuted" lineHeight={18}>
                {e.note}
              </AppText>
            </>
          ) : null}
        </LoadState>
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
  start: { alignSelf: 'flex-start', marginTop: spacing.xs },
});
