import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { router, useLocalSearchParams } from 'expo-router';
import { useBiz } from '@/api/hooks/useBiz';
import { useEventDoc, useSaveEvent } from '@/api/hooks/useBizEvents';
import type { EventDoc } from '@/api/services/bizEvents';
import { ChipGroup } from '@/components/common/ChipGroup';
import { ChoiceCard } from '@/components/common/ChoiceCard';
import { DateBadge } from '@/components/common/DateBadge';
import { DateField } from '@/components/common/DateField';
import { InfoTable } from '@/components/common/InfoTable';
import { LoadScreen } from '@/components/common/LoadState';
import { SuccessNote } from '@/components/common/SuccessNote';
import { AppImage, AppText, Button, GroupLabel, Header, Icon, IconButton, KeyboardScrollView, Screen, Sheet, SheetButtons, StepBars, StickyFooter, Tap, TextField } from '@/components/ui';
import {
  EVENT_CAPS,
  EVENT_CATEGORIES,
  EVENT_FEE_NOTE,
  EVENT_KINDS,
  EVENT_LENGTHS,
  EVENT_SALES,
  EVENT_STEPS,
  EVENT_TICKET_OPTIONS,
  EVENT_TIMES,
  blankEvent,
  eventDates,
  eventFields,
  eventFormOf,
  eventStepOk,
  fmtTime24,
  withCurrent,
  type EventForm,
  type EventOptionKey,
} from '@/data/bizEditors';
import { fmtIso } from '@/data/biz';
import { aud } from '@/lib/booking';
import { usePickImage, type PickedImage } from '@/lib/pickImage';
import { ymd } from '@/lib/zone';
import { colors, gutter, radius, size, spacing } from '@/theme';

const COVER_H = 150;
const PREVIEW_H = 120;
const DATE_W = 58;
const DATE_H = 72;
const BADGE = 48;

const toEvents = () => router.navigate({ pathname: '/catalog', params: { tab: 'Events' } });

/** Four-step event builder: details, date and venue, tickets, review; then publish (BizEventEdit). */
export default function BizEventEdit() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const doc = useEventDoc(id);
  if (!id) return <EventBody existing={null} />;
  if (!doc.data) return <LoadScreen skeleton="form" query={doc} title="Edit event" />;
  return <EventBody existing={doc.data} />;
}

function EventBody({ existing }: { existing: EventDoc | null }) {
  const { summary, business } = useBiz();
  const [today] = useState(() => ymd(new Date()));
  const [step, setStep] = useState(1);
  const [f, setF] = useState<EventForm>(() => (existing ? eventFormOf(existing, today) : blankEvent(today)));
  const [photo, setPhoto] = useState<PickedImage | null>(null);
  const [tixOpen, setTixOpen] = useState(false);
  const [tEdit, setTEdit] = useState<number | null>(null);
  const [tf, setTf] = useState({ name: '', price: '', qty: '' });
  const save = useSaveEvent(() => setStep(5));
  const set = (p: Partial<EventForm>) => setF({ ...f, ...p });

  const dates = eventDates(today);
  const days = dates.some((d) => d.ymd === f.date) ? dates : [...eventDates(f.date, 1), ...dates];
  const times = EVENT_TIMES.includes(f.time) ? EVENT_TIMES : [f.time, ...EVENT_TIMES];
  const lengths = withCurrent(EVENT_LENGTHS, { label: `${f.len} hrs`, value: f.len });
  const caps = withCurrent(EVENT_CAPS, { label: String(f.cap), value: f.cap });
  const categories = f.cat && !EVENT_CATEGORIES.includes(f.cat) ? [f.cat, ...EVENT_CATEGORIES] : EVENT_CATEGORIES;
  const cover = photo?.uri ?? existing?.image;

  const ok = eventStepOk(f, step, !!cover);
  const dd = days.find((d) => d.ymd === f.date) ?? days[0];
  const minP = f.tix.length ? Math.min(...f.tix.map((t) => t.price)) : 0;
  const shown = f.name || 'Your event';
  const lenLabel = lengths.find((l) => l.value === f.len)?.label ?? '';
  const back = () => (step > 1 && step < 5 ? setStep(step - 1) : toEvents());
  const bizAddress = business?.address ?? '';
  const useBizAddress = () => set({ venue: summary?.name ?? f.venue, address: bizAddress });

  const optionValue = (k: EventOptionKey) => ({ max: f.max, refund: f.refund, age: f.age, rem: f.showLeft ? 1 : 0 })[k];
  const optionChoices = (k: EventOptionKey) => withCurrent(EVENT_TICKET_OPTIONS[k].options, { label: String(optionValue(k)), value: optionValue(k) });
  const setOption = (k: EventOptionKey, label: string) => {
    const v = optionChoices(k).find((o) => o.label === label)?.value;
    if (v === undefined) return;
    if (k === 'max') set({ max: Number(v) });
    else if (k === 'refund') set({ refund: String(v) });
    else if (k === 'age') set({ age: String(v) });
    else set({ showLeft: v === 1 });
  };

  const { picking, pick } = usePickImage();
  const choosePhoto = async () => {
    const img = await pick();
    if (img) setPhoto(img);
  };
  const openTicket = (i: number | null) => {
    const t = i === null ? null : f.tix[i];
    setTEdit(i);
    setTf(t ? { name: t.name, price: String(t.price), qty: String(t.qty) } : { name: '', price: '', qty: '' });
    setTixOpen(true);
  };
  const saveTicket = () => {
    const sold = tEdit === null ? 0 : f.tix[tEdit].sold;
    const t = { ...(tEdit === null ? {} : { id: f.tix[tEdit].id }), name: tf.name.trim(), price: Number(tf.price.replace(',', '.')) || 0, qty: Math.max(Number(tf.qty) || 0, sold), sold };
    set({ tix: tEdit === null ? [...f.tix, t] : f.tix.map((x, i) => (i === tEdit ? t : x)) });
    setTixOpen(false);
  };
  const publish = () => {
    const host = { name: summary?.name ?? '', city: summary?.city ?? business?.base_city ?? '', email: business?.email ?? '', phone: business?.phone ?? '', website: business?.website ?? '' };
    const atBusiness = !!bizAddress && f.address.trim() === bizAddress && business?.latitude != null && business.longitude != null;
    const moved = !existing || f.address.trim() !== (existing.location ?? '');
    save.mutate({
      eventId: existing?._id,
      fields: eventFields(f, existing, host, today),
      image: photo,
      at: atBusiness ? { latitude: business!.latitude!, longitude: business!.longitude! } : moved ? f.address.trim() : undefined,
    });
  };

  return (
    <Screen>
      <Header title={existing ? 'Edit event' : 'Create event'} onBack={back} border={false} right={<IconButton icon="close" accessibilityLabel="Close" onPress={toEvents} style={styles.closeBtn} />} />
      <View style={styles.progress}>
        <StepBars count={EVENT_STEPS.length} current={Math.min(step, EVENT_STEPS.length)} />
        <AppText variant="bodySm" weight="semibold" color="inkMuted">
          {step < 5 ? `Step ${step} of ${EVENT_STEPS.length} · ${EVENT_STEPS[step - 1]}` : 'Done'}
        </AppText>
      </View>

      <KeyboardScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.body}>
        {step === 1 ? (
          <>
            <Tap accessibilityLabel={cover ? 'Change cover photo' : 'Add cover photo'} disabled={picking} onPress={() => void choosePhoto()} style={styles.cover}>
              {cover ? (
                <AppImage source={cover} style={styles.coverImg} />
              ) : (
                <>
                  <Icon name="camera" size={size.iconLg + 2} color="link" strokeWidth={2.2} />
                  <AppText variant="bodyLg" weight="semibold" color="link">
                    Add cover photo
                  </AppText>
                  <AppText variant="caption" color="inkMuted">
                    1600 × 900 works best
                  </AppText>
                </>
              )}
            </Tap>
            <TextField label="Event name" value={f.name} onChangeText={(name) => set({ name })} placeholder="e.g. Fade Masterclass for beginners" />
            <ChipGroup label="Category" options={categories} value={f.cat} onChange={(cat) => set({ cat })} />
            <TextField label="About the event" multiline value={f.about} onChangeText={(about) => set({ about })} placeholder="What will people do, see or learn? (10 characters or more)" />
          </>
        ) : null}

        {step === 2 ? (
          <>
            <AppText variant="body" weight="bold">
              Date
            </AppText>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.bleed} contentContainerStyle={styles.dates}>
              {days.map((d) => {
                const on = f.date === d.ymd;
                return (
                  <Tap key={d.ymd} accessibilityRole="radio" accessibilityState={{ checked: on }} accessibilityLabel={`${d.dow} ${d.num} ${d.mon}`} onPress={() => set({ date: d.ymd })} style={[styles.date, on && styles.dateOn]}>
                    <AppText variant="caption" weight="semibold" color={on ? 'onPrimary' : 'ink'}>
                      {d.dow}
                    </AppText>
                    <AppText variant="cardTitle" color={on ? 'onPrimary' : 'ink'}>
                      {String(d.num)}
                    </AppText>
                    <AppText variant="caption" size="eyebrow" color={on ? 'onPrimary' : 'ink'}>
                      {d.mon}
                    </AppText>
                  </Tap>
                );
              })}
            </ScrollView>
            <ChipGroup label="Starts" options={times.map(fmtTime24)} value={fmtTime24(f.time)} onChange={(l) => set({ time: times.find((t) => fmtTime24(t) === l) ?? f.time })} />
            <ChipGroup label="Length" options={lengths.map((l) => l.label)} value={lenLabel} onChange={(l) => set({ len: Number(lengths.find((x) => x.label === l)?.value ?? f.len) })} />
            <TextField label="Venue" value={f.venue} onChangeText={(venue) => set({ venue })} placeholder="Venue name" />
            <TextField label="Address" value={f.address} onChangeText={(address) => set({ address })} placeholder="Street, suburb, state" />
            {bizAddress ? (
              <Tap onPress={useBizAddress} style={styles.link}>
                <AppText variant="body" weight="semibold" color="link">
                  Use my business address
                </AppText>
              </Tap>
            ) : null}
          </>
        ) : null}

        {step === 3 ? (
          <>
            <View accessibilityRole="radiogroup" style={styles.kinds}>
              {EVENT_KINDS.map((k) => (
                <ChoiceCard key={k.key} title={k.title} sub={k.sub} selected={f.kind === k.key} onPress={() => set({ kind: k.key })} style={styles.kind} />
              ))}
            </View>
            {f.kind === 'paid' ? (
              <>
                <AppText variant="body" weight="bold">
                  Ticket types
                </AppText>
                {f.tix.map((t, i) => (
                  <View key={`${t.id ?? t.name}-${i}`} style={styles.ticket}>
                    <Tap onPress={() => openTicket(i)} accessibilityLabel={`Edit ${t.name}`} style={styles.flex}>
                      <AppText variant="rowTitle">{t.name}</AppText>
                      <AppText variant="bodySm" color="inkMuted">{`${aud(t.price)} · ${t.qty} tickets${t.sold ? ` · ${t.sold} sold` : ''}`}</AppText>
                    </Tap>
                    {t.sold ? null : <IconButton icon="close" tone="muted" size={size.chipMd} iconSize={size.iconSm - 2} accessibilityLabel={`Remove ${t.name}`} onPress={() => set({ tix: f.tix.filter((_, j) => j !== i) })} />}
                  </View>
                ))}
                <Button label="Add ticket type" icon="plus" variant="dashed" size="md" block onPress={() => openTicket(null)} />
                <ChipGroup label="When do tickets go on sale?" options={EVENT_SALES} value={EVENT_SALES[f.presale ? 1 : 0]} onChange={(l) => set({ presale: l === EVENT_SALES[1] })} />
                {f.presale ? (
                  <>
                    <DateField label="Sale opens" value={f.saleDate} onChange={(saleDate) => set({ saleDate })} />
                    <AppText variant="bodySm" color="inkMuted" lineHeight={19}>
                      Your event shows straight away; tickets can be bought from this date.
                    </AppText>
                  </>
                ) : null}
              </>
            ) : (
              <>
                <ChipGroup label="Spots available" options={caps.map((c) => c.label)} value={caps.find((c) => c.value === f.cap)?.label} onChange={(l) => set({ cap: Number(caps.find((c) => c.label === l)?.value ?? f.cap) })} />
                <AppText variant="bodySm" color="inkMuted" lineHeight={19}>
                  People register for free and get a QR ticket you can scan at the door.
                </AppText>
              </>
            )}
            <GroupLabel style={styles.section}>More options</GroupLabel>
            {(Object.keys(EVENT_TICKET_OPTIONS) as EventOptionKey[]).map((k) => {
              const m = EVENT_TICKET_OPTIONS[k];
              const choices = optionChoices(k);
              return <ChipGroup key={k} label={m.label} hint={m.sub} options={choices.map((c) => c.label)} value={choices.find((c) => c.value === optionValue(k))?.label} onChange={(l) => setOption(k, l)} />;
            })}
          </>
        ) : null}

        {step === 4 ? (
          <>
            <AppText variant="eyebrow" tracking="label" color="inkMuted">
              How it will look
            </AppText>
            <View style={styles.preview}>
              {cover ? (
                <View style={styles.previewArt}>
                  <AppImage source={cover} style={StyleSheet.absoluteFill} />
                  <DateBadge day={String(dd.num)} mon={dd.mon.toUpperCase()} size={BADGE} />
                </View>
              ) : (
                <LinearGradient colors={[colors.primary, colors.link]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.previewArt}>
                  <DateBadge day={String(dd.num)} mon={dd.mon.toUpperCase()} size={BADGE} />
                </LinearGradient>
              )}
              <View style={styles.previewBody}>
                <AppText variant="rowTitleLg" weight="bold">
                  {shown}
                </AppText>
                <AppText variant="bodySm" color="inkMuted">{`${dd.dow} ${dd.num} ${dd.mon} · ${fmtTime24(f.time)} · ${lenLabel}`}</AppText>
                <AppText variant="bodySm" color="inkMuted">
                  {[f.venue, f.address].filter(Boolean).join(', ') || 'Venue'}
                </AppText>
                <AppText variant="body" weight="bold" style={styles.price}>
                  {f.kind === 'free' ? 'Free · registration' : f.presale ? `Tickets on sale ${fmtIso(f.saleDate)}` : `From ${aud(minP)}`}
                </AppText>
              </View>
            </View>
            <View style={styles.summary}>
              <InfoTable
                plain
                rows={[
                  { label: 'Category', value: f.cat ?? '–' },
                  { label: 'Tickets', value: f.kind === 'free' ? `Free · ${f.cap ? `${f.cap} spots` : 'no limit'}` : `${f.tix.length} types · ${f.tix.reduce((a, t) => a + t.qty, 0)} total` },
                  { label: 'Sales', value: f.kind === 'free' ? 'Registration opens now' : f.presale ? `Presale · opens ${fmtIso(f.saleDate)}` : 'On sale when published' },
                  { label: 'Check-in', value: 'Scan QR tickets in the app' },
                ]}
              />
            </View>
            <AppText variant="caption" color="inkMuted" lineHeight={18}>
              {EVENT_FEE_NOTE}
            </AppText>
          </>
        ) : null}

        {step === 5 ? (
          <SuccessNote
            variant="page"
            title={existing ? 'Changes saved' : 'Your event is live'}
            message={
              f.kind === 'paid' && f.presale
                ? `“${shown}” is listed. Tickets open ${fmtIso(f.saleDate)}.`
                : `“${shown}” is on WHA. Track sales and check guests in from Bookings.`
            }
          />
        ) : null}
      </KeyboardScrollView>

      <StickyFooter>
        {step < 5 ? (
          <Button
            label={step === 4 ? (existing ? 'Save changes' : 'Publish') : 'Continue'}
            size="md"
            flex
            disabled={!ok}
            loading={save.isPending}
            onPress={() => {
              if (!ok) return;
              if (step === 4) publish();
              else setStep(step + 1);
            }}
          />
        ) : (
          <Button label="Back to events" size="md" flex onPress={toEvents} />
        )}
      </StickyFooter>

      <Sheet
        visible={tixOpen}
        onClose={() => setTixOpen(false)}
        title={tEdit === null ? 'Add ticket type' : 'Edit ticket type'}
        footer={<SheetButtons onCancel={() => setTixOpen(false)} label={tEdit === null ? 'Add' : 'Save'} disabled={!tf.name.trim() || !(Number(tf.qty) > 0)} onPress={saveTicket} />}
      >
        <TextField label="Name" value={tf.name} onChangeText={(v) => setTf({ ...tf, name: v })} placeholder="e.g. General admission" />
        <View style={styles.pair}>
          <TextField label="Price (A$)" value={tf.price} onChangeText={(v) => setTf({ ...tf, price: v })} keyboardType="decimal-pad" placeholder="45" containerStyle={styles.flex} />
          <TextField label="Quantity" value={tf.qty} onChangeText={(v) => setTf({ ...tf, qty: v })} keyboardType="number-pad" placeholder="100" containerStyle={styles.flex} />
        </View>
      </Sheet>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, minWidth: 0, gap: spacing.xxs },
  closeBtn: { marginRight: -spacing.ml },
  progress: { paddingHorizontal: gutter, paddingBottom: spacing.xl, gap: spacing.md, borderBottomWidth: size.hairline, borderBottomColor: colors.border },
  body: { padding: gutter, paddingTop: spacing.x3, paddingBottom: spacing.x6, gap: spacing.x2 },
  cover: { height: COVER_H, borderRadius: radius.x4, borderWidth: size.border, borderColor: colors.borderDashed, borderStyle: 'dashed', backgroundColor: colors.surfaceTint, alignItems: 'center', justifyContent: 'center', gap: spacing.sm, overflow: 'hidden' },
  coverImg: { width: '100%', height: '100%' },
  bleed: { marginHorizontal: -gutter, flexGrow: 0 },
  dates: { paddingHorizontal: gutter, gap: spacing.md },
  date: { width: DATE_W, height: DATE_H, borderRadius: radius.x3, borderWidth: size.hairline, borderColor: colors.border, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' },
  dateOn: { backgroundColor: colors.primary, borderColor: colors.primary },
  link: { alignSelf: 'flex-start', minHeight: size.chipMd, justifyContent: 'center', marginTop: -spacing.sm },
  kinds: { flexDirection: 'row', gap: spacing.ml },
  kind: { flex: 1 },
  ticket: { flexDirection: 'row', alignItems: 'center', gap: spacing.lg, paddingVertical: spacing.lg, paddingHorizontal: spacing.xl, borderRadius: radius.x3, borderWidth: size.hairline, borderColor: colors.border },
  section: { marginTop: spacing.ml },
  preview: { borderRadius: radius.x4, borderWidth: size.hairline, borderColor: colors.border, overflow: 'hidden' },
  previewArt: { height: PREVIEW_H, padding: spacing.lg },
  previewBody: { padding: spacing.xl, gap: spacing.xs },
  price: { marginTop: spacing.xs },
  summary: { borderRadius: radius.x3, backgroundColor: colors.surfaceSoft, paddingVertical: spacing.xl, paddingHorizontal: spacing.x2 },
  pair: { flexDirection: 'row', gap: spacing.ml },
});
