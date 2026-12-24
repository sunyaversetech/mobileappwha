import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useBiz } from '@/api/hooks/useBiz';
import { useBizDeals, useSaveDeal } from '@/api/hooks/useBizCatalog';
import type { BizDeal } from '@/api/services/bizCatalog';
import { ChipGroup } from '@/components/common/ChipGroup';
import { Coupon } from '@/components/common/Coupon';
import { LoadScreen } from '@/components/common/LoadState';
import { SuccessNote } from '@/components/common/SuccessNote';
import { AppImage, AppText, Button, GroupLabel, Header, KeyboardScrollView, Screen, StickyFooter, TextField } from '@/components/ui';
import {
  DEAL_DESC_MIN,
  DEAL_LIMITS,
  DEAL_REDEEM_NOTE,
  DEAL_TERMS,
  DEAL_TYPES,
  dealEnds,
  dealEndsText,
  dealPreview,
  withCurrent,
  type Choice,
  type DealType,
} from '@/data/bizEditors';
import { usePickImage, type PickedImage } from '@/lib/pickImage';
import { colors, gutter, radius, spacing } from '@/theme';

const PHOTO_H = 160;

const backToDeals = () => router.navigate({ pathname: '/catalog', params: { tab: 'Deals' } });

/** Create or edit an app-only deal with a live preview, then publish it (BizDealEdit). */
export default function BizDealEdit() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const deals = useBizDeals();
  if (!id) return <DealBody existing={null} />;
  const existing = deals.data?.find((d) => d._id === id);
  if (!existing) return <LoadScreen skeleton="form" query={deals} title="Edit deal" />;
  return <DealBody existing={existing} />;
}

function DealBody({ existing }: { existing: BizDeal | null }) {
  const { summary, business } = useBiz();
  const [ends] = useState<Choice[]>(() => withCurrent(dealEnds(), existing ? { label: dealEndsText(existing.valid_till), value: existing.valid_till } : null));
  const limits = withCurrent(DEAL_LIMITS, existing ? { label: `First ${existing.max_redemptions}`, value: existing.max_redemptions } : null);

  const pct = existing?.discount_percentage ?? 0;
  const [type, setType] = useState<DealType>(existing && !pct ? 'free' : 'pct');
  const [val, setVal] = useState(pct ? String(pct) : '20');
  const [title, setTitle] = useState(existing?.title ?? '');
  const [desc, setDesc] = useState(existing?.description ?? '');
  const [terms, setTerms] = useState(existing?.terms_for_the_deal ?? '');
  const [end, setEnd] = useState(ends[existing ? 0 : 1].label);
  const [limit, setLimit] = useState(limits[0].label);
  const [photo, setPhoto] = useState<PickedImage | null>(null);
  const [done, setDone] = useState(false);
  const save = useSaveDeal(() => setDone(true));

  const p = dealPreview(type, val);
  const n = Number(val);
  const shownTitle = title.trim() || p.title;
  const valOk = type === 'free' || (n >= 1 && n <= 100);
  const ok = valOk && desc.trim().length >= DEAL_DESC_MIN && (!!existing || !!photo);
  const limitValue = Number(limits.find((l) => l.label === limit)?.value ?? DEAL_LIMITS[0].value);
  const left = limitValue === DEAL_LIMITS[0].value ? '' : ` · ${limitValue - (existing?.current_redemptions ?? 0)} left`;
  const endIso = String(ends.find((e) => e.label === end)?.value ?? ends[0].value);

  const { picking, pick } = usePickImage();
  const choosePhoto = async () => {
    const img = await pick();
    if (img) setPhoto(img);
  };
  const publish = () => {
    if (!ok) return;
    save.mutate({
      dealId: existing?._id,
      image: photo,
      input: {
        title: shownTitle,
        description: desc.trim(),
        terms_for_the_deal: terms.trim() || DEAL_TERMS,
        valid_till: endIso,
        category: existing?.category ?? summary?.categories[0] ?? 'Other',
        city: existing?.city ?? summary?.city ?? business?.base_city ?? '',
        max_redemptions: limitValue,
        price: existing?.price ?? 0,
        discount_percentage: type === 'pct' ? n : 0,
      },
    });
  };

  return (
    <Screen>
      <Header title={done ? (existing ? 'Deal saved' : 'Deal published') : existing ? 'Edit deal' : 'New deal'} onBack={backToDeals} />
      <KeyboardScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.body}>
        {done ? (
          <SuccessNote variant="page" title={existing ? 'Your changes are live' : 'Your deal is live'} message={`“${shownTitle}” shows on your page and in Deals near you.`} />
        ) : (
          <>
            <AppText variant="eyebrow" tracking="label" color="inkMuted">
              Preview
            </AppText>
            <Coupon big={p.big} small={p.small}>
              <AppText variant="eyebrow" tracking="label" color="accent">
                App exclusive
              </AppText>
              <AppText variant="rowTitle" lineHeight={20}>
                {shownTitle}
              </AppText>
              <AppText variant="bodySm" color="inkMuted">
                {terms.trim() || DEAL_TERMS}
              </AppText>
              <AppText variant="caption" color="inkMuted" style={styles.ends}>
                {dealEndsText(endIso) + left}
              </AppText>
            </Coupon>

            <ChipGroup label="Deal type" options={DEAL_TYPES.map((t) => t.label)} value={DEAL_TYPES.find((t) => t.key === type)?.label} onChange={(l) => setType(DEAL_TYPES.find((t) => t.label === l)?.key ?? type)} />
            {type === 'pct' ? <TextField label="Percent off" value={val} onChangeText={(v) => setVal(v.replace(/[^0-9]/g, ''))} keyboardType="number-pad" placeholder="20" maxLength={3} /> : null}
            <TextField label="Title" value={title} onChangeText={setTitle} placeholder={p.title} />
            <TextField label="What customers get" multiline value={desc} onChangeText={setDesc} placeholder="e.g. 20% off any haircut or beard service, Monday to Thursday." />
            <TextField label="Terms" multiline value={terms} onChangeText={setTerms} placeholder={DEAL_TERMS} />
            <ChipGroup label="Ends" options={ends.map((e) => e.label)} value={end} onChange={setEnd} />
            <ChipGroup label="How many" options={limits.map((l) => l.label)} value={limit} onChange={setLimit} />

            <GroupLabel style={styles.section}>Photo</GroupLabel>
            {photo || existing?.image ? (
              <View style={styles.photo}>
                <AppImage source={photo?.uri ?? existing?.image} />
              </View>
            ) : null}
            <Button label={photo || existing?.image ? 'Change photo' : 'Choose a photo'} variant="outline" size="md" block loading={picking} onPress={() => void choosePhoto()} />

            <View style={styles.info}>
              <AppText variant="bodySm" color="inkSoft" lineHeight={19}>
                {DEAL_REDEEM_NOTE}
              </AppText>
            </View>
          </>
        )}
      </KeyboardScrollView>
      <StickyFooter>
        {done ? (
          <Button label="Back to deals" size="md" flex onPress={backToDeals} />
        ) : (
          <Button label={existing ? 'Save deal' : 'Publish deal'} size="md" flex disabled={!ok} loading={save.isPending} onPress={publish} />
        )}
      </StickyFooter>
    </Screen>
  );
}

const styles = StyleSheet.create({
  body: { padding: gutter, paddingTop: spacing.x3, paddingBottom: spacing.x6, gap: spacing.x2 },
  ends: { marginTop: spacing.xs },
  section: { marginTop: spacing.ml },
  photo: { width: '100%', height: PHOTO_H, borderRadius: radius.x2, overflow: 'hidden' },
  info: { borderRadius: radius.x2, backgroundColor: colors.surfaceSoft, paddingVertical: spacing.lg, paddingHorizontal: spacing.xl },
});
