import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Artwork } from '@/components/common/Artwork';
import { ContactDetails } from '@/components/common/ContactDetails';
import { FlowHeader } from '@/components/common/FlowHeader';
import { Stepper } from '@/components/common/Stepper';
import { AppText, Button, CheckRow, ConfirmSheet, Pill, Screen, ScrollBody, StickyFooter, TextField } from '@/components/ui';
import { eventById, events, fmtDay, fmtTime, groupIcon, monUpper, WEEKDAYS } from '@/data/catalog';
import { eventInfo, peopleLabel } from '@/data/events';
import { useApp } from '@/store/AppStore';
import { colors, radius, size, spacing } from '@/theme';

const MAX_PEOPLE = 4;

/** Free registration for an event (Register). */
export default function Register() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const ev = eventById(id) ?? events[0];
  const info = eventInfo(ev);
  const { user, complete } = useApp();
  const [signedIn, setSignedIn] = useState(true);
  const [qty, setQty] = useState(1);
  const [optIn, setOptIn] = useState(true);
  const [leave, setLeave] = useState(false);
  const when = `${fmtDay(ev.start)} · ${fmtTime(ev.start)}`;

  const confirm = () => {
    complete(
      {
        heading: 'You’re registered!',
        message: `Your free ticket is in the app, and we’ve emailed a copy to ${user.email}.`,
        day: String(ev.start.getDate()),
        mon: monUpper(ev.start),
        title: ev.title,
        meta: `${WEEKDAYS[ev.start.getDay()].slice(0, 3)} ${fmtTime(ev.start)} · ${info.venue}`,
        line: `${qty} × Free registration`,
        amount: 'Free',
        ctaLabel: 'View my ticket',
        ctaHref: `/ticket/${ev.id}`,
        earn: 0,
        ptsNote: '',
      },
      {
        entry: {
          id: `r-${ev.id}-new`,
          up: true,
          grp: 'Just booked',
          type: 'Tickets',
          kind: 'Free registration',
          status: peopleLabel(qty),
          title: ev.title,
          meta: `${when} · ${info.venue}`,
          img: ev.img,
          focusY: ev.focusY,
          icon: groupIcon[ev.group],
          href: `/ticket/${ev.id}`,
          when: fmtDay(ev.start),
          cta: 'View ticket',
        },
      },
    );
    router.replace('/confirmed');
  };

  return (
    <Screen background={colors.surfaceSoft}>
      <FlowHeader title="Register" onClose={() => setLeave(true)} />
      <ScrollBody padBottom={spacing.x6} gap={spacing.x3}>
        <View style={[styles.card, styles.event]}>
          <Artwork img={ev.img} focusY={ev.focusY} icon={groupIcon[ev.group] ?? 'ticket'} iconSize={size.iconXl} iconColor={colors.successStrong} background={colors.successSoft} radius={radius.x2} width={size.thumbLg} height={size.thumbLg} />
          <View style={styles.flex}>
            <AppText variant="rowTitle">{ev.title}</AppText>
            <AppText variant="bodySm" color="inkMuted">{`${when} · ${info.venue}`}</AppText>
            <View style={styles.pills}>
              <Pill label="FREE" tone="green" />
              {info.spotsLeft ? <Pill label={`${info.spotsLeft} spots left`} tone="ice" /> : null}
            </View>
          </View>
        </View>

        <ContactDetails variant="register" signedIn={signedIn} onSignIn={() => setSignedIn(true)} onSignOut={() => setSignedIn(false)} />

        <View style={[styles.card, styles.people]}>
          <View style={styles.flex}>
            <AppText variant="rowTitle">How many people?</AppText>
            <AppText variant="bodySm" color="inkMuted">{`Up to ${MAX_PEOPLE} · each person gets their own QR ticket`}</AppText>
          </View>
          <Stepper value={qty} onChange={setQty} min={1} max={MAX_PEOPLE} decLabel="Fewer people" incLabel="More people" />
        </View>

        <View style={[styles.card, styles.question]}>
          <AppText variant="cardTitle">A question from the organiser</AppText>
          <TextField label="Any dietary requirements? (optional)" placeholder="Your answer" />
        </View>

        <CheckRow checked={optIn} onChange={setOptIn}>{`Send me updates about events from ${info.organiser.name}.`}</CheckRow>
      </ScrollBody>

      <StickyFooter caption={peopleLabel(qty)} total="Free" shadow>
        <Button label="Confirm registration" size="md" elevated onPress={confirm} />
      </StickyFooter>

      <ConfirmSheet
        visible={leave}
        onClose={() => setLeave(false)}
        title="Leave registration?"
        message="Your details won’t be saved."
        cancelLabel="Keep booking"
        confirmLabel="Leave"
        onConfirm={() => {
          setLeave(false);
          router.dismissTo(`/event/${ev.id}`);
        }}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, minWidth: 0, gap: 3 },
  card: { backgroundColor: colors.surface, borderWidth: size.hairline, borderColor: colors.hairline, borderRadius: radius.x4 },
  event: { padding: spacing.xl, flexDirection: 'row', alignItems: 'center', gap: spacing.xl },
  pills: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.xs },
  people: { paddingVertical: spacing.xl, paddingHorizontal: spacing.x2, flexDirection: 'row', alignItems: 'center', gap: spacing.lg },
  question: { padding: spacing.x2, gap: spacing.ml },
});
