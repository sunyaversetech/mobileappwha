import { useState } from 'react';
import { ScrollView, Share, StyleSheet, View, useWindowDimensions, type NativeScrollEvent, type NativeSyntheticEvent } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { CALENDAR_ACCOUNTS, CalendarSheet, DirectionsSheet, InvoiceSheet, OptionSheet } from '@/components/common/DetailSheets';
import { DoneCircle, PassCard, PassDetails, PassFields, PassLayout, PassLink } from '@/components/common/PassLayout';
import { QrCode } from '@/components/common/QrCode';
import { TileRow } from '@/components/common/TileRow';
import { AppText, Button, ConfirmSheet, Screen, Sheet, Tap, TextField } from '@/components/ui';
import { dayOffset, eventById, events, fmtDay, fmtTime, groupIcon } from '@/data/catalog';
import { BOOKING_FEE, eventInfo, fmtMoney, longDay, ticketsLabel, type TicketTier } from '@/data/events';
import { useApp } from '@/store/AppStore';
import { colors, gutter, radius, size, spacing } from '@/theme';

type Tab = 'Tickets' | 'Details' | 'Order' | 'Help';
type SheetKey = 'wallet' | 'walletInfo' | 'dir' | 'cal' | 'calRemove' | 'share' | 'transfer' | 'transferConfirm' | 'tix' | 'inv' | 'refund';

const CARD_MULTI = 318;
const CARD_GAP = spacing.lg;
const TOP_H = 150;
const STAMP_TOP = 100;
const QR = 200;

/** Your tickets for an event: QR carousel, details, order and help (TicketView paid | registration). */
export default function TicketView() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const ev = eventById(id) ?? events[0];
  const info = eventInfo(ev);
  const reg = ev.ticketing === 'registration';
  const { order, user, calendars, setCalendar } = useApp();
  const { width } = useWindowDimensions();

  // What was bought: this session's order, else the design's sample order.
  const fromOrder = order.eventId === ev.id && !order.holdUntil ? info.tiers.filter((t) => (order.qty[t.id] ?? 0) > 0).map((t) => [t, order.qty[t.id]] as const) : [];
  const regTier: TicketTier = { id: 'reg', name: 'Free registration', note: '', price: 0 };
  const bought: (readonly [TicketTier, number])[] = fromOrder.length ? fromOrder : reg ? [[regTier, 1]] : [[info.tiers[0], ev.id === 'a' ? 2 : 1]];
  const tickets = bought.flatMap(([t, n]) => Array.from({ length: n }, () => t));
  const n = tickets.length;
  const ref = reg ? 'WHA-31207' : 'WHA-30915';
  const items = bought.reduce((a, [t, q]) => a + t.price * q, 0);
  const fee = reg ? 0 : Math.round(n * BOOKING_FEE * 100) / 100;
  const total = reg ? 'Free' : fmtMoney(items + fee);
  const days = dayOffset(ev.start);

  const [tab, setTab] = useState<Tab>('Tickets');
  const [sheet, setSheet] = useState<SheetKey | null>(null);
  const [i, setI] = useState(0);
  const [wallet, setWallet] = useState('');
  const [sent, setSent] = useState<Record<number, string>>({});
  const [email, setEmail] = useState('');
  const [dlOne, setDlOne] = useState<Record<number, boolean>>({});
  const [dlT, setDlT] = useState(false);
  const [dlI, setDlI] = useState(false);
  const [refunded, setRefunded] = useState(false);
  const close = () => setSheet(null);
  const calName = calendars[ev.id];

  const cardW = n > 1 ? CARD_MULTI : width - gutter * 2;
  const no = (k: number) => `${ref}-0${k + 1}`;
  const cur = n > 1 ? `Ticket ${i + 1}` : 'your ticket';
  const blocked = refunded || !!sent[i] || reg;
  const emailOk = /.+@.+\..+/.test(email);
  const onCarousel = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const k = Math.round(e.nativeEvent.contentOffset.x / (cardW + CARD_GAP));
    if (k !== i && k >= 0 && k < n) setI(k);
  };

  return (
    <Screen background={colors.surfaceSoft}>
      <PassLayout
        refLabel={`Order #${ref}`}
        status={refunded ? (reg ? 'Registration cancelled' : 'Refund requested') : `Confirmed · ${days <= 0 ? 'Today' : days === 1 ? 'Tomorrow' : `In ${days} days`}`}
        statusOk={!refunded}
        title={ev.title}
        sub={`${longDay(ev.start)} · ${fmtTime(ev.start)}`}
        actions={[
          { label: wallet ? 'In Wallet' : 'Wallet', icon: 'card', on: !!wallet, onPress: () => setSheet(wallet ? 'walletInfo' : 'wallet') },
          { label: 'Directions', icon: 'directions', onPress: () => setSheet('dir') },
          { label: calName ? 'Added' : 'Calendar', icon: 'calendar', on: !!calName, onPress: () => setSheet(calName ? 'calRemove' : 'cal') },
          { label: 'Share', icon: 'share', onPress: () => setSheet('share') },
        ]}
        tabs={[
          { key: 'Tickets', label: n > 1 ? 'Tickets' : 'Ticket' },
          { key: 'Details', label: 'Details' },
          { key: 'Order', label: 'Order' },
          { key: 'Help', label: 'Help' },
        ]}
        tab={tab}
        onTab={setTab}
      >
        {tab === 'Tickets' ? (
          <>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              snapToInterval={cardW + CARD_GAP}
              decelerationRate="fast"
              onScroll={onCarousel}
              scrollEventThrottle={16}
              style={styles.bleed}
              contentContainerStyle={styles.carousel}
            >
              {tickets.map((t, k) => {
                const to = sent[k];
                const dead = refunded || !!to;
                return (
                  <PassCard
                    key={k}
                    headHeight={TOP_H}
                    style={{ width: cardW }}
                    stamp={dead ? { label: refunded ? (reg ? 'CANCELLED' : 'REFUNDED') : 'TRANSFERRED', top: STAMP_TOP } : undefined}
                    head={
                      <View style={styles.head} accessibilityLabel={`Ticket ${k + 1} of ${n}`}>
                        <View style={styles.between}>
                          <AppText variant="eyebrow" weight="bold" tracking="caps" color="link" numberOfLines={1} style={styles.flex}>
                            {`ADMIT ONE · ${reg ? 'FREE' : t.name.toUpperCase()}`}
                          </AppText>
                          <AppText variant="eyebrow" color="inkFaint">{`${k + 1} / ${n}`}</AppText>
                        </View>
                        <View>
                          <AppText variant="railTitle" numberOfLines={1}>
                            {ev.title}
                          </AppText>
                          <AppText variant="caption" color="inkMuted" numberOfLines={1}>
                            {info.venue}
                          </AppText>
                        </View>
                        <PassFields
                          fields={[
                            ['DATE', fmtDay(ev.start)],
                            ['TIME', fmtTime(ev.start)],
                            ['ENTRY', 'GA'],
                          ]}
                        />
                      </View>
                    }
                  >
                    <View style={dead && styles.void}>
                      <QrCode value={no(k)} size={QR} />
                    </View>
                    <PassFields
                      center
                      fields={[
                        ['TICKET NO.', no(k)],
                        [to ? 'SENT TO' : 'TICKET HOLDER', to || `${user.first} ${user.last}`],
                      ]}
                    />
                    <AppText variant="caption" color="inkFaint">
                      {dead ? 'This ticket no longer works' : 'Scan at the door. Turn brightness up.'}
                    </AppText>
                  </PassCard>
                );
              })}
            </ScrollView>
            {n > 1 ? (
              <View style={styles.dots}>
                {tickets.map((_, k) => (
                  <View key={k} style={[styles.pageDot, k === i && styles.pageDotOn]} />
                ))}
              </View>
            ) : null}
            <View style={styles.pair}>
              <Button label={dlOne[i] ? 'Downloaded' : 'Download'} icon={dlOne[i] ? 'check' : 'download'} variant="outline" size="md" flex onPress={() => setDlOne({ ...dlOne, [i]: true })} />
              <Button
                label="Transfer"
                icon="arrowRight"
                size="md"
                flex
                disabled={blocked}
                onPress={() => {
                  setEmail('');
                  setSheet('transfer');
                }}
              />
            </View>
          </>
        ) : null}

        {tab === 'Details' ? (
          <>
            <PassLink img={ev.img} focusY={ev.focusY} icon={groupIcon[ev.group] ?? 'ticket'} title={ev.title} sub={`By ${info.organiser.name} · View event`} onPress={() => router.push(`/event/${ev.id}`)} />
            <PassDetails
              rows={[
                { icon: 'calendar', title: longDay(ev.start), sub: reg ? info.timeLine : `Doors ${fmtTime(new Date(ev.start.getTime() - 30 * 60000))} · Show ${fmtTime(ev.start)}` },
                { icon: 'pin', title: info.venue, sub: info.address },
                { icon: 'user', title: `${user.first} ${user.last}`, sub: `${user.email} · tickets sent here` },
              ]}
            />
          </>
        ) : null}

        {tab === 'Order' ? (
          <>
            <View style={styles.cardPad}>
              <AppText variant="cardTitle">Order summary</AppText>
              {bought.map(([t, q]) => (
                <View key={t.id} style={styles.between}>
                  <View>
                    <AppText variant="rowTitle">{t.name}</AppText>
                    <AppText variant="bodySm" color="inkMuted">
                      {reg ? (q === 1 ? '1 spot' : `${q} spots`) : `${q} × A$${t.price}`}
                    </AppText>
                  </View>
                  <AppText variant="rowTitle">{reg ? 'Free' : `A$${t.price * q}`}</AppText>
                </View>
              ))}
              <View style={styles.totals}>
                {reg ? null : (
                  <View style={styles.between}>
                    <AppText variant="body" color="inkMuted">
                      Booking fee
                    </AppText>
                    <AppText variant="body">{fmtMoney(fee)}</AppText>
                  </View>
                )}
                <View style={[styles.between, styles.baseline]}>
                  <AppText variant="rowTitle" weight="bold">
                    {reg ? 'Total' : 'Paid'}
                  </AppText>
                  <AppText variant="headerTitle">{total}</AppText>
                </View>
                <AppText variant="bodySm" color="inkMuted">
                  {reg ? 'Registered 2 Dec' : 'Visa ···· 4242 · paid 1 Dec 2026'}
                </AppText>
              </View>
            </View>
            <View style={styles.cardList}>
              <TileRow icon="ticket" title="Download tickets" sub={`PDF · ${ticketsLabel(n)}`} chevron={false} last={reg} onPress={() => setSheet('tix')} right={<DoneCircle on={dlT} />} />
              {reg ? null : <TileRow icon="document" title="Tax invoice" sub="PDF · incl. GST · ABN shown" chevron={false} last onPress={() => setSheet('inv')} right={<DoneCircle on={dlI} />} />}
            </View>
          </>
        ) : null}

        {tab === 'Help' ? (
          <>
            <View style={styles.policy}>
              <AppText variant="cardTitle">{reg ? 'Can’t make it?' : 'Refund policy'}</AppText>
              <AppText variant="body" color="inkMuted" lineHeight={21}>
                {reg ? 'Cancel your registration anytime before the event so someone else can take your spot.' : info.policy}
              </AppText>
              <Tap onPress={() => router.push('/help')} style={styles.link}>
                <AppText variant="body" weight="semibold" color="link">
                  Need help with this order?
                </AppText>
              </Tap>
            </View>
            {refunded ? null : <Button label={reg ? 'Cancel registration' : 'Request a refund'} variant="secondary" size="ml" block onPress={() => setSheet('refund')} />}
          </>
        ) : null}
      </PassLayout>

      <OptionSheet
        visible={sheet === 'wallet'}
        onClose={close}
        title="Add to wallet"
        intro="Each ticket is added as its own pass, so you can open it from your lock screen."
        options={[
          ['Apple Wallet', 'iPhone and Apple Watch'],
          ['Google Wallet', 'Android phones'],
        ].map(([label, sub]) => ({ label, sub, icon: 'card' as const, onPress: () => (setWallet(label), close()) }))}
      />
      <ConfirmSheet visible={sheet === 'walletInfo'} onClose={close} title={`Already in ${wallet}`} message={`Open ${wallet} on your phone to show your tickets at the door, even without internet.`} cancelLabel="Close" confirmLabel="Got it" onConfirm={close} />
      <DirectionsSheet visible={sheet === 'dir'} onClose={close} place={info.venue} address={info.address} />
      <CalendarSheet
        visible={sheet === 'cal'}
        onClose={close}
        when={`${longDay(ev.start)} · ${info.timeLine}`}
        options={CALENDAR_ACCOUNTS}
        onPick={(name) => {
          setCalendar(ev.id, name);
          close();
        }}
      />
      <ConfirmSheet
        visible={sheet === 'calRemove'}
        onClose={close}
        title="Remove from your calendar?"
        message={`We’ll remove this event from ${calName ?? 'your calendar'}.`}
        cancelLabel="Keep it"
        confirmLabel="Remove"
        onConfirm={() => {
          setCalendar(ev.id, null);
          close();
        }}
      />
      <OptionSheet
        visible={sheet === 'share'}
        onClose={close}
        title="Share"
        intro="Invite friends to the event, or send a ticket you’ve bought to someone else."
        options={[
          { label: 'Invite friends', sub: 'Share the event link · they buy their own', icon: 'share', onPress: () => (close(), Share.share({ message: `${ev.title} · ${info.shortDate}` })) },
          {
            label: 'Transfer a ticket',
            sub: reg ? 'Not available for free registrations' : `Send ${cur} to someone else`,
            icon: 'arrowRight',
            onPress: () => (blocked ? close() : (setEmail(''), setSheet('transfer'))),
          },
        ]}
      />
      <Sheet
        visible={sheet === 'transfer'}
        onClose={close}
        title={`Transfer ${cur}`}
        footer={
          <View style={styles.pair}>
            <Button label="Cancel" variant="outline" size="md" flex onPress={close} />
            <Button label="Continue" size="md" flex disabled={!emailOk} onPress={() => setSheet('transferConfirm')} />
          </View>
        }
      >
        <AppText variant="body" color="inkMuted" lineHeight={21}>
          They’ll get the ticket in their WHA account and a new QR code. Your copy stops working.
        </AppText>
        <TextField label="Their email" value={email} onChangeText={setEmail} placeholder="friend@email.com" keyboardType="email-address" autoCapitalize="none" />
      </Sheet>
      <ConfirmSheet
        visible={sheet === 'transferConfirm'}
        onClose={close}
        title={`Send ${cur} to ${email}?`}
        message="This can’t be undone. Only send tickets to people you know."
        confirmLabel="Send ticket"
        onConfirm={() => {
          setSent({ ...sent, [i]: email });
          close();
        }}
      />
      <OptionSheet
        visible={sheet === 'tix'}
        onClose={close}
        title="Download tickets"
        intro="Each ticket has its own QR code. Print them or save them to your phone."
        boxed
        options={[
          { label: 'All tickets', sub: `One PDF · ${ticketsLabel(n)}`, icon: 'ticket', onPress: () => (setDlT(true), close()) },
          ...tickets.map((_, k) => ({ label: `Ticket ${k + 1} only`, sub: no(k), icon: 'ticket' as const, onPress: () => (setDlT(true), close()) })),
        ]}
      />
      <InvoiceSheet visible={sheet === 'inv'} onClose={close} refNo={ref} total={total} issued="1 Dec 2026" billedTo={`${user.first} ${user.last}`} email={user.email} onDone={() => setDlI(true)} />
      <ConfirmSheet
        visible={sheet === 'refund'}
        onClose={close}
        title={reg ? 'Cancel your registration?' : 'Request a refund?'}
        message={
          reg
            ? 'Your spot will be released and your ticket will stop working.'
            : `We’ll send your request to ${info.organiser.name}. If approved, ${total} goes back to your Visa ···· 4242 in 3–5 business days. Your tickets stop working once refunded.`
        }
        cancelLabel="Keep my tickets"
        confirmLabel={reg ? 'Cancel registration' : 'Request refund'}
        onConfirm={() => {
          setRefunded(true);
          close();
        }}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, minWidth: 0, gap: spacing.xxs },
  bleed: { marginHorizontal: -gutter },
  carousel: { paddingHorizontal: gutter, paddingTop: spacing.xxs, paddingBottom: spacing.ml, gap: CARD_GAP },
  head: { gap: spacing.ml },
  between: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.ml },
  baseline: { alignItems: 'baseline' },
  void: { opacity: 0.18 },
  dots: { flexDirection: 'row', justifyContent: 'center', gap: spacing.sm },
  pageDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: colors.borderStrong },
  pageDotOn: { width: spacing.x4, backgroundColor: colors.primary },
  pair: { flexDirection: 'row', gap: spacing.ml },
  cardPad: { backgroundColor: colors.surface, borderWidth: size.hairline, borderColor: colors.hairline, borderRadius: radius.x4, padding: spacing.x2, gap: spacing.lg },
  totals: { gap: spacing.sm, paddingTop: spacing.lg, borderTopWidth: size.hairline, borderTopColor: colors.hairline },
  cardList: { backgroundColor: colors.surface, borderWidth: size.hairline, borderColor: colors.hairline, borderRadius: radius.x4, paddingVertical: spacing.xs, paddingHorizontal: spacing.x2 },
  policy: { gap: spacing.sm, paddingHorizontal: spacing.xs },
  link: { alignSelf: 'flex-start', minHeight: size.chipMd, justifyContent: 'center' },
});
