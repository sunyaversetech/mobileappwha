import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { DateBadge } from '@/components/common/DateBadge';
import { FlowHeader } from '@/components/common/FlowHeader';
import { Stepper } from '@/components/common/Stepper';
import { AppText, Button, ConfirmSheet, Pill, Screen, ScrollBody, StickyFooter } from '@/components/ui';
import { eventById, events, fmtTime, monUpper, WEEKDAYS } from '@/data/catalog';
import { cartLines, eventInfo, fmtMoney, holdDeadline, MAX_TICKETS, ticketCount, ticketsLabel } from '@/data/events';
import { useApp } from '@/store/AppStore';
import { colors, radius, shadows, spacing } from '@/theme';

/** Step 1 of 3: pick ticket types and quantities (Tickets). */
export default function Tickets() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const ev = eventById(id) ?? events[0];
  const info = eventInfo(ev);
  const { order, setOrder, waitlist, flag } = useApp();
  const [qty, setQty] = useState<Record<string, number>>(order.eventId === ev.id ? order.qty : {});
  const [leave, setLeave] = useState(false);
  const total = ticketCount(qty);
  const amount = cartLines(info, qty).reduce((a, l) => a + l.amt, 0);

  const exit = () => (router.canGoBack() ? router.back() : router.replace(`/event/${ev.id}`));
  const next = () => {
    setOrder({ eventId: ev.id, qty, holdUntil: holdDeadline() });
    router.push('/checkout');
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
          const wl = !!waitlist[`${ev.id}-${t.id}`];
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
                    onPress={() => flag('waitlist', `${ev.id}-${t.id}`, !wl)}
                    style={styles.wait}
                  />
                ) : null}
              </View>
              {t.soldOut ? null : (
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
          {`Up to ${MAX_TICKETS} tickets per order. ${info.refunds}. A booking fee of A$1.95 per ticket is added at checkout.`}
        </AppText>
      </ScrollBody>

      <StickyFooter caption={total ? ticketsLabel(total) : 'No tickets selected'} total={total ? fmtMoney(amount) : '—'} shadow>
        <Button label="Continue" size="md" disabled={!total} elevated={!!total} onPress={next} />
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
