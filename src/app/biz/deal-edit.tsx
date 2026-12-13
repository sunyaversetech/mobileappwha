import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { ChipGroup } from '@/components/common/ChipGroup';
import { Coupon } from '@/components/common/Coupon';
import { SuccessNote } from '@/components/common/SuccessNote';
import { AppText, Button, GroupLabel, Header, Screen, StickyFooter, SwitchRow, TextField } from '@/components/ui';
import { CATALOG_DEALS } from '@/data/biz';
import { DEAL_ENDS, DEAL_LIMITS, DEAL_TYPES, DEAL_USES_TEXT, dealMoreOptions, dealPreview, type DealType } from '@/data/bizEditors';
import { colors, gutter, radius, spacing } from '@/theme';
import { useBiz } from '@/api/hooks/useBiz';

const backToDeals = () => router.navigate({ pathname: '/catalog', params: { tab: 'Deals' } });

/** Create or edit an app-only deal with a live preview, then publish it (BizDealEdit). */
export default function BizDealEdit() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { mode: bizMode } = useBiz();
  const listed = bizMode === 'listed';
  const existing = id ? CATALOG_DEALS[listed ? 'listed' : 'takes'].find((d) => d.id === id) : undefined;

  const [type, setType] = useState<DealType>('pct');
  const [val, setVal] = useState('20');
  const [title, setTitle] = useState(existing?.title ?? '');
  const [terms, setTerms] = useState('');
  const [ends, setEnds] = useState('2 weeks');
  const [limit, setLimit] = useState(DEAL_LIMITS[0]);
  const [newOnly, setNewOnly] = useState(true);
  const [more, setMore] = useState<Record<string, string>>({});
  const [code, setCode] = useState(existing?.code ?? '');
  const [done, setDone] = useState(false);

  const p = dealPreview(type, val, listed);
  const ok = type === 'free' || !!val.trim();
  const shownTitle = title.trim() || p.title;
  const shownCode = code || p.code;
  const left = limit === DEAL_LIMITS[0] ? '' : ` · ${limit.replace('First ', '')} left`;
  const moreOpts = dealMoreOptions(listed);

  return (
    <Screen>
      <Header title={done ? 'Deal published' : existing ? 'Edit deal' : 'New deal'} onBack={backToDeals} />
      <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={styles.body}>
        {done ? (
          <SuccessNote variant="page" title="Your deal is live" message={`“${shownTitle}” now shows on your page and in Deals near you. We’ll let customers who saved your business know.`} />
        ) : (
          <>
            <AppText variant="eyebrow" tracking="label" color="inkMuted">
              Preview
            </AppText>
            <Coupon big={p.big} small={p.small}>
              <AppText variant="eyebrow" tracking="label" color="accent">
                {newOnly || type === 'first' ? 'New customers' : 'App exclusive'}
              </AppText>
              <AppText variant="rowTitle" lineHeight={20}>
                {shownTitle}
              </AppText>
              <AppText variant="bodySm" color="inkMuted">
                {terms.trim() || (newOnly ? 'New customers only.' : 'One use per person.')}
              </AppText>
              <AppText variant="caption" color="inkMuted" style={styles.ends}>
                {DEAL_ENDS[ends] + left}
              </AppText>
            </Coupon>

            <ChipGroup
              label="Deal type"
              options={DEAL_TYPES.map((t) => t.label)}
              value={DEAL_TYPES.find((t) => t.key === type)?.label}
              onChange={(l) => {
                const k = DEAL_TYPES.find((t) => t.label === l)?.key ?? type;
                setType(k);
                if (k === 'first') setNewOnly(true);
              }}
            />
            {type !== 'free' ? (
              <TextField label={type === 'amt' ? 'Amount off (A$)' : 'Percent off'} value={val} onChangeText={(v) => setVal(v.replace(/[^0-9.]/g, ''))} keyboardType="decimal-pad" placeholder={type === 'amt' ? '10' : '20'} />
            ) : null}
            <TextField label="Title" value={title} onChangeText={setTitle} placeholder={p.title} />
            <TextField label="Terms" multiline value={terms} onChangeText={setTerms} placeholder="e.g. New customers only. Any haircut." />
            <ChipGroup label="Ends" options={Object.keys(DEAL_ENDS)} value={ends} onChange={setEnds} />
            <ChipGroup label="How many" options={DEAL_LIMITS} value={limit} onChange={setLimit} />
            <SwitchRow label="New customers only" sub="People who haven’t booked with you before" value={newOnly} onChange={setNewOnly} last />

            <GroupLabel style={styles.section}>More options</GroupLabel>
            {moreOpts.map((m) => (
              <ChipGroup key={m.key} label={m.label} hint={m.sub} options={m.options} value={more[m.key] ?? m.options[0]} onChange={(v) => setMore({ ...more, [m.key]: v })} />
            ))}
            <TextField
              label="Custom code (optional)"
              value={code}
              onChangeText={(v) => setCode(v.toUpperCase().replace(/[^A-Z0-9-]/g, ''))}
              placeholder={p.code}
              autoCapitalize="characters"
              autoCorrect={false}
            />
            <View style={styles.info}>
              <AppText variant="bodySm" color="inkSoft" lineHeight={19}>
                {`${DEAL_USES_TEXT[more.uses ?? 'Once']} Your code is `}
                <AppText variant="bodySm" weight="bold">
                  {shownCode}
                </AppText>
                , and customers show a QR you scan to redeem.
              </AppText>
            </View>
          </>
        )}
      </ScrollView>
      <StickyFooter>
        {done ? <Button label="Back to deals" size="md" flex onPress={backToDeals} /> : <Button label="Publish deal" size="md" flex disabled={!ok} onPress={() => ok && setDone(true)} />}
      </StickyFooter>
    </Screen>
  );
}

const styles = StyleSheet.create({
  body: { padding: gutter, paddingTop: spacing.x3, paddingBottom: spacing.x6, gap: spacing.x2 },
  ends: { marginTop: spacing.xs },
  section: { marginTop: spacing.ml },
  info: { borderRadius: radius.x2, backgroundColor: colors.surfaceSoft, paddingVertical: spacing.lg, paddingHorizontal: spacing.xl },
});
