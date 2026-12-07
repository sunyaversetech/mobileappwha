import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { BizIdentity } from '@/components/common/BizIdentity';
import { ChoiceCard } from '@/components/common/ChoiceCard';
import { AppText, Button, Card, Icon, IconButton, ProgressBar, Screen, Sheet, StickyFooter, Tap, TextField, useTopInset } from '@/components/ui';
import { SETUP_ITEMS, SETUP_REQUIRED } from '@/data/biz';
import { useApp, type SetupKey } from '@/store/AppStore';
import { colors, gutter, radius, size, spacing } from '@/theme';

type SheetKey = (typeof SETUP_ITEMS)[number]['key'];
type Draft = Partial<Record<'phone' | 'email' | 'abn' | 'desc' | 'accName' | 'bsb' | 'acc' | 'idType', string>> & { photos?: number };

const PHOTO_SLOTS = 6;
const PHOTOS_MIN = 3;

const SHEETS: Record<SheetKey, [title: string, sub: string]> = {
  basic: ['Business info', 'You added this when you signed up.'],
  contact: ['Contact details & ABN', 'Customers won’t see your ABN. We use it to verify your business.'],
  photos: ['Photos & description', 'Great photos get up to 3× more views.'],
  payout: ['Payouts', 'Where we send money from bookings, every Monday.'],
  id: ['Owner ID', 'Upload a photo of one ID.'],
};

const DONE_SUB: Record<SetupKey, string> = { contact: 'Added', photos: 'Photos and intro added', payout: 'Bank account connected', id: 'Uploaded' };

/** Go-live checklist for a new business, then request verification (BizSetup). */
export default function BizSetup() {
  const { newBiz, setup, set } = useApp();
  const top = useTopInset(spacing.x2);
  const [sheet, setSheet] = useState<SheetKey | null>(null);
  const [d, setD] = useState<Draft>({});
  const nb = newBiz ?? { name: 'Lumen Photography', mode: 'mobile' as const, where: 'Canberra', cats: ['Photography'] };

  const isDone = (k: SheetKey) => k === 'basic' || !!setup.done[k];
  const nDone = SETUP_REQUIRED.filter(isDone).length;
  const all = nDone === SETUP_REQUIRED.length;
  const left = SETUP_REQUIRED.length - nDone;
  const f = (k: keyof Draft) => String(d[k] ?? '').trim();
  const put = (k: keyof Draft) => (v: string) => setD({ ...d, [k]: v });
  const canSave = sheet
    ? { basic: true, contact: !!(f('phone') && f('abn')), photos: (d.photos ?? 0) >= PHOTOS_MIN && !!f('desc'), payout: !!(f('accName') && f('bsb') && f('acc')), id: !!d.idType }[sheet]
    : false;
  const status = setup.review
    ? { label: 'In review', bg: colors.surfaceSelected, fg: colors.link, note: 'Not visible to customers yet' }
    : { label: 'Not live yet', bg: colors.warningSoft, fg: colors.warningStrong, note: 'Only you can see this business' };

  const save = () => {
    if (!sheet || !canSave) return;
    if (sheet !== 'basic') set({ setup: { ...setup, done: { ...setup.done, [sheet]: true } } });
    setSheet(null);
  };

  return (
    <Screen background={colors.surfaceSoft}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
        <View style={[styles.head, { paddingTop: top }]}>
          <View style={styles.headRow}>
            <IconButton icon="back" accessibilityLabel="Back to dashboard" onPress={() => (router.canGoBack() ? router.back() : router.replace('/home'))} style={styles.back} />
            <BizIdentity name={nb.name} eyebrow="Complete setup" />
          </View>
          <View style={styles.statusRow}>
            <View style={[styles.status, { backgroundColor: status.bg }]}>
              <View style={[styles.dot, { backgroundColor: status.fg }]} />
              <AppText variant="bodySm" weight="semibold" color={status.fg}>
                {status.label}
              </AppText>
            </View>
            <AppText variant="bodySm" color="inkMuted">
              {status.note}
            </AppText>
          </View>
        </View>

        <View style={styles.body}>
          {setup.review ? (
            <View accessibilityRole="alert" style={styles.review}>
              <Icon name="clockCircle" size={size.iconLg} color="link" strokeWidth={2} />
              <View style={styles.flex}>
                <AppText variant="rowTitle" weight="bold">
                  Verification requested
                </AppText>
                <AppText variant="bodySm" color="inkSoft" lineHeight={19}>
                  We usually review within 24 hours. You can keep editing while you wait, and we’ll notify you when you’re live.
                </AppText>
              </View>
            </View>
          ) : null}

          <Card gap={spacing.ml} radius={radius.x5}>
            <View style={styles.between}>
              <AppText variant="cardTitle">Required to go live</AppText>
              <AppText variant="bodySm" weight="semibold" color="inkMuted">{`${nDone} of ${SETUP_REQUIRED.length} done`}</AppText>
            </View>
            <ProgressBar value={nDone / SETUP_REQUIRED.length} />
            <AppText variant="bodySm" color="inkMuted" lineHeight={19}>
              Complete these, then request verification to appear in the WHA marketplace.
            </AppText>
          </Card>

          <View style={styles.list}>
            {SETUP_ITEMS.map((it) => {
              const dn = isDone(it.key);
              const sub = it.key === 'basic' ? `${nb.name} · ${nb.where}` : dn ? DONE_SUB[it.key] : it.hint;
              return (
                <Tap
                  key={it.key}
                  onPress={() => {
                    setD({});
                    setSheet(it.key);
                  }}
                  accessibilityLabel={`${it.title}, ${dn ? 'done' : 'to do'}`}
                  style={styles.item}
                >
                  <View style={[styles.itemIcon, { backgroundColor: dn ? colors.successSoft : colors.surfaceSelected }]}>
                    <Icon name={it.icon} size={size.iconMd} color={dn ? 'successStrong' : 'ink'} strokeWidth={2} />
                  </View>
                  <View style={styles.flex}>
                    <View style={styles.titleRow}>
                      <AppText variant="rowTitle" weight="bold">
                        {it.title}
                      </AppText>
                      {it.optional ? (
                        <View style={styles.optional}>
                          <AppText variant="caption" size="eyebrow" weight="semibold" color="inkMuted">
                            Optional
                          </AppText>
                        </View>
                      ) : null}
                    </View>
                    <AppText variant="bodySm" color="inkMuted" numberOfLines={1}>
                      {sub}
                    </AppText>
                  </View>
                  <AppText variant="bodySm" weight="semibold" color={dn ? 'successStrong' : 'link'}>
                    {dn ? 'Done' : 'Add'}
                  </AppText>
                  <Icon name="chevronRight" size={size.icon} color="inkFaint" strokeWidth={2.2} />
                </Tap>
              );
            })}
          </View>
        </View>
      </ScrollView>

      <StickyFooter style={styles.footer}>
        <View style={styles.verify}>
          <AppText variant="caption" color="inkMuted" align="center">
            {setup.review ? 'Submitted · we’ll notify you when you’re live' : all ? 'Everything’s ready. We usually review within 24 hours.' : `Finish the ${left} remaining ${left === 1 ? 'step' : 'steps'} to request verification`}
          </AppText>
          <Button
            label={setup.review ? 'Verification requested' : 'Request verification'}
            size="md"
            block
            disabled={!all || setup.review}
            onPress={() => set({ setup: { ...setup, review: true } })}
          />
        </View>
      </StickyFooter>

      <Sheet
        visible={!!sheet}
        onClose={() => setSheet(null)}
        title={sheet ? SHEETS[sheet][0] : ''}
        subtitle={sheet ? SHEETS[sheet][1] : ''}
        footer={
          <View style={styles.pair}>
            <Button label="Cancel" variant="outline" size="md" flex onPress={() => setSheet(null)} />
            <Button label={sheet === 'basic' ? 'Done' : 'Save'} size="md" flex disabled={!canSave} onPress={save} />
          </View>
        }
      >
        {sheet === 'basic' ? (
          <Card tone="soft" gap={spacing.sm} padding={spacing.x2}>
            {[
              ['Name', nb.name],
              [nb.mode === 'mobile' ? 'Works in' : 'Address', nb.where],
              ['Categories', nb.cats.join(', ')],
            ].map(([k, v]) => (
              <AppText key={k} variant="body" color="inkSoft">
                <AppText variant="body" weight="bold">{`${k}: `}</AppText>
                {v}
              </AppText>
            ))}
          </Card>
        ) : null}
        {sheet === 'contact' ? (
          <>
            <TextField label="Business phone" keyboardType="phone-pad" value={d.phone ?? ''} onChangeText={put('phone')} placeholder="04xx xxx xxx" />
            <TextField label="Business email" keyboardType="email-address" autoCapitalize="none" value={d.email ?? ''} onChangeText={put('email')} placeholder="hello@yourbusiness.com.au" />
            <TextField label="ABN" keyboardType="number-pad" value={d.abn ?? ''} onChangeText={put('abn')} placeholder="11 digits" />
          </>
        ) : null}
        {sheet === 'photos' ? (
          <>
            <View style={styles.photos}>
              {Array.from({ length: PHOTO_SLOTS }, (_, i) => {
                const has = i < (d.photos ?? 0);
                return (
                  <Tap key={i} onPress={() => setD({ ...d, photos: Math.max(d.photos ?? 0, i + 1) })} accessibilityLabel={has ? `Photo ${i + 1} added` : 'Add photo'} style={[styles.slot, has && styles.slotOn]}>
                    <Icon name={has ? 'check' : 'plus'} size={size.iconLg} color={has ? 'inkOnDark' : 'link'} strokeWidth={2} />
                  </Tap>
                );
              })}
            </View>
            <TextField label="Short description" multiline value={d.desc ?? ''} onChangeText={put('desc')} placeholder="What makes your business great?" />
          </>
        ) : null}
        {sheet === 'payout' ? (
          <>
            <TextField label="Account name" value={d.accName ?? ''} onChangeText={put('accName')} placeholder="As it appears on your bank account" />
            <View style={styles.pair}>
              <TextField label="BSB" keyboardType="number-pad" value={d.bsb ?? ''} onChangeText={put('bsb')} placeholder="000-000" containerStyle={styles.bsb} />
              <TextField label="Account number" keyboardType="number-pad" value={d.acc ?? ''} onChangeText={put('acc')} placeholder="12345678" containerStyle={styles.acc} />
            </View>
          </>
        ) : null}
        {sheet === 'id' ? (
          <>
            {(
              [
                ['licence', 'Driver licence'],
                ['passport', 'Passport'],
              ] as const
            ).map(([k, title]) => (
              <ChoiceCard
                key={k}
                role="button"
                icon="idCard"
                title={title}
                selected={d.idType === k}
                onPress={() => setD({ ...d, idType: k })}
                right={
                  <AppText variant="bodySm" weight="semibold" color={d.idType === k ? 'successStrong' : 'link'}>
                    {d.idType === k ? 'Uploaded' : 'Upload'}
                  </AppText>
                }
              />
            ))}
            <AppText variant="caption" color="inkMuted" lineHeight={18}>
              We only use this to confirm you own or manage the business. It’s never shown on your page.
            </AppText>
          </>
        ) : null}
      </Sheet>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, minWidth: 0, gap: spacing.xxs },
  scroll: { paddingBottom: spacing.x6 },
  head: { backgroundColor: colors.surface, paddingHorizontal: gutter, paddingBottom: spacing.x3, gap: spacing.xl, borderBottomWidth: size.hairline, borderBottomColor: colors.hairline },
  headRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.lg },
  back: { marginLeft: -spacing.ml, marginRight: -spacing.xs },
  statusRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  status: { height: size.tag, paddingHorizontal: spacing.ml, borderRadius: size.tag / 2, flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  dot: { width: size.dot, height: size.dot, borderRadius: size.dot / 2 },
  body: { paddingTop: spacing.x3, paddingHorizontal: gutter, gap: spacing.xl },
  review: { borderRadius: radius.x4, padding: spacing.xl, paddingHorizontal: spacing.x2, backgroundColor: colors.surfaceSelected, flexDirection: 'row', alignItems: 'flex-start', gap: spacing.lg },
  between: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: spacing.ml },
  list: { gap: spacing.ml },
  item: { borderRadius: radius.x4, backgroundColor: colors.surface, borderWidth: size.hairline, borderColor: colors.hairline, padding: spacing.xl, flexDirection: 'row', alignItems: 'center', gap: spacing.lg },
  itemIcon: { width: size.chip, height: size.chip, borderRadius: size.chip / 2, alignItems: 'center', justifyContent: 'center' },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  optional: { backgroundColor: colors.surfaceChip, borderRadius: radius.ml, paddingHorizontal: spacing.sm, paddingVertical: spacing.xxs },
  footer: { paddingTop: spacing.lg },
  verify: { flex: 1, gap: spacing.md },
  pair: { flexDirection: 'row', gap: spacing.ml },
  photos: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md },
  slot: {
    width: '31.5%',
    aspectRatio: 1,
    borderRadius: radius.x2,
    borderWidth: size.border,
    borderStyle: 'dashed',
    borderColor: colors.borderBlue,
    backgroundColor: colors.surfaceSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  slotOn: { borderWidth: 0, backgroundColor: colors.accent },
  bsb: { flex: 1 },
  acc: { flex: 1.6 },
});
