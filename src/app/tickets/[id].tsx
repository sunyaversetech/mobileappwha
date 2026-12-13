import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useApiMutation } from '@/api/hooks/useApiMutation';
import { useEventActions, useEventInfo, useEventMe } from '@/api/hooks/useEvents';
import { priceAndHold, toCartItems } from '@/api/services/events';
import { DateBadge } from '@/components/common/DateBadge';
import { FlowHeader } from '@/components/common/FlowHeader';
import { LoadScreen } from '@/components/common/LoadState';
import { Stepper } from '@/components/common/Stepper';
import { AppText, Button, ConfirmSheet, Pill, Screen, ScrollBody, StickyFooter } from '@/components/ui';
import { fmtTime, monUpper, WEEKDAYS } from '@/data/catalog';
import { cartLines, fmtMoney, ticketCount, ticketsLabel, type EventInfo } from '@/data/events';
import { useApp } from '@/store/AppStore';
import { colors, radius, shadows, spacing } from '@/theme';

/** Step 1 of 3: pick ticket types and quantities (Tickets). */
export default function Tickets() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const q = useEventInfo(id);
  if (!q.data) return <LoadScreen query={q} title="Choose tickets" />;
  return <TicketsBody info={q.data} />;
}

function TicketsBody({ info }: { info: EventInfo }) {
  const ev = info.ev;
  const MAX_TICKETS = info.maxTickets;
  const { order, setOrder, signedIn } = useApp();
  const me = useEventMe(ev.id);
  const { waitlist: wlMutation } = useEventActions(ev.id, info.organiser.id);
  const [qty, setQty] = useState<Record<string, number>>(order.eventId === ev.key ? order.qty : {});
  const [leave, setLeave] = useState(false);
  const total = ticketCount(qty);
  const amount = cartLines(info, qty).reduce((a, l) => a + l.amt, 0);

  const exit = () => (router.canGoBack() ? router.back() : router.replace(`/event/${ev.key}`));
  // Continue prices the cart on the server and holds the tickets for a few minutes.
  const reserve = useApiMutation(() => priceAndHold(ev.id, toCartItems(qty), { previous: order.pricing?.paymentIntentId }), {
    onSuccess: ({ pricing, holdUntil }) => {
      const picked = Object.fromEntries(Object.entries(qty).filter(([, n]) => n > 0));
      setOrder({ eventId: ev.key, dbId: ev.id, qty: picked, pricing, holdUntil, guest: order.guest });
      router.push('/checkout');
    },
  });
  const toggleWaitlist = (optionId: string, on: boolean) => {
    if (!signedIn) return router.push({ pathname: '/auth', params: { next: `/tickets/${ev.key}` } });
    wlMutation.mutate({ optionId, on });
  };

  return (
    <Screen background={colors.surfaceSoft}>
      <FlowHeader title="Choose tickets" onBack={exit} onClose={() => (total ? setLeave(true) : exit())} step={{ n: 1, of: 3, label: 'Tickets' }}>
        <View style={styles.summary}>
          <DateBadge day={String(ev.start.getDate())} mon={monUpper(ev.start)} />
          <View style={styles.flex}>
            <AppText variant="rowTitle">{ev.title}</AppText>
            <AppText variant="bodySm" color="inkMuted" numberOfLines={1}>{`${WEEKDAYS[ev.start.getDay()].slice(0, 3)} ${fmtTime(ev.start)} · ${info.venue}`}</AppText>
          </View>
        </View>
      </FlowHeader>

      <ScrollBody padTop={spacing.x2} padBottom={spacing.x6} gap={spacing.lg}>
        {info.tiers.map((t) => {
          const q = qty[t.id] ?? 0;
          const wl = !!me.data?.waitlists.includes(t.id);
          return (
            <View key={t.id} style={[styles.card, q > 0 && styles.cardOn]}>
              <View style={styles.flex}>
                <View style={styles.nameRow}>
                  <AppText variant="rowTitleLg">{t.name}</AppText>
                  {t.tag ? <Pill label={t.tag} tone={t.soldOut ? 'grey' : 'ice'} /> : null}
                </View>
                <AppText variant="bodySm" color="inkMuted" lineHeight={19}>
                  {t.note}
                </AppText>
                <AppText variant="cardTitle" style={styles.price}>
                  {`A$${t.price}`}
                </AppText>
                {t.soldOut ? (
                  <Button
                    label={wl ? '✓ On the waitlist' : 'Join waitlist'}
                    variant={wl ? 'done' : 'outline'}
                    size="xs"
                    accessibilityLabel={wl ? 'Leave the waitlist' : `Join the waitlist for ${t.name}`}
                    onPress={() => toggleWaitlist(t.id, !wl)}
                    style={styles.wait}
                  />
                ) : null}
              </View>
              {t.soldOut || t.notYet ? null : (
                <Stepper
                  value={q}
                  onChange={(v) => setQty({ ...qty, [t.id]: v })}
                  max={MAX_TICKETS}
                  canAdd={total < MAX_TICKETS}
                  decLabel={`Remove one ${t.name}`}
                  incLabel={`Add one ${t.name}`}
                />
              )}
            </View>
          );
        })}
        <AppText variant="caption" color="inkMuted" lineHeight={18} style={styles.fine}>
          {`Up to ${MAX_TICKETS} tickets per order. ${info.refunds}. A service fee of A$2.00 per ticket and a 2.5% card surcharge are added at payment.`}
        </AppText>
      </ScrollBody>

      <StickyFooter caption={total ? ticketsLabel(total) : 'No tickets selected'} total={total ? fmtMoney(amount) : '—'} shadow>
        <Button label="Continue" size="md" disabled={!total} elevated={!!total} loading={reserve.isPending} onPress={() => reserve.mutate()} />
      </StickyFooter>

      <ConfirmSheet
        visible={leave}
        onClose={() => setLeave(false)}
        title="Leave ticket selection?"
        message="Your selected tickets won’t be saved. Tickets are only held once you continue to checkout."
        cancelLabel="Leave and release"
        onCancel={() => {
          setLeave(false);
          exit();
        }}
        confirmLabel="Keep my tickets"
        onConfirm={() => setLeave(false)}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, minWidth: 0, gap: spacing.xs },
  summary: { flexDirection: 'row', alignItems: 'center', gap: spacing.lg },
  card: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.lg, backgroundColor: colors.surface, borderRadius: radius.x4, padding: spacing.x2, borderWidth: 2, borderColor: colors.hairline },
  cardOn: { borderColor: colors.primary, ...shadows.soft },
  nameRow: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: spacing.md },
  price: { marginTop: spacing.xs },
  wait: { alignSelf: 'flex-start', marginTop: spacing.ml },
  fine: { marginTop: spacing.xs },
});
