import { useState } from 'react';
import { ActivityIndicator, StyleSheet, View, useWindowDimensions } from 'react-native';
import { Redirect, router } from 'expo-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ApiError } from '@/api/errors';
import { useApiMutation } from '@/api/hooks/useApiMutation';
import { bizKeys, canManage, useBiz, useBizUpdate, useOpenPayouts } from '@/api/hooks/useBiz';
import { bizApi, type BusinessDetail, type ChecklistKey } from '@/api/services/biz';
import { BizIdentity } from '@/components/common/BizIdentity';
import { ErrorNote, LoadScreen } from '@/components/common/LoadState';
import { Skeleton } from '@/components/common/Skeleton';
import { AppImage, AppText, Button, Card, Icon, IconButton, KeyboardScrollView, ProgressBar, Screen, Sheet, StickyFooter, Tap, TextField, useTopInset } from '@/components/ui';
import { SETUP_ITEMS } from '@/data/biz';
import { abnDigits, abnProblem, isValidAbn } from '@/lib/abn';
import { usePickImage, type PickedImage } from '@/lib/pickImage';
import { openStripe, stripeReturnUrl } from '@/lib/stripeFlow';
import { useAuth } from '@/store/AuthStore';
import { colors, gutter, radius, size, spacing } from '@/theme';

type Draft = { phone: string; email: string; abn: string; about: string; photos: (string | PickedImage)[] };

const PHOTO_SLOTS = 6;
const PHOTO_COLS = 3;
const PHOTO_GAP = spacing.md;
const PHOTOS_MIN = 3;

const SHEETS: Record<ChecklistKey, [title: string, sub: string]> = {
  basic: ['Business info', 'You added this when you signed up.'],
  contact: ['Contact details & ABN', 'Customers won’t see your ABN. We use it to verify your business.'],
  photos: ['Photos & description', 'Great photos get up to 3× more views.'],
  payout: ['Payouts', 'Where we send money from bookings. Stripe, our payment provider, keeps your bank details.'],
  id: ['Owner ID', 'Stripe checks one photo ID. WHA never sees or stores it.'],
};

const DONE_SUB: Record<ChecklistKey, string> = { basic: '', contact: 'Added', photos: 'Photos and intro added', payout: 'Bank account connected', id: 'Submitted' };

const STATUS = {
  draft: { label: 'Not live yet', bg: colors.warningSoft, fg: colors.warningStrong, note: 'Only your team can see this business' },
  in_review: { label: 'In review', bg: colors.surfaceSelected, fg: colors.link, note: 'Not visible to customers yet' },
  rejected: { label: 'Changes needed', bg: colors.warningSoft, fg: colors.warningStrong, note: 'Fix the details below and ask again' },
  live: { label: 'Live', bg: colors.successSoft, fg: colors.successStrong, note: 'Visible in the WHA marketplace' },
} as const;

const draftOf = (b: BusinessDetail): Draft => ({ phone: b.phone ?? '', email: b.email ?? '', abn: b.abn ?? '', about: b.about, photos: b.photos.slice(0, PHOTO_SLOTS) });
const uriOf = (p: string | PickedImage) => (typeof p === 'string' ? p : p.uri);

/** Go-live checklist for a new business, then request verification (BizSetup). */
export default function BizSetup() {
  const { id, business, query, role } = useBiz();
  if (!id) return <Redirect href="/profile" />;
  // Setup changes the business: owners and admins only (the server refuses staff).
  if (!canManage(role)) return <Redirect href="/home" />;
  if (!business) return <LoadScreen query={query} title="Complete setup" />;
  return <SetupBody business={business} />;
}

function SetupBody({ business: b }: { business: BusinessDetail }) {
  const { checklist, role } = useBiz();
  const { reload } = useAuth();
  const qc = useQueryClient();
  const top = useTopInset(spacing.x2);
  const [sheet, setSheet] = useState<ChecklistKey | null>(null);
  const [d, setD] = useState<Draft>(() => draftOf(b));
  const owner = role === 'owner';

  const items = checklist?.items ?? [];
  const isDone = (k: ChecklistKey) => !!items.find((i) => i.key === k)?.done;
  const required = items.filter((i) => i.required);
  const nDone = checklist?.required_done ?? 0;
  const nReq = checklist?.required_total ?? required.length;
  const left = nReq - nDone;
  const status = STATUS[b.status as keyof typeof STATUS] ?? STATUS.draft;
  const waiting = b.status === 'in_review';
  const where = b.mode === 'mobile' ? (b.base_city ?? b.city ?? '') : (b.address ?? '');

  const refresh = () => {
    void qc.invalidateQueries({ queryKey: bizKeys.all });
    void reload();
  };
  const close = () => setSheet(null);
  const update = useBizUpdate({ success: 'Saved', onSuccess: close });
  const photos = useApiMutation(
    async () => {
      const kept = d.photos.filter((p): p is string => typeof p === 'string');
      const added = d.photos.filter((p): p is PickedImage => typeof p !== 'string');
      if (added.length || kept.length !== b.photos.length) await bizApi.savePhotos(b.id, 'photos', kept, added);
      return bizApi.update(b.id, { about: d.about.trim() });
    },
    { success: 'Saved', onSuccess: (data) => (qc.setQueryData(bizKeys.one(b.id), data), close()) },
  );
  const payouts = useQuery({ queryKey: bizKeys.payouts(b.id), queryFn: () => bizApi.payouts(b.id), enabled: sheet === 'payout' });
  const identity = useQuery({ queryKey: bizKeys.identity(b.id), queryFn: () => bizApi.identity(b.id), enabled: sheet === 'id' });
  const stripePayouts = useOpenPayouts(!!payouts.data?.payouts.details_submitted, refresh);
  const stripeId = useApiMutation(
    async () => {
      const r = await bizApi.startIdentity(b.id, stripeReturnUrl());
      if (r.session?.url) await openStripe(r.session.url);
    },
    { onSuccess: refresh },
  );
  const submit = useApiMutation(() => bizApi.submit(b.id), {
    success: 'Verification requested',
    onSuccess: (data) => {
      qc.setQueryData(bizKeys.one(b.id), data);
      void reload();
    },
  });

  const open = (k: ChecklistKey) => {
    setD(draftOf(b));
    update.reset();
    setSheet(k);
  };
  const { picking, pick } = usePickImage();
  // Exact sizes from the sheet's width (a % width with a square aspect ratio lays out wrongly in a wrapping row).
  const { width } = useWindowDimensions();
  const slot = Math.floor((width - gutter * 2 - PHOTO_GAP * (PHOTO_COLS - 1)) / PHOTO_COLS);
  const addPhoto = async () => {
    const img = await pick();
    if (img) setD((x) => ({ ...x, photos: [...x.photos, img].slice(0, PHOTO_SLOTS) }));
  };

  const f = (k: 'phone' | 'email' | 'abn' | 'about') => d[k].trim();
  const put = (k: 'phone' | 'email' | 'abn' | 'about') => (v: string) => setD({ ...d, [k]: v });
  const pay = payouts.data?.payouts;
  const check = identity.data?.verification;
  const idBusy = check?.status === 'processing' || check?.status === 'verified';
  // The server's reason under the field it refused (e.g. an email it doesn't accept).
  const refused = update.error instanceof ApiError ? update.error : null;
  const fieldError = (field: string) => (refused?.meta?.field === field ? refused.message : undefined);
  const abnError = abnProblem(d.abn) ?? fieldError('abn');

  const footer: Record<ChecklistKey, { label: string; ok: boolean; busy: boolean; go: () => void }> = {
    basic: { label: 'Done', ok: true, busy: false, go: close },
    contact: { label: 'Save', ok: !!(f('phone') && f('email') && isValidAbn(f('abn'))), busy: update.isPending, go: () => update.mutate({ phone: f('phone'), email: f('email'), abn: abnDigits(f('abn')) }) },
    photos: { label: 'Save', ok: d.photos.length >= PHOTOS_MIN && !!f('about') && !picking, busy: photos.isPending, go: () => photos.mutate() },
    payout: { label: pay?.details_submitted ? 'Open Stripe' : 'Continue to Stripe', ok: owner && !!payouts.data, busy: stripePayouts.isPending, go: () => stripePayouts.mutate() },
    id: { label: 'Verify with Stripe', ok: owner && !!identity.data && !idBusy, busy: stripeId.isPending, go: () => stripeId.mutate() },
  };
  const act = sheet ? footer[sheet] : null;

  return (
    <Screen background={colors.surfaceSoft}>
      <KeyboardScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
        <View style={[styles.head, { paddingTop: top }]}>
          <View style={styles.headRow}>
            <IconButton icon="back" accessibilityLabel="Back to dashboard" onPress={() => (router.canGoBack() ? router.back() : router.replace('/home'))} style={styles.back} />
            <BizIdentity name={b.name} img={b.image} eyebrow="Complete setup" />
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
          {waiting || b.status === 'rejected' ? (
            <View accessibilityRole="alert" style={[styles.review, b.status === 'rejected' && styles.rejected]}>
              <Icon name={waiting ? 'clockCircle' : 'alert'} size={size.iconLg} color={waiting ? 'link' : 'warningStrong'} strokeWidth={2} />
              <View style={styles.flex}>
                <AppText variant="rowTitle" weight="bold">
                  {waiting ? 'Verification requested' : 'We couldn’t verify your business yet'}
                </AppText>
                <AppText variant="bodySm" color="inkSoft" lineHeight={19}>
                  {waiting
                    ? 'We usually review within 24 hours. You can keep editing while you wait, and we’ll notify you when you’re live.'
                    : (b.verification.rejection_reason ?? 'Check your details, then request verification again.')}
                </AppText>
              </View>
            </View>
          ) : null}

          <Card gap={spacing.ml} radius={radius.x5}>
            <View style={styles.between}>
              <AppText variant="cardTitle">Required to go live</AppText>
              <AppText variant="bodySm" weight="semibold" color="inkMuted">{`${nDone} of ${nReq} done`}</AppText>
            </View>
            <ProgressBar value={nReq ? nDone / nReq : 0} />
            <AppText variant="bodySm" color="inkMuted" lineHeight={19}>
              Complete these, then request verification to appear in the WHA marketplace.
            </AppText>
          </Card>

          <View style={styles.list}>
            {SETUP_ITEMS.map((it) => {
              const dn = isDone(it.key);
              const sub = it.key === 'basic' ? [b.name, where].filter(Boolean).join(' · ') : dn ? DONE_SUB[it.key] : it.key === 'id' ? 'Driver licence or passport, checked by Stripe' : it.hint;
              return (
                <Tap key={it.key} onPress={() => open(it.key)} accessibilityLabel={`${it.title}, ${dn ? 'done' : 'to do'}`} style={styles.item}>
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
      </KeyboardScrollView>

      {b.status !== 'live' ? (
        <StickyFooter style={styles.footer}>
          <View style={styles.verify}>
            <AppText variant="caption" color="inkMuted" align="center">
              {waiting ? 'Submitted · we’ll notify you when you’re live' : checklist?.can_submit ? 'Everything’s ready. We usually review within 24 hours.' : `Finish the ${left} remaining ${left === 1 ? 'step' : 'steps'} to request verification`}
            </AppText>
            <Button
              label={waiting ? 'Verification requested' : b.status === 'rejected' ? 'Request verification again' : 'Request verification'}
              size="md"
              block
              disabled={!checklist?.can_submit}
              loading={submit.isPending}
              onPress={() => submit.mutate()}
            />
          </View>
        </StickyFooter>
      ) : null}

      <Sheet
        visible={!!sheet}
        onClose={close}
        title={sheet ? SHEETS[sheet][0] : ''}
        subtitle={sheet ? SHEETS[sheet][1] : ''}
        footer={
          act ? (
            <View style={styles.pair}>
              {sheet !== 'basic' ? <Button label="Cancel" variant="outline" size="md" flex onPress={close} /> : null}
              <Button label={act.label} size="md" flex disabled={!act.ok} loading={act.busy} onPress={act.go} />
            </View>
          ) : null
        }
      >
        {sheet === 'basic' ? (
          <Card tone="soft" gap={spacing.sm} padding={spacing.x2}>
            {[
              ['Name', b.name],
              [b.mode === 'mobile' ? 'Works in' : 'Address', where],
              ['Categories', b.categories.join(', ')],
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
            <TextField label="Business phone" keyboardType="phone-pad" value={d.phone} onChangeText={put('phone')} placeholder="04xx xxx xxx" error={fieldError('phone')} />
            <TextField label="Business email" keyboardType="email-address" autoCapitalize="none" value={d.email} onChangeText={put('email')} placeholder="hello@yourbusiness.com.au" error={fieldError('email')} />
            <TextField label="ABN" keyboardType="number-pad" value={d.abn} onChangeText={put('abn')} placeholder="11 digits" hint="Your 11-digit Australian Business Number" error={abnError ?? undefined} />
          </>
        ) : null}
        {sheet === 'photos' ? (
          <>
            <View style={styles.photos}>
              {Array.from({ length: PHOTO_SLOTS }, (_, i) => {
                const p = d.photos[i];
                return p ? (
                  <Tap key={i} disabled={picking} onPress={() => setD({ ...d, photos: d.photos.filter((_, j) => j !== i) })} accessibilityLabel={`Remove photo ${i + 1}`} style={[styles.slot, { width: slot, height: slot }, styles.slotOn]}>
                    <AppImage source={uriOf(p)} style={StyleSheet.absoluteFill} />
                    <View style={styles.remove}>
                      <Icon name="close" size={size.iconSm - 2} color="onPrimary" strokeWidth={2.6} />
                    </View>
                  </Tap>
                ) : (
                  <Tap key={i} disabled={picking} onPress={addPhoto} accessibilityLabel="Add photo" accessibilityState={{ disabled: picking, busy: picking && i === d.photos.length }} style={[styles.slot, { width: slot, height: slot }, picking && i !== d.photos.length && styles.slotBusy]}>
                    {picking && i === d.photos.length ? <ActivityIndicator color={colors.link} /> : <Icon name="plus" size={size.iconLg} color="link" strokeWidth={2} />}
                  </Tap>
                );
              })}
            </View>
            <TextField label="Short description" multiline value={d.about} onChangeText={put('about')} placeholder="What makes your business great?" />
          </>
        ) : null}
        {sheet === 'payout' ? (
          payouts.isPending ? (
            <Skeleton kind="note" />
          ) : payouts.isError ? (
            <ErrorNote error={payouts.error} onRetry={() => payouts.refetch()} />
          ) : (
            <Card tone="soft" gap={spacing.sm} padding={spacing.x2}>
              <AppText variant="body" weight="bold">
                {pay?.bank ? `${pay.bank.bank_name ?? 'Bank account'} ···· ${pay.bank.last4}` : pay?.details_submitted ? 'Bank account connected' : 'No bank account yet'}
              </AppText>
              <AppText variant="bodySm" color="inkMuted" lineHeight={19}>
                {pay?.action_required
                  ? 'Stripe needs a few more details before it can pay you.'
                  : pay?.details_submitted
                    ? `Payouts ${pay.payouts_enabled ? 'are on' : 'start once Stripe has checked your details'} · ${pay.schedule}.`
                    : 'You’ll add your bank account on Stripe’s secure page, then come back here.'}
              </AppText>
              {!owner ? (
                <AppText variant="caption" color="inkMuted">
                  Only the owner can set up payouts.
                </AppText>
              ) : null}
            </Card>
          )
        ) : null}
        {sheet === 'id' ? (
          identity.isPending ? (
            <Skeleton kind="note" />
          ) : identity.isError ? (
            <ErrorNote error={identity.error} onRetry={() => identity.refetch()} />
          ) : (
            <Card tone="soft" gap={spacing.sm} padding={spacing.x2}>
              <AppText variant="body" weight="bold">
                {check?.status === 'verified' ? 'ID verified' : check?.status === 'processing' ? 'Stripe is checking your ID' : check?.last_error_code ? 'Your ID couldn’t be checked' : 'Driver licence or passport'}
              </AppText>
              <AppText variant="bodySm" color="inkMuted" lineHeight={19}>
                {check?.status === 'processing'
                  ? 'This usually takes a few minutes. We’ll let you know if anything else is needed.'
                  : check?.last_error_code
                    ? 'Try again with a clear photo of the whole document.'
                    : 'We only use this to confirm you own or manage the business. It’s never shown on your page.'}
              </AppText>
              {!owner ? (
                <AppText variant="caption" color="inkMuted">
                  Only the owner can verify their ID.
                </AppText>
              ) : null}
            </Card>
          )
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
  rejected: { backgroundColor: colors.warningSoft },
  between: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: spacing.ml },
  list: { gap: spacing.ml },
  item: { borderRadius: radius.x4, backgroundColor: colors.surface, borderWidth: size.hairline, borderColor: colors.hairline, padding: spacing.xl, flexDirection: 'row', alignItems: 'center', gap: spacing.lg },
  itemIcon: { width: size.chip, height: size.chip, borderRadius: size.chip / 2, alignItems: 'center', justifyContent: 'center' },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  optional: { backgroundColor: colors.surfaceChip, borderRadius: radius.ml, paddingHorizontal: spacing.sm, paddingVertical: spacing.xxs },
  footer: { paddingTop: spacing.lg },
  verify: { flex: 1, gap: spacing.md },
  pair: { flexDirection: 'row', gap: spacing.ml },
  photos: { flexDirection: 'row', flexWrap: 'wrap', gap: PHOTO_GAP },
  slot: {
    borderRadius: radius.x2,
    borderWidth: size.border,
    borderStyle: 'dashed',
    borderColor: colors.borderBlue,
    backgroundColor: colors.surfaceSoft,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  slotOn: { borderWidth: 0, backgroundColor: colors.accent },
  slotBusy: { opacity: 0.5 },
  remove: { position: 'absolute', top: spacing.xs, right: spacing.xs, width: spacing.x6, height: spacing.x6, borderRadius: spacing.xl - 2, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
});
