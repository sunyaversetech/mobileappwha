import { useState } from 'react';
import { ScrollView, Share, StyleSheet, View, useWindowDimensions, type NativeScrollEvent, type NativeSyntheticEvent } from 'react-native';
import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { useMyTicket } from '@/api/hooks/useTickets';
import type { MyTicket } from '@/api/services/tickets';
import { CALENDAR_ACCOUNTS, CalendarSheet, DirectionsSheet, InvoiceSheet, OptionSheet } from '@/components/common/DetailSheets';
import { LoadScreen } from '@/components/common/LoadState';
import { FeeRow } from '@/components/common/PaySection';
import { DoneCircle, PassCard, PassDetails, PassFields, PassLayout, PassLink } from '@/components/common/PassLayout';
import { QrCode } from '@/components/common/QrCode';
import { TileRow } from '@/components/common/TileRow';
import { AppText, Button, ConfirmSheet, Screen, Tap, afterSheetsClose, useToast } from '@/components/ui';
import { dayOffset, fmtDay, fmtTime } from '@/data/catalog';
import { fmtMoney, longDay, ticketsLabel, toEventInfo } from '@/data/events';
import { mailTo } from '@/lib/links';
import { useApp } from '@/store/AppStore';
import { colors, gutter, radius, size, spacing } from '@/theme';

type Tab = 'Tickets' | 'Details' | 'Order' | 'Help';
type SheetKey = 'dir' | 'cal' | 'calRemove' | 'share' | 'tix' | 'inv' | 'refund';

const CARD_MULTI = 318;
const CARD_GAP = spacing.lg;
const TOP_H = 150;
const STAMP_TOP = 100;
const QR = 200;

/** Your tickets for an event: QR carousel, details, order and help (TicketView paid | registration). */
export default function TicketView() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { signedIn } = useApp();
  const q = useMyTicket(id);
  if (!signedIn) return <Redirect href="/auth" />;
  if (!q.data) return <LoadScreen skeleton="cards" skeletonCount={1} query={q} title="Your tickets" />;
  return <TicketBody t={q.data} />;
}

/** Same ticket type bought more than once, as one order line. */
function orderLines(t: MyTicket) {
  const by = new Map<string, { name: string; q: number; price: number }>();
  for (const p of t.passes) {
    const l = by.get(p.name) ?? { name: p.name, q: 0, price: p.price };
    l.q += 1;
    by.set(p.name, l);
  }
  return [...by.values()];
}

const shortDate = (iso: string) => new Date(iso).toLocaleDateString('en-AU', { day: 'numeric', month: 'short', year: 'numeric' });

function TicketBody({ t }: { t: MyTicket }) {
  const info = toEventInfo(t.event);
  const ev = info.ev;
  const reg = t.kind === 'registration';
  const { user, calendars, setCalendar } = useApp();
  const toast = useToast();
  const { width } = useWindowDimensions();

  const tickets = t.passes;
  const bought = orderLines(t);
  const n = tickets.length;
  const ref = t.invoice ?? tickets[0]?.code ?? '';
  const total = reg ? 'Free' : fmtMoney(t.total);
  const days = dayOffset(ev.start);
  const refunded = t.status !== 'active';
  const holder = `${user.first} ${user.last}`.trim();

  const [tab, setTab] = useState<Tab>('Tickets');
  const [sheet, setSheet] = useState<SheetKey | null>(null);
  const [i, setI] = useState(0);
  const [dlOne, setDlOne] = useState<Record<number, boolean>>({});
  const [dlT, setDlT] = useState(false);
  const [dlI, setDlI] = useState(false);
  const close = () => setSheet(null);
  const calName = calendars[ev.id];

  const cardW = n > 1 ? CARD_MULTI : width - gutter * 2;
  const no = (k: number) => tickets[k]?.code ?? '';
  const soon = (what: string) => toast(`${what} isn’t available yet`, 'info');
  /** Shares pass codes as text, so they can be saved or printed. */
  const sharePasses = (ks: number[]) => afterSheetsClose(() => void Share.share({ title: ev.title, message: [`${ev.title} · ${longDay(ev.start)} ${fmtTime(ev.start)} · ${info.venue}`, ...ks.map((k) => `${tickets[k].name}: ${no(k)}`)].join('\n') }));
  const shareInvoice = () =>
    afterSheetsClose(() => void Share.share({ title: `Invoice ${ref}`, message: [`Tax invoice ${ref}`, `Issued ${shortDate(t.createdAt)}`, `Billed to ${holder} (${user.email})`, `${ev.title}`, `Total incl. GST ${total}`].join('\n') }));
  const askRefund = () =>
    info.organiser.email
      ? mailTo(info.organiser.email, `${reg ? 'Cancel my registration' : 'Refund request'} · ${ref}`, `Hi ${info.organiser.name},\n\nPlease ${reg ? 'cancel my registration' : 'refund my order'} for ${ev.title} (${ref}).\n\nThanks,\n${holder}`)
      : router.push('/help');
  const onCarousel = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const k = Math.round(e.nativeEvent.contentOffset.x / (cardW + CARD_GAP));
    if (k !== i && k >= 0 && k < n) setI(k);
  };

  return (
    <Screen background={colors.surfaceSoft}>
      <PassLayout
        refLabel={`Order #${ref}`}
        status={refunded ? (reg ? 'Registration cancelled' : 'Refunded') : `Confirmed · ${days <= 0 ? 'Today' : days === 1 ? 'Tomorrow' : `In ${days} days`}`}
        statusOk={!refunded}
        title={ev.title}
        sub={`${longDay(ev.start)} · ${fmtTime(ev.start)}`}
        actions={[
          { label: 'Wallet', icon: 'card', onPress: () => soon('Adding to your wallet') },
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
              {tickets.map((p, k) => {
                const dead = refunded || p.used;
                return (
                  <PassCard
                    key={k}
                    headHeight={TOP_H}
                    style={{ width: cardW }}
                    stamp={dead ? { label: refunded ? (reg ? 'CANCELLED' : 'REFUNDED') : 'USED', top: STAMP_TOP } : undefined}
                    head={
                      <View style={styles.head} accessibilityLabel={`Ticket ${k + 1} of ${n}`}>
                        <View style={styles.between}>
                          <AppText variant="eyebrow" weight="bold" tracking="caps" color="link" numberOfLines={1} style={styles.flex}>
                            {`ADMIT ONE · ${reg ? 'FREE' : p.name.toUpperCase()}`}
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
                        ['TICKET HOLDER', holder],
                      ]}
                    />
                    <AppText variant="caption" color="inkFaint">
                      {refunded ? 'This ticket no longer works' : p.used ? 'Scanned at the door' : 'Scan at the door. Turn brightness up.'}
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
              <Button label={dlOne[i] ? 'Downloaded' : 'Download'} icon={dlOne[i] ? 'check' : 'download'} variant="outline" size="md" flex onPress={() => (setDlOne({ ...dlOne, [i]: true }), sharePasses([i]))} />
              <Button label="Transfer" icon="arrowRight" size="md" flex disabled={refunded || reg} onPress={() => soon('Ticket transfer')} />
            </View>
          </>
        ) : null}

        {tab === 'Details' ? (
          <>
            <PassLink img={ev.img} focusY={ev.focusY} icon={ev.icon} title={ev.title} sub={`By ${info.organiser.name} · View event`} onPress={() => router.push(`/event/${ev.key}`)} />
            <PassDetails
              rows={[
                { icon: 'calendar', title: longDay(ev.start), sub: reg ? info.timeLine : `Doors ${fmtTime(new Date(ev.start.getTime() - 30 * 60000))} · Show ${fmtTime(ev.start)}` },
                { icon: 'pin', title: info.venue, sub: info.address },
                { icon: 'user', title: holder, sub: `${user.email} · tickets sent here` },
              ]}
            />
          </>
        ) : null}

        {tab === 'Order' ? (
          <>
            <View style={styles.cardPad}>
              <AppText variant="cardTitle">Order summary</AppText>
              {bought.map((l) => (
                <View key={l.name} style={styles.between}>
                  <View>
                    <AppText variant="rowTitle">{l.name}</AppText>
                    <AppText variant="bodySm" color="inkMuted">
                      {reg ? (l.q === 1 ? '1 spot' : `${l.q} spots`) : `${l.q} × ${fmtMoney(l.price)}`}
                    </AppText>
                  </View>
                  <AppText variant="rowTitle">{reg ? 'Free' : fmtMoney(l.price * l.q)}</AppText>
                </View>
              ))}
              <View style={styles.totals}>
                {reg ? null : (
                  <>
                    <FeeRow label="Service fee" amount={t.serviceFee} />
                    {t.surcharge > 0 ? <FeeRow label="Card surcharge" amount={t.surcharge} /> : null}
                    {t.pointsUsed > 0 ? <FeeRow label={`Points (${t.pointsUsed.toLocaleString('en-AU')} pts)`} amount={-t.pointsUsed / 100} /> : null}
                  </>
                )}
                <View style={[styles.between, styles.baseline]}>
                  <AppText variant="rowTitle" weight="bold">
                    {reg ? 'Total' : 'Paid'}
                  </AppText>
                  <AppText variant="headerTitle">{total}</AppText>
                </View>
                <AppText variant="bodySm" color="inkMuted">
                  {`${reg ? 'Registered' : 'Paid'} ${shortDate(t.createdAt)}${t.promoCode ? ` · code ${t.promoCode.toUpperCase()}` : ''}`}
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
            {refunded || !info.organiser.email ? null : <Button label={reg ? 'Cancel registration' : 'Request a refund'} variant="secondary" size="ml" block onPress={() => setSheet('refund')} />}
          </>
        ) : null}
      </PassLayout>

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
          { label: 'Invite friends', sub: 'Share the event link · they buy their own', icon: 'share', onPress: () => (close(), afterSheetsClose(() => void Share.share({ message: `${ev.title} · ${info.shortDate}` }))) },
          {
            label: 'Transfer a ticket',
            sub: reg ? 'Not available for free registrations' : 'Coming soon',
            icon: 'arrowRight',
            onPress: () => (close(), reg || soon('Ticket transfer')),
          },
        ]}
      />
      <OptionSheet
        visible={sheet === 'tix'}
        onClose={close}
        title="Download tickets"
        intro="Each ticket has its own QR code. Print them or save them to your phone."
        boxed
        options={[
          { label: 'All tickets', sub: ticketsLabel(n), icon: 'ticket', onPress: () => (setDlT(true), close(), sharePasses(tickets.map((_, k) => k))) },
          ...tickets.map((_, k) => ({ label: `Ticket ${k + 1} only`, sub: no(k), icon: 'ticket' as const, onPress: () => (setDlT(true), close(), sharePasses([k])) })),
        ]}
      />
      <InvoiceSheet visible={sheet === 'inv'} onClose={close} refNo={ref} total={total} issued={shortDate(t.createdAt)} billedTo={holder} email={user.email} onDone={() => (setDlI(true), shareInvoice())} />
      <ConfirmSheet
        visible={sheet === 'refund'}
        onClose={close}
        title={reg ? 'Cancel your registration?' : 'Request a refund?'}
        message={
          reg
            ? `We’ll open an email to ${info.organiser.name} asking them to release your spot.`
            : `We’ll open an email to ${info.organiser.name} with your order number. If approved, ${total} goes back to the card you paid with in 3–5 business days. Your tickets stop working once refunded.`
        }
        cancelLabel="Keep my tickets"
        confirmLabel={reg ? 'Email organiser' : 'Request refund'}
        onConfirm={() => {
          close();
          askRefund();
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
