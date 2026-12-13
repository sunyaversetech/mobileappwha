import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { BarChart } from '@/components/common/BarChart';
import { AppText, Button, Card, Chip, Header, Icon, ProgressBar, Screen, Segmented, Tap } from '@/components/ui';
import { REPORT_ICONS, REPORT_RANGES, buildReport, reportTabs, type ReportRange } from '@/data/reports';
import { useApp } from '@/store/AppStore';
import { colors, gutter, radius, size, spacing } from '@/theme';
import { useBiz } from '@/api/hooks/useBiz';

const CHART_H = 150;
const MANY_BARS = 9;
const VALUE_W = 64;

/** Sales, bookings, team, deals, reviews and page stats by date range with a tappable trend chart (BizReports). */
export default function BizReports() {
  const params = useLocalSearchParams<{ tab?: string }>();
  const { user } = useApp();
  const { mode: bizMode } = useBiz();
  const listed = bizMode === 'listed';
  const tabs = reportTabs(listed);
  const [range, setRange] = useState<ReportRange>('7 days');
  const [pick, setPick] = useState(params.tab && tabs.includes(params.tab) ? params.tab : 'Overview');
  const [sel, setSel] = useState<number | null>(null);
  const [exported, setExported] = useState(false);

  const tab = tabs.includes(pick) ? pick : 'Overview';
  const { chart, kpis, lists } = buildReport(listed, tab, range);
  const max = Math.max(...chart.bars.map((b) => b.value), 1);
  const selI = sel !== null && sel < chart.bars.length ? sel : chart.bars.findIndex((b) => b.value === max);
  const cur = chart.bars[selI];
  const goTab = (t: string) => {
    setPick(t);
    setSel(null);
  };

  return (
    <Screen background={colors.surfaceSoft}>
      <Header title="Reports" large right={<Button label={exported ? 'Sent' : 'Export'} icon="download" variant="outline" size="sm" onPress={() => setExported(true)} />}>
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

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.body}>
        <View style={styles.grid}>
          {kpis.map((k) => (
            <Card key={k.label} padding={spacing.lg} gap={spacing.xs} style={styles.kpi}>
              <AppText variant="bodySm" color="inkMuted">
                {k.label}
              </AppText>
              <AppText variant="stat">{k.value}</AppText>
              <AppText variant="caption" weight="semibold" color={k.up ? 'successStrong' : 'inkMuted'}>
                {k.delta}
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
                <ProgressBar value={r.pct} height={spacing.sm} track={colors.surfaceSelected} fill={colors.link} />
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
          {exported ? `We’ve emailed a CSV of this report to ${user.email}.` : 'Tap a bar to see its exact number. Figures include bookings and tickets paid in WHA.'}
        </AppText>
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
