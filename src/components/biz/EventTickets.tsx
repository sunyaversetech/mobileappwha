import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { useEventAction, useGuestList, useOrganiserEvents } from '@/api/hooks/useBizEvents';
import type { OrganiserEvent } from '@/api/services/bizEvents';
import { ChipGroup } from '@/components/common/ChipGroup';
import { DateBadge } from '@/components/common/DateBadge';
import { LoadState } from '@/components/common/LoadState';
import { AppText, Avatar, Button, Card, ConfirmSheet, ProgressBar, Sheet, Tap, TextField } from '@/components/ui';
import { EVENT_MESSAGES, eventBadge, guestStatus, moveDates, soldText, toIso } from '@/data/biz';
import { aud } from '@/lib/booking';
import { initials, plural } from '@/lib/text';
import { colors, radius, size, spacing } from '@/theme';

type Step = 'post' | 'cancel' | 'msg' | null;

/**
 * The Event tickets tab: each upcoming event's sales and check-ins, its guest
 * list with refunds, and managing it (message guests, pause sales, move, cancel).
 * Owners and admins (`manage`) can change events; anyone on the team can message.
 */
export function EventTickets({ manage }: { manage: boolean }) {
  const events = useOrganiserEvents();
  const [curId, setCurId] = useState<string | null>(null);
  const [sheet, setSheet] = useState<'guests' | 'ev' | null>(null);
  const [step, setStep] = useState<Step>(null);
  const [pick, setPick] = useState<string | null>(null);
  const [msg, setMsg] = useState('');
  const [confirm, setConfirm] = useState<string | null>(null);
  const [today] = useState(() => toIso(new Date()));

  const list = events.data ?? [];
  const cur = list.find((e) => e.id === curId);
  const guests = useGuestList(sheet === 'guests' ? curId : null);
  const dates = cur ? moveDates(cur.date, today) : [];
  const told = (n?: number) => (n ? ` · ${plural(n, 'guest')} told` : '');

  const act = useEventAction({
    success: (d, v) => {
      switch (v.action) {
        case 'message':
          return `Message sent to ${plural(d.sent ?? 0, 'guest')}.`;
        case 'pause':
          return 'Ticket sales paused. Tickets already sold stay valid.';
        case 'resume':
          return 'Ticket sales are back on.';
        case 'move':
          return `Moved to ${d.when}${told(d.told)}.`;
        case 'refund':
          return d.amount ? `Refunded ${aud(d.amount)}.` : 'Registration cancelled.';
        case 'cancel':
          return `Event cancelled · ${plural(Number(d.refunded) || 0, 'refund')} sent${d.refund_failed?.length ? `, ${d.refund_failed.length} didn’t go through: contact support` : ''}${told(d.told)}.`;
      }
    },
  });

  const openSheet = (e: OrganiserEvent, k: 'guests' | 'ev') => {
    setCurId(e.id);
    setStep(null);
    setPick(null);
    setMsg('');
    setConfirm(null);
    setSheet(k);
  };
  const close = () => setSheet(null);
  const run = () => {
    if (!cur) return;
    const done = { onSuccess: close };
    if (step === 'cancel') act.mutate({ eventId: cur.id, action: 'cancel' }, done);
    else if (step === 'post' && pick) act.mutate({ eventId: cur.id, action: 'move', date: dates.find((d) => d.label === pick)!.iso }, done);
    else if (step === 'msg') act.mutate({ eventId: cur.id, action: 'message', text: msg.trim() || pick || '' }, done);
  };
  const subtitle = cur ? `${cur.title} · ${plural(cur.sold, cur.ticketing === 'registration' ? 'guest' : 'ticket')} ${cur.ticketing === 'registration' ? 'registered' : 'sold'}` : '';

  return (
    <>
      <LoadState skeleton="list" skeletonCount={3}
        query={events}
        empty={{
          when: list.length === 0,
          icon: 'ticket',
          title: 'No upcoming events',
          body: 'Ticket sales and check-ins show here once you publish an event.',
          action: manage ? <Button label="Create an event" size="sm" onPress={() => router.navigate('/biz/event-edit')} /> : undefined,
        }}
      >
        {list.map((e) => {
          const badge = eventBadge(e.date);
          const status = e.cancelled ? 'Cancelled' : e.sales_paused ? 'Sales paused' : null;
          return (
            <Card key={e.id} gap={spacing.lg}>
              <View style={styles.head}>
                <DateBadge day={badge.day} mon={badge.mon} />
                <View style={styles.flex}>
                  <AppText variant="rowTitleLg" weight="bold">
                    {e.title}
                  </AppText>
                  {status ? (
                    <AppText variant="caption" weight="bold" color="warningStrong">
                      {status}
                    </AppText>
                  ) : null}
                  <AppText variant="bodySm" color="inkMuted">
                    {e.when}
                  </AppText>
                </View>
              </View>
              <View style={styles.stats}>
                {[
                  [e.ticketing === 'registration' ? 'Registered' : 'Sold', soldText(e)],
                  ['Checked in', String(e.checked_in)],
                  ['Revenue', aud(e.revenue)],
                ].map(([k, v]) => (
                  <View key={k} style={styles.stat}>
                    <AppText variant="caption" color="inkMuted">
                      {k}
                    </AppText>
                    <AppText variant="rowTitleLg" weight="bold">
                      {v}
                    </AppText>
                  </View>
                ))}
              </View>
              {e.capacity ? <ProgressBar value={Math.min(e.sold / e.capacity, 1)} track={colors.surfaceSelected} /> : null}
              <View style={styles.pair}>
                {!e.cancelled ? <Button label="Manage" variant="outline" size="sm" onPress={() => openSheet(e, 'ev')} /> : null}
                <Button label="Guest list" variant="outline" size="sm" flex onPress={() => openSheet(e, 'guests')} />
                {!e.cancelled ? <Button label="Check in" icon="qr" size="sm" flex onPress={() => router.navigate('/scan')} /> : null}
              </View>
            </Card>
          );
        })}
      </LoadState>

      {/* Guest list */}
      <Sheet visible={sheet === 'guests'} onClose={close} title="Guest list" subtitle={subtitle} gap={spacing.none}>
        <LoadState skeleton="people" skeletonCount={4} query={guests} empty={{ when: guests.data?.guests.length === 0, icon: 'users', title: 'No guests yet' }}>
          {(guests.data?.guests ?? []).map((g) => {
            const st = guestStatus(g);
            const sure = confirm === g.id;
            return (
              <View key={g.id} style={styles.guest}>
                <Avatar initials={initials(g.name)} size={size.avatarSm} />
                <View style={styles.flex}>
                  <AppText variant="body" weight="semibold">
                    {g.name}
                  </AppText>
                  <AppText variant="caption" color="inkMuted">
                    {g.tickets}
                  </AppText>
                </View>
                <AppText variant="caption" weight="semibold" color={st.color}>
                  {st.label}
                </AppText>
                {manage && g.can_refund && cur && !cur.cancelled ? (
                  <Button
                    label={sure ? (g.paid ? `Refund ${aud(g.paid)}?` : 'Cancel it?') : g.kind === 'order' ? 'Refund' : 'Cancel'}
                    variant={sure ? 'primary' : 'outline'}
                    size="xs"
                    loading={sure && act.isPending}
                    accessibilityLabel={sure ? `Confirm refund for ${g.name}` : `Refund ${g.name}`}
                    onPress={() => (sure ? act.mutate({ eventId: cur.id, action: 'refund', guest_id: g.id }, { onSettled: () => setConfirm(null) }) : setConfirm(g.id))}
                  />
                ) : null}
              </View>
            );
          })}
        </LoadState>
      </Sheet>

      {/* Manage event: a step */}
      <ConfirmSheet
        visible={sheet === 'ev' && !!step}
        onClose={close}
        title="Manage event"
        subtitle={subtitle}
        cancelLabel="Back"
        onCancel={() => setStep(null)}
        confirmLabel={step === 'cancel' ? (cur?.revenue ? 'Cancel & refund' : 'Cancel event') : step === 'post' ? 'Move event' : `Send to ${plural(cur?.sold ?? 0, 'guest')}`}
        confirmDisabled={act.isPending || (step === 'post' && !pick) || (step === 'msg' && !pick && !msg.trim())}
        onConfirm={run}
      >
        {step === 'post' ? (
          <>
            <ChipGroup label="New date" options={dates.map((d) => d.label)} value={pick} onChange={setPick} />
            <AppText variant="bodySm" color="inkMuted" lineHeight={19}>
              Guests keep their tickets for the new date at the same time. Everyone is told now and reminded again before it.
            </AppText>
          </>
        ) : null}
        {step === 'cancel' && cur ? (
          <View style={styles.note}>
            <AppText variant="body" lineHeight={21}>
              {`${cur.revenue ? `All ${plural(cur.sold, 'ticket')} are refunded in full (${aud(cur.revenue)}) and everyone gets a message.` : 'Everyone registered gets a message.'} The event is removed from WHA. This can’t be undone.`}
            </AppText>
          </View>
        ) : null}
        {step === 'msg' ? (
          <>
            <ChipGroup label="Message" options={EVENT_MESSAGES} value={pick} onChange={setPick} />
            <TextField multiline value={msg} onChangeText={setMsg} placeholder="Or write your own" accessibilityLabel="Message" maxLength={300} />
            <AppText variant="bodySm" color="inkMuted">{`Goes to all ${plural(cur?.sold ?? 0, 'guest')} in their WHA inbox and by push.`}</AppText>
          </>
        ) : null}
      </ConfirmSheet>

      {/* Manage event: choices */}
      <Sheet visible={sheet === 'ev' && !step} onClose={close} title="Manage event" subtitle={subtitle} gap={spacing.md}>
        {(
          [
            ['msg', 'Message all guests', 'Updates, parking, what to bring', true],
            ['pause', cur?.sales_paused ? 'Resume ticket sales' : 'Pause ticket sales', 'Stop new sales. Existing tickets stay valid', manage],
            ['post', 'Change the date', 'Postpone and keep everyone’s tickets', manage],
            ['cancel', 'Cancel event', 'Refund everyone automatically', manage],
          ] as const
        )
          .filter(([, , , show]) => show)
          .map(([k, label, sub]) => (
            <Tap
              key={k}
              disabled={act.isPending}
              onPress={() => {
                if (!cur) return;
                if (k === 'pause') {
                  act.mutate({ eventId: cur.id, action: cur.sales_paused ? 'resume' : 'pause' }, { onSuccess: close });
                  return;
                }
                setPick(null);
                setStep(k);
              }}
              style={styles.act}
            >
              <AppText variant="rowTitle">{label}</AppText>
              <AppText variant="bodySm" color="inkMuted">
                {sub}
              </AppText>
            </Tap>
          ))}
      </Sheet>
    </>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, minWidth: 0, gap: spacing.xxs },
  head: { flexDirection: 'row', alignItems: 'center', gap: spacing.lg },
  stats: { flexDirection: 'row', gap: spacing.md },
  stat: { flex: 1, minWidth: 0, backgroundColor: colors.surfaceSoft, borderRadius: radius.xl, padding: spacing.ml, gap: spacing.xxs },
  pair: { flexDirection: 'row', gap: spacing.ml },
  guest: { flexDirection: 'row', alignItems: 'center', gap: spacing.lg, paddingVertical: spacing.ml, borderBottomWidth: size.hairline, borderBottomColor: colors.hairline },
  note: { paddingVertical: spacing.lg, paddingHorizontal: spacing.xl, borderRadius: radius.x2, backgroundColor: colors.surfaceTint },
  act: { padding: spacing.xl, borderRadius: radius.x2, borderWidth: size.hairline, borderColor: colors.border, backgroundColor: colors.surface, gap: spacing.xxs },
});
