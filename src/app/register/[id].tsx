import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useApiMutation } from '@/api/hooks/useApiMutation';
import { useEventInfo } from '@/api/hooks/useEvents';
import { ticketKeys } from '@/api/hooks/useTickets';
import { eventsApi, followApi } from '@/api/services/events';
import { Artwork } from '@/components/common/Artwork';
import { ContactDetails } from '@/components/common/ContactDetails';
import { FlowHeader } from '@/components/common/FlowHeader';
import { LoadScreen } from '@/components/common/LoadState';
import { AppText, Button, CheckRow, ConfirmSheet, Pill, Screen, ScrollBody, StickyFooter } from '@/components/ui';
import { fmtDay, fmtTime, monUpper, WEEKDAYS } from '@/data/catalog';
import { peopleLabel, type EventInfo } from '@/data/events';
import { useApp } from '@/store/AppStore';
import { useAuth } from '@/store/AuthStore';
import { colors, radius, size, spacing } from '@/theme';

/** Free registration for an event (Register). One spot per account. */
export default function Register() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const q = useEventInfo(id);
  if (!q.data) return <LoadScreen skeleton="form" query={q} title="Register" />;
  return <RegisterBody info={q.data} />;
}

function RegisterBody({ info }: { info: EventInfo }) {
  const ev = info.ev;
  const { user, signedIn, complete } = useApp();
  const { signOut } = useAuth();
  const [optIn, setOptIn] = useState(true);
  const [leave, setLeave] = useState(false);
  const when = `${fmtDay(ev.start)} · ${fmtTime(ev.start)}`;

  const register = useApiMutation(() => eventsApi.register(ev.id), {
    invalidate: [ticketKeys.mine],
    onSuccess: ({ uniqueKey }) => {
      if (optIn && info.organiser.id) followApi.follow(info.organiser.id).catch(() => undefined);
      complete(
        {
          heading: 'You’re registered!',
          message: `Your free ticket is in the app, and we’ve emailed a copy to ${user.email}.`,
          day: String(ev.start.getDate()),
          mon: monUpper(ev.start),
          title: ev.title,
          meta: `${WEEKDAYS[ev.start.getDay()].slice(0, 3)} ${fmtTime(ev.start)} · ${info.venue}`,
          line: '1 × Free registration',
          amount: 'Free',
          ctaLabel: 'View my ticket',
          ctaHref: `/ticket/${uniqueKey}`,
          earn: 0,
          ptsNote: '',
        },
        {
          entry: {
            id: `r-${uniqueKey}`,
            up: true,
            grp: 'Just booked',
            type: 'Tickets',
            kind: 'Free registration',
            status: peopleLabel(1),
            title: ev.title,
            meta: `${when} · ${info.venue}`,
            img: ev.img,
            focusY: ev.focusY,
            icon: ev.icon,
            href: `/ticket/${uniqueKey}`,
            when: fmtDay(ev.start),
            cta: 'View ticket',
          },
        },
      );
      router.replace('/confirmed');
    },
  });

  return (
    <Screen background={colors.surfaceSoft}>
      <FlowHeader title="Register" onClose={() => setLeave(true)} />
      <ScrollBody padBottom={spacing.x6} gap={spacing.x3}>
        <View style={[styles.card, styles.event]}>
          <Artwork img={ev.img} focusY={ev.focusY} icon={ev.icon} iconSize={size.iconXl} iconColor={colors.successStrong} background={colors.successSoft} radius={radius.x2} width={size.thumbLg} height={size.thumbLg} />
          <View style={styles.flex}>
            <AppText variant="rowTitle">{ev.title}</AppText>
            <AppText variant="bodySm" color="inkMuted">{`${when} · ${info.venue}`}</AppText>
            <View style={styles.pills}>
              <Pill label="FREE" tone="green" />
              {info.spotsLeft ? <Pill label={`${info.spotsLeft} spots left`} tone="ice" /> : null}
            </View>
          </View>
        </View>

        <ContactDetails variant="register" signedIn={signedIn} onSignIn={() => router.push('/auth')} onSignOut={() => void signOut()} guestForm={false} />

        {signedIn && info.organiser.id ? <CheckRow checked={optIn} onChange={setOptIn}>{`Send me updates about events from ${info.organiser.name}.`}</CheckRow> : null}
      </ScrollBody>

      <StickyFooter caption={peopleLabel(1)} total="Free" shadow>
        {signedIn ? (
          <Button label="Confirm registration" size="md" elevated disabled={info.full} loading={register.isPending} onPress={() => register.mutate()} />
        ) : (
          <Button label="Log in to register" size="md" elevated onPress={() => router.push('/auth')} />
        )}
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
          router.dismissTo(`/event/${ev.key}`);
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
});
