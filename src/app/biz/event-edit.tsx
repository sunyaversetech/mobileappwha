import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { ChipGroup } from '@/components/common/ChipGroup';
import { ChoiceCard } from '@/components/common/ChoiceCard';
import { DateBadge } from '@/components/common/DateBadge';
import { InfoTable } from '@/components/common/InfoTable';
import { SuccessNote } from '@/components/common/SuccessNote';
import { AppText, Button, GroupLabel, Header, Icon, IconButton, Screen, Sheet, SheetButtons, StepBars, StickyFooter, Tap, TextField } from '@/components/ui';
import {
  EVENT_BIZ_ADDRESS,
  EVENT_CAPS,
  EVENT_CATEGORIES,
  EVENT_DATES,
  EVENT_FEE_NOTE,
  EVENT_KINDS,
  EVENT_LENGTHS,
  EVENT_PRESALE,
  EVENT_REPEAT,
  EVENT_SALES,
  EVENT_STEPS,
  EVENT_TICKETS,
  EVENT_TICKET_OPTIONS,
  EVENT_TIMES,
  type TicketType,
} from '@/data/bizEditors';
import { colors, gutter, radius, size, spacing } from '@/theme';

const COVER_H = 150;
const PREVIEW_H = 120;
const DATE_W = 58;
const DATE_H = 72;
const BADGE = 48;

const toEvents = () => router.navigate({ pathname: '/catalog', params: { tab: 'Events' } });

/** Four-step event builder: details, date and venue, tickets, review; then publish or save a draft (BizEventEdit). */
export default function BizEventEdit() {
  const [step, setStep] = useState(1);
  const [name, setName] = useState('');
  const [cat, setCat] = useState<string | null>(null);
  const [about, setAbout] = useState('');
  const [date, setDate] = useState(9);
  const [time, setTime] = useState('6:00 pm');
  const [len, setLen] = useState('2 hrs');
  const [venue, setVenue] = useState('');
  const [kind, setKind] = useState<'paid' | 'free'>('paid');
  const [tix, setTix] = useState<TicketType[]>(EVENT_TICKETS);
  const [sale, setSale] = useState(EVENT_SALES[0]);
  const [cap, setCap] = useState('50');
  const [more, setMore] = useState<Record<string, string>>({});
  const [draft, setDraft] = useState(false);
  const [tixOpen, setTixOpen] = useState(false);
  const [tf, setTf] = useState({ name: '', price: '', qty: '' });

  const ok = [!!(name.trim() && cat), !!venue.trim(), kind === 'free' || tix.length > 0, true][step - 1] ?? true;
  const dd = EVENT_DATES[date];
  const minP = tix.length ? Math.min(...tix.map((t) => t.price)) : 0;
  const presale = sale === EVENT_SALES[1];
  const shown = name || 'Your event';
  const back = () => (step > 1 && step < 5 ? setStep(step - 1) : toEvents());
  const choose = (o: { key: string; options: string[] }) => more[o.key] ?? o.options[0];

  return (
    <Screen>
      <Header title="Create event" onBack={back} border={false} right={<IconButton icon="close" accessibilityLabel="Close" onPress={toEvents} style={styles.closeBtn} />} />
      <View style={styles.progress}>
        <StepBars count={EVENT_STEPS.length} current={Math.min(step, EVENT_STEPS.length)} />
        <AppText variant="bodySm" weight="semibold" color="inkMuted">
          {step < 5 ? `Step ${step} of ${EVENT_STEPS.length} · ${EVENT_STEPS[step - 1]}` : 'Done'}
        </AppText>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={styles.body}>
        {step === 1 ? (
          <>
            <Tap accessibilityLabel="Add cover photo" style={styles.cover}>
              <Icon name="camera" size={size.iconLg + 2} color="link" strokeWidth={2.2} />
              <AppText variant="bodyLg" weight="semibold" color="link">
                Add cover photo
              </AppText>
              <AppText variant="caption" color="inkMuted">
                1600 × 900 works best
              </AppText>
            </Tap>
            <TextField label="Event name" value={name} onChangeText={setName} placeholder="e.g. Fade Masterclass for beginners" />
            <ChipGroup label="Category" options={EVENT_CATEGORIES} value={cat} onChange={setCat} />
            <TextField label="About the event" multiline value={about} onChangeText={setAbout} placeholder="What will people do, see or learn?" />
          </>
        ) : null}

        {step === 2 ? (
          <>
            <AppText variant="body" weight="bold">
              Date
            </AppText>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.bleed} contentContainerStyle={styles.dates}>
              {EVENT_DATES.map((d, i) => {
                const on = date === i;
                return (
                  <Tap key={`${d.mon}${d.num}`} accessibilityRole="radio" accessibilityState={{ checked: on }} accessibilityLabel={`${d.dow} ${d.num} ${d.mon}`} onPress={() => setDate(i)} style={[styles.date, on && styles.dateOn]}>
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
            <ChipGroup label="Starts" options={EVENT_TIMES} value={time} onChange={setTime} />
            <ChipGroup label="Length" options={EVENT_LENGTHS} value={len} onChange={setLen} />
            <TextField label="Venue" value={venue} onChangeText={setVenue} placeholder="Venue name and address" />
            <Tap onPress={() => setVenue(EVENT_BIZ_ADDRESS)} style={styles.link}>
              <AppText variant="body" weight="semibold" color="link">
                Use my business address
              </AppText>
            </Tap>
            <ChipGroup label={EVENT_REPEAT.label} hint={EVENT_REPEAT.sub} options={EVENT_REPEAT.options} value={choose(EVENT_REPEAT)} onChange={(v) => setMore({ ...more, rep: v })} />
          </>
        ) : null}

        {step === 3 ? (
          <>
            <View accessibilityRole="radiogroup" style={styles.kinds}>
              {EVENT_KINDS.map((k) => (
                <ChoiceCard key={k.key} title={k.title} sub={k.sub} selected={kind === k.key} onPress={() => setKind(k.key)} style={styles.kind} />
              ))}
            </View>
            {kind === 'paid' ? (
              <>
                <AppText variant="body" weight="bold">
                  Ticket types
                </AppText>
                {tix.map((t, i) => (
                  <View key={`${t.name}-${i}`} style={styles.ticket}>
                    <View style={styles.flex}>
                      <AppText variant="rowTitle">{t.name}</AppText>
                      <AppText variant="bodySm" color="inkMuted">{`A$${t.price} · ${t.qty} tickets`}</AppText>
                    </View>
                    <IconButton icon="close" tone="muted" size={size.chipMd} iconSize={size.iconSm - 2} accessibilityLabel={`Remove ${t.name}`} onPress={() => setTix(tix.filter((_, j) => j !== i))} />
                  </View>
                ))}
                <Button
                  label="Add ticket type"
                  icon="plus"
                  variant="dashed"
                  size="md"
                  block
                  onPress={() => {
                    setTf({ name: '', price: '', qty: '' });
                    setTixOpen(true);
                  }}
                />
                <ChipGroup label="When do tickets go on sale?" options={EVENT_SALES} value={sale} onChange={setSale} />
                {presale ? (
                  <AppText variant="bodySm" color="inkMuted" lineHeight={19}>
                    {`Your event shows straight away with a countdown and a Notify me button. Tickets open ${EVENT_PRESALE}, 10:00 am.`}
                  </AppText>
                ) : null}
              </>
            ) : (
              <>
                <ChipGroup label="Spots available" options={EVENT_CAPS} value={cap} onChange={setCap} />
                <AppText variant="bodySm" color="inkMuted" lineHeight={19}>
                  People register for free and get a QR ticket you can scan at the door.
                </AppText>
              </>
            )}
            <GroupLabel style={styles.section}>More options</GroupLabel>
            {EVENT_TICKET_OPTIONS.map((m) => (
              <ChipGroup key={m.key} label={m.label} hint={m.sub} options={m.options} value={choose(m)} onChange={(v) => setMore({ ...more, [m.key]: v })} />
            ))}
          </>
        ) : null}

        {step === 4 ? (
          <>
            <AppText variant="eyebrow" tracking="label" color="inkMuted">
              How it will look
            </AppText>
            <View style={styles.preview}>
              <LinearGradient colors={[colors.primary, colors.link]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.previewArt}>
                <DateBadge day={String(dd.num)} mon={dd.mon.toUpperCase()} size={BADGE} />
              </LinearGradient>
              <View style={styles.previewBody}>
                <AppText variant="rowTitleLg" weight="bold">
                  {shown}
                </AppText>
                <AppText variant="bodySm" color="inkMuted">{`${dd.dow} ${dd.num} ${dd.mon} · ${time} · ${len}`}</AppText>
                <AppText variant="bodySm" color="inkMuted">
                  {venue || 'Venue'}
                </AppText>
                <AppText variant="body" weight="bold" style={styles.price}>
                  {kind === 'free' ? 'Free · registration' : presale ? `Tickets on sale ${EVENT_PRESALE}` : `From A$${minP}`}
                </AppText>
              </View>
            </View>
            <View style={styles.summary}>
              <InfoTable
                plain
                rows={[
                  { label: 'Category', value: cat ?? '–' },
                  { label: 'Tickets', value: kind === 'free' ? `Free · ${cap} spots` : `${tix.length} types · ${tix.reduce((a, t) => a + t.qty, 0)} total` },
                  { label: 'Sales', value: kind === 'free' ? 'Registration opens now' : presale ? `Presale · opens ${EVENT_PRESALE}` : 'On sale when published' },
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
            title={draft ? 'Saved as a draft' : 'Your event is live'}
            message={
              draft
                ? 'Only you can see it. Publish it from Listings when you’re ready.'
                : kind === 'paid' && presale
                  ? `“${shown}” is listed with a presale countdown. Tickets open ${EVENT_PRESALE} at 10:00 am.`
                  : `“${shown}” is now on WHA. Track sales and check guests in from Bookings.`
            }
          />
        ) : null}
      </ScrollView>

      <StickyFooter>
        {step === 4 ? (
          <Button
            label="Save draft"
            variant="outline"
            size="md"
            flex
            onPress={() => {
              setDraft(true);
              setStep(5);
            }}
          />
        ) : null}
        {step < 5 ? (
          <Button
            label={step === 4 ? 'Publish' : 'Continue'}
            size="md"
            flex
            disabled={!ok}
            onPress={() => {
              if (!ok) return;
              setDraft(false);
              setStep(step + 1);
            }}
          />
        ) : (
          <Button label="Back to events" size="md" flex onPress={toEvents} />
        )}
      </StickyFooter>

      <Sheet
        visible={tixOpen}
        onClose={() => setTixOpen(false)}
        title="Add ticket type"
        footer={
          <SheetButtons
            onCancel={() => setTixOpen(false)}
            label="Add"
            disabled={!tf.name.trim()}
            onPress={() => {
              setTix([...tix, { name: tf.name.trim(), price: Number(tf.price) || 0, qty: Number(tf.qty) || 0 }]);
              setTixOpen(false);
            }}
          />
        }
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
  cover: { height: COVER_H, borderRadius: radius.x4, borderWidth: size.border, borderColor: colors.borderDashed, borderStyle: 'dashed', backgroundColor: colors.surfaceTint, alignItems: 'center', justifyContent: 'center', gap: spacing.sm },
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
