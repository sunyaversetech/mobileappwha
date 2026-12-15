import { useState } from 'react';
import { ScrollView, Share, StyleSheet, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { useBiz, useReport } from '@/api/hooks/useBiz';
import { BarChart } from '@/components/common/BarChart';
import { LoadState } from '@/components/common/LoadState';
import { AppText, Button, Card, Chip, Header, Icon, ProgressBar, Screen, Segmented, Tap } from '@/components/ui';
import { RANGE_KEY, REPORT_ICONS, REPORT_RANGES, kpiDelta, reportCsv, reportTabs, type ReportRange } from '@/data/reports';
import { usePullRefresh } from '@/lib/usePullRefresh';
import { colors, gutter, radius, size, spacing } from '@/theme';

const CHART_H = 150;
const MANY_BARS = 9;
const VALUE_W = 64;

/** Sales, bookings, team, deals, reviews and page stats by date range with a tappable trend chart (BizReports). */
export default function BizReports() {
  const params = useLocalSearchParams<{ tab?: string }>();
  const { mode: bizMode, summary } = useBiz();
  const listed = bizMode === 'listed';
  const [range, setRange] = useState<ReportRange>('7 days');
  const [pick, setPick] = useState(params.tab || 'Overview');
  const [sel, setSel] = useState<number | null>(null);
  const [exported, setExported] = useState(false);

  const fallback = reportTabs(listed);
  const wanted = fallback.includes(pick) ? pick : 'Overview';
  const q = useReport(wanted, RANGE_KEY[range]);
  const refresh = usePullRefresh(q);
  const rep = q.data;
  const tabs = rep?.tabs ?? fallback;
  const tab = tabs.includes(pick) ? pick : 'Overview';
  const kpis = rep?.kpis ?? [];
  const chart = rep?.chart ?? { title: '', total: '', bars: [] };
  const lists = rep?.lists ?? [];
  const max = Math.max(...chart.bars.map((b) => b.value), 1);
  const selI = sel !== null && sel < chart.bars.length ? sel : chart.bars.findIndex((b) => b.value === max);
  const cur = chart.bars[selI];
  const goTab = (t: string) => {
    setPick(t);
    setSel(null);
  };
  const exportCsv = async () => {
    if (!rep) return;
    const res = await Share.share({ title: `${rep.tab} report`, message: reportCsv(rep, summary?.name ?? 'Business', range) });
    if (res.action === Share.sharedAction) setExported(true);
  };

  return (
    <Screen background={colors.surfaceSoft}>
      <Header title="Reports" large right={<Button label={exported ? 'Shared' : 'Export'} icon="download" variant="outline" size="sm" disabled={!rep} onPress={exportCsv} />}>
        <View style={styles.tools}>
          <Segmented
            items={REPORT_RANGES.map((r) => ({ key: r, label: r }))}
            value={range}
            onChange={(r) => {
              setRange(r);
              setSel(null);
            }}
          />
          <ScrollView horizontal showsHorizontalScrollIndicator={false} accessibilityRole="tablist" style={styles.bleed} contentContainerStyle={styles.chips}>
            {tabs.map((t) => (
              <Chip key={t} label={t} tone="medium" selected={tab === t} onPress={() => goTab(t)} />
            ))}
          </ScrollView>
        </View>
      </Header>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.body} refreshControl={refresh}>
        <LoadState skeleton="stats" query={q}>
          <View style={styles.grid}>
            {kpis.map((k) => (
              <Card key={k.label} padding={spacing.lg} gap={spacing.xs} style={styles.kpi}>
                <AppText variant="bodySm" color="inkMuted">
                  {k.label}
                </AppText>
                <AppText variant="stat">{k.text}</AppText>
                <AppText variant="caption" weight="semibold" color={k.delta_pct != null && k.up ? 'successStrong' : 'inkMuted'}>
                  {kpiDelta(k)}
                </AppText>
              </Card>
            ))}
          </View>

          <Card padding={spacing.x2} gap={spacing.md}>
            <View style={styles.head}>
              <AppText variant="subTitle" style={styles.shrink}>
                {chart.title}
              </AppText>
              <AppText variant="bodySm" color="inkMuted">
                {chart.total}
              </AppText>
            </View>
            <AppText variant="bodySm" color="inkSoft" accessibilityLiveRegion="polite">
              {cur ? `${cur.full}: ${cur.text}` : ''}
            </AppText>
            <BarChart
              data={chart.bars.map((b) => ({ label: b.label, value: b.value, aria: `${b.full}, ${b.text}` }))}
              height={CHART_H}
              active={selI}
              onPick={setSel}
              color={colors.chartBar}
              baseline
              gap={chart.bars.length > MANY_BARS ? spacing.xs : spacing.md}
              accessibilityLabel={chart.title}
            />
          </Card>

          {lists.map((l) => (
            <Card key={l.title} padding={spacing.x2} gap={spacing.md}>
              <View style={styles.head}>
                <AppText variant="subTitle" style={styles.shrink}>
                  {l.title}
                </AppText>
                {l.note ? (
                  <AppText variant="caption" color="inkMuted">
                    {l.note}
                  </AppText>
                ) : null}
              </View>
              {l.rows.map((r) => (
                <View key={r.k} style={styles.rowWrap}>
                  <View style={styles.row}>
                    <AppText variant="body" weight="semibold" numberOfLines={1} style={styles.shrinkFill}>
                      {r.k}
                    </AppText>
                    {r.sub ? (
                      <AppText variant="caption" color="inkMuted">
                        {r.sub}
                      </AppText>
                    ) : null}
                    <AppText variant="body" weight="bold" align="right" style={styles.value}>
                      {r.v}
                    </AppText>
                  </View>
                  <ProgressBar value={r.pct / 100} height={spacing.sm} track={colors.surfaceSelected} fill={colors.link} />
                </View>
              ))}
            </Card>
          ))}

          {tab === 'Overview' ? (
            <View style={styles.grid}>
              {tabs
                .filter((t) => t !== 'Overview')
                .map((t) => (
                  <Tap key={t} onPress={() => goTab(t)} style={styles.jump}>
                    <Icon name={REPORT_ICONS[t]} size={size.iconMd} strokeWidth={2} />
                    <AppText variant="body" weight="semibold" style={styles.shrinkFill}>
                      {t}
                    </AppText>
                  </Tap>
                ))}
            </View>
          ) : null}

          <AppText variant="caption" color="inkFaint" lineHeight={18}>
            {exported ? 'Shared as a CSV.' : 'Tap a bar to see its exact number. Sales count bookings paid in the app, bookings paid at the venue once they’ve happened, and ticket sales.'}
          </AppText>
        </LoadState>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  tools: { gap: spacing.ml, marginTop: spacing.sm },
  bleed: { marginHorizontal: -gutter, flexGrow: 0 },
  chips: { paddingHorizontal: gutter, gap: spacing.md },
  body: { padding: gutter, paddingTop: spacing.x2, paddingBottom: spacing.x9, gap: spacing.ml },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md },
  kpi: { flexBasis: '47%', flexGrow: 1 },
  head: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: spacing.md },
  shrink: { flexShrink: 1 },
  shrinkFill: { flex: 1, minWidth: 0 },
  rowWrap: { gap: spacing.sm },
  row: { flexDirection: 'row', alignItems: 'baseline', gap: spacing.md },
  value: { minWidth: VALUE_W },
  jump: {
    flexBasis: '47%',
    flexGrow: 1,
    minHeight: size.buttonLg + spacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    borderRadius: radius.x3,
    borderWidth: size.hairline,
    borderColor: colors.hairline,
    backgroundColor: colors.surface,
  },
});
