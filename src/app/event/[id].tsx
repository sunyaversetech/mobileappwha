import { useRef, useState } from 'react';
import { Linking, Platform, ScrollView, StyleSheet, View, type LayoutChangeEvent, type NativeScrollEvent, type NativeSyntheticEvent, type ScrollViewInstance } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import * as Clipboard from 'expo-clipboard';
import { LinearGradient } from 'expo-linear-gradient';
import { Artwork } from '@/components/common/Artwork';
import { Coupon } from '@/components/common/Coupon';
import { DetailTopBar } from '@/components/common/DetailTopBar';
import { CalendarSheet, ContactSheet, DealSheet, PolicyBox, ReasonSheet, ReportSheet } from '@/components/common/DetailSheets';
import { InfoTable } from '@/components/common/InfoTable';
import { MapPreview } from '@/components/common/MapPreview';
import { SuccessNote } from '@/components/common/SuccessNote';
import { TileRow } from '@/components/common/TileRow';
import { AppText, Avatar, Button, ConfirmSheet, Icon, Screen, Sheet, StickyFooter, SwitchRow, Tap, UnderlineTabs, useToast, useTopInset } from '@/components/ui';
import { eventById, events, fmtDay, groupIcon } from '@/data/catalog';
import { countdown, eventInfo, moreLike, type EventDeal } from '@/data/events';
import { useApp } from '@/store/AppStore';
import { alpha, colors, gutter, radius, size, spacing } from '@/theme';

type Tab = 'About' | 'Deals' | 'Support';
type SheetKey = 'cal' | 'calRemove' | 'notify' | 'notifyOff' | 'contact' | 'refund' | 'report' | 'deal' | 'leave';

const HERO = 290;
const SOLID_AT = 190;
const TABS_H = size.buttonMd;
const REFUND_REASONS = ['I can’t attend anymore', 'Event changed or was rescheduled', 'Bought the wrong tickets', 'Something else'];

/** Event page for every ticketing mode: paid, external partner, free registration and pre-sale (EventDetail). */
export default function EventDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const ev = eventById(id) ?? events[0];
  const info = eventInfo(ev);
  const { mode, organiser } = info;
  const ext = mode === 'external';
  const reg = mode === 'registration';
  const presale = mode === 'presale';
  const { calendars, setCalendar, reminders, claimed, following, flag, user } = useApp();
  const toast = useToast();
  const barH = useTopInset(spacing.xs) + size.touch + spacing.ml;

  const [tab, setTab] = useState<Tab>('About');
  const [solid, setSolid] = useState(false);
  const [pinned, setPinned] = useState(false);
  const [about, setAbout] = useState(false);
  const [sheet, setSheet] = useState<SheetKey | null>(null);
  const [deal, setDeal] = useState<{ d: EventDeal; again: boolean } | null>(null);
  const [notif, setNotif] = useState({ push: true, email: true, early: false });
  const [cancelled, setCancelled] = useState(false);
  const scroll = useRef<ScrollViewInstance>(null);
  const pos = useRef({ tabs: 0, content: 0, loc: 0, org: 0 });

  const calName = calendars[ev.id];
  const reminder = !!reminders[ev.id];
  const follow = !!following[organiser.name];
  const close = () => setSheet(null);
  const deals = info.deals;
  const tabs = (['About', 'Deals', 'Support'] as Tab[]).filter((t) => t !== 'Deals' || deals.length).map((t) => ({ key: t, label: t, badge: t === 'Deals' ? deals.length : undefined }));

  const onScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const y = e.nativeEvent.contentOffset.y;
    if (y > SOLID_AT !== solid) setSolid(y > SOLID_AT);
    const pin = y >= pos.current.tabs - barH;
    if (pin !== pinned) setPinned(pin);
  };
  const setPos = (k: 'tabs' | 'content' | 'loc' | 'org', e: LayoutChangeEvent) => {
    pos.current[k] = e.nativeEvent.layout.y;
  };
  const scrollToSection = (k: 'loc' | 'org') => {
    setTab('About');
    setTimeout(() => scroll.current?.scrollTo({ y: pos.current.content + pos.current[k] - barH - TABS_H, animated: true }), 60);
  };
  const pickTab = (t: Tab) => {
    setTab(t);
    if (pinned) scroll.current?.scrollTo({ y: pos.current.tabs - barH, animated: false });
  };

  const claim = (d: EventDeal) => {
    const again = !!claimed[d.id];
    flag('claimed', d.id, true);
    setDeal({ d, again });
    setSheet('deal');
  };
  const dealCta = ext
    ? undefined
    : presale
      ? { label: 'Remind me when on sale', onPress: () => setSheet('notify') }
      : reg
        ? { label: 'Register', onPress: () => (close(), router.push(`/register/${ev.id}`)) }
        : { label: 'Get tickets with this deal', onPress: () => (close(), router.push(`/tickets/${ev.id}`)) };

  const copyAddress = async () => {
    await Clipboard.setStringAsync(info.address);
    toast('Address copied', 'copy');
  };
  const directions = () => {
    const q = encodeURIComponent(info.address);
    Linking.openURL(Platform.OS === 'ios' ? `http://maps.apple.com/?q=${q}` : `geo:0,0?q=${q}`);
  };

  const tabBar = <UnderlineTabs items={tabs} value={tab} onChange={pickTab} height={TABS_H} style={styles.tabs} />;

  return (
    <Screen statusBar={solid ? 'dark' : 'light'}>
      <ScrollView ref={scroll} onScroll={onScroll} scrollEventThrottle={16} showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
        <View>
          <Artwork img={ev.img} focusY={ev.focusY} icon={groupIcon[ev.group] ?? 'ticket'} radius={0} height={HERO} iconSize={56}>
            <LinearGradient colors={[alpha.navy75, alpha.navy0]} locations={[0, 0.3]} style={StyleSheet.absoluteFill} pointerEvents="none" />
          </Artwork>

          <View style={styles.head}>
            <AppText variant="hero" size="title" lineHeight={32}>
              {ev.title}
            </AppText>
            <AppText variant="body" color="inkMuted">
              {info.metaLine}
            </AppText>
            <Tap onPress={() => scrollToSection('org')} accessibilityLabel={`Organiser: ${organiser.name}. Show organiser`} style={styles.by}>
              <AppText variant="body" color="inkMuted">
                By
              </AppText>
              <AppText variant="body" weight="semibold">
                {organiser.name}
              </AppText>
              <Icon name="verified" size={size.iconSm + 2} color="accent" />
              <Icon name="chevronRight" size={size.iconSm} color="inkMuted" />
            </Tap>
            <View style={styles.facts}>
              <TileRow
                icon="calendar"
                title={info.dateLine}
                sub={info.timeLine}
                tile={size.touch}
                iconColor={colors.ink}
                right={
                  <Tap
                    onPress={() => setSheet(calName ? 'calRemove' : 'cal')}
                    accessibilityState={{ selected: !!calName }}
                    accessibilityLabel={calName ? 'Added to calendar' : 'Add to calendar'}
                    style={[styles.calBtn, calName ? styles.calOn : null]}
                  >
                    <Icon name={calName ? 'check' : 'plus'} size={size.icon} color={calName ? 'success' : 'ink'} />
                  </Tap>
                }
              />
              <TileRow
                icon="pin"
                title={info.venue}
                sub={info.placeLine}
                tile={size.touch}
                iconColor={colors.ink}
                last
                chevron={false}
                accessibilityLabel="Show location on map"
                onPress={() => scrollToSection('loc')}
                right={
                  <View style={styles.mapLink}>
                    <AppText variant="body" weight="semibold" color="link">
                      Map
                    </AppText>
                    <Icon name="chevronRight" size={size.iconSm + 2} color="link" />
                  </View>
                }
              />
            </View>

            {presale && info.saleAt ? (
              <View style={styles.presale}>
                <View style={styles.circle}>
                  <Icon name="clockCircle" size={size.icon} />
                </View>
                <View style={styles.flex}>
                  <AppText variant="rowTitle">{`Tickets on sale ${info.saleDate}`}</AppText>
                  <AppText variant="bodySm" color="inkSoft" lineHeight={19}>
                    The organiser has announced this event. Turn on a reminder and we’ll let you know the moment tickets go live.
                  </AppText>
                  <View style={styles.countdown}>
                    {countdown(info.saleAt).map((c) => (
                      <View key={c.u} style={styles.cd}>
                        <AppText variant="cardTitle" lineHeight={22}>
                          {c.n}
                        </AppText>
                        <AppText variant="caption" color="inkMuted">
                          {c.u}
                        </AppText>
                      </View>
                    ))}
                  </View>
                </View>
              </View>
            ) : null}
          </View>

          {deals.length ? (
            <Tap onPress={() => pickTab('Deals')} accessibilityLabel="See deals" style={styles.teaser}>
              <View style={styles.teaserIcon}>
                <Icon name="tag" size={15} color="accent" strokeWidth={2.1} />
              </View>
              <AppText variant="body" weight="semibold" numberOfLines={1} style={styles.flex}>
                {deals[0].title}
              </AppText>
              <AppText variant="bodySm" weight="semibold" color="link">
                {deals.length > 1 ? `+${deals.length - 1} more` : 'View'}
              </AppText>
              <Icon name="chevronRight" size={size.iconSm} color="link" />
            </Tap>
          ) : null}
        </View>

        <View onLayout={(e) => setPos('tabs', e)} style={styles.tabsWrap}>
          {tabBar}
        </View>

        <View onLayout={(e) => setPos('content', e)}>
          {tab === 'About' ? (
            <>
              <View style={styles.section}>
                <View style={styles.aboutText}>
                  <AppText variant="bodyLg" color="inkSoft" lineHeight={23} numberOfLines={about ? undefined : 2}>
                    {info.desc}
                  </AppText>
                  <Tap onPress={() => setAbout(!about)} style={styles.more}>
                    <AppText variant="body" weight="semibold" color="link">
                      {about ? 'Show less' : 'Read more'}
                    </AppText>
                  </Tap>
                </View>
                <View style={styles.block}>
                  <AppText variant="cardTitle">Good to know</AppText>
                  <InfoTable
                    rows={[
                      {
                        label: 'When',
                        value: (
                          <>
                            <AppText variant="body" weight="semibold" align="right">
                              {info.dateLine}
                            </AppText>
                            <AppText variant="body" color="inkMuted" align="right">
                              {info.timeLine}
                            </AppText>
                            <Tap onPress={() => setSheet(calName ? 'calRemove' : 'cal')}>
                              <AppText variant="body" weight="semibold" color="link">
                                {calName ? 'In your calendar' : 'Add to calendar'}
                              </AppText>
                            </Tap>
                          </>
                        ),
                      },
                      { label: 'Price', value: info.priceLabel },
                      { label: 'Ages', value: info.ages },
                      { label: 'Entry', value: info.entry },
                      { label: 'Refunds', value: info.refunds },
                    ]}
                  />
                </View>
              </View>

              <View onLayout={(e) => setPos('loc', e)} style={[styles.section, styles.divided]}>
                <AppText variant="cardTitle">Location</AppText>
                <View style={styles.card}>
                  <MapPreview height={168} />
                  <View style={styles.cardBody}>
                    <View style={styles.gap2}>
                      <AppText variant="rowTitle">{info.venue}</AppText>
                      <AppText variant="body" color="inkMuted">
                        {info.address}
                      </AppText>
                    </View>
                    <View style={styles.pair}>
                      <Button label="Directions" icon="directions" size="sm" flex onPress={directions} />
                      <Button label="Copy address" icon="copy" variant="outline" size="sm" flex onPress={copyAddress} />
                    </View>
                  </View>
                </View>
                <View style={styles.block}>
                  <AppText variant="cardTitle">Getting there</AppText>
                  <InfoTable
                    rows={[
                      { label: 'Parking', value: 'Free street parking after 6 pm' },
                      { label: 'Public transport', value: ev.id === 'a' ? 'Hamilton station, 2 min walk' : 'Bus stop, 3 min walk' },
                      { label: 'Accessibility', value: 'Step-free entry & accessible toilets' },
                    ]}
                  />
                </View>
              </View>

              <View onLayout={(e) => setPos('org', e)} style={[styles.section, styles.divided]}>
                <AppText variant="cardTitle">Organiser</AppText>
                <View style={[styles.card, styles.orgCard]}>
                  <View style={styles.orgHead}>
                    <Avatar initials={organiser.name.replace(/^The /, '').slice(0, 2).toUpperCase()} size={52} />
                    <View style={styles.flex}>
                      <AppText variant="rowTitleLg">{organiser.name}</AppText>
                      <AppText variant="bodySm" color="inkMuted">
                        {organiser.meta}
                      </AppText>
                    </View>
                  </View>
                  <AppText variant="body" color="inkSoft" lineHeight={21}>
                    {organiser.bio}
                  </AppText>
                  <View style={styles.pair}>
                    <Button label={follow ? 'Following' : 'Follow'} variant={follow ? 'ice' : 'primary'} size="sm" flex onPress={() => flag('following', organiser.name, !follow)} />
                    <Button label="Contact" variant="secondary" size="sm" flex onPress={() => setSheet('contact')} />
                  </View>
                </View>
                <View>
                  <AppText variant="cardTitle">More from this organiser</AppText>
                  {moreLike(ev).map((m) => (
                    <Tap key={m.id} onPress={() => router.push(`/event/${m.id}`)} style={styles.moreRow}>
                      <Artwork img={m.img} focusY={m.focusY} icon={groupIcon[m.group] ?? 'ticket'} iconSize={size.iconXl} radius={radius.x2} width={size.thumbLg} height={size.thumbLg} />
                      <View style={styles.flex}>
                        <AppText variant="rowTitleLg">{m.title}</AppText>
                        <AppText variant="bodySm" color="inkMuted">{`${fmtDay(m.start)} · ${m.place.split(', ')[0]}`}</AppText>
                      </View>
                    </Tap>
                  ))}
                </View>
              </View>
            </>
          ) : null}

          {tab === 'Deals' ? (
            <View style={[styles.section, styles.dealsGap]}>
              <View style={styles.dealsIntro}>
                <View style={styles.circle}>
                  <Icon name="tag" size={size.icon} color="accent" strokeWidth={2.1} />
                </View>
                <View style={styles.flex}>
                  <AppText variant="rowTitle">App-only deals</AppText>
                  <AppText variant="bodySm" color="inkSoft" lineHeight={19}>
                    {ext ? `Extra perks for WHA app users, on top of your ${info.partner} ticket.` : 'Deals from the organiser of this event. Claim one to get your QR code.'}
                  </AppText>
                </View>
              </View>
              {deals.map((d) => {
                const on = !!claimed[d.id];
                return (
                  <Coupon key={d.id} big={d.big} small={d.small}>
                    <AppText variant="eyebrow" tracking="label" color="accent">
                      {d.tag}
                    </AppText>
                    <AppText variant="rowTitle">{d.title}</AppText>
                    <AppText variant="bodySm" color="inkMuted">
                      {d.terms}
                    </AppText>
                    <View style={styles.dealFoot}>
                      <AppText variant="caption" color="inkMuted" style={styles.flex}>
                        {d.ends}
                        {d.left ? (
                          <AppText variant="caption" weight="semibold">
                            {` · ${d.left}`}
                          </AppText>
                        ) : null}
                      </AppText>
                      <Button label={on ? 'View code' : 'Claim'} variant={on ? 'secondary' : 'primary'} size="xs" accessibilityLabel={`${on ? 'View code for' : 'Claim'} ${d.title}`} onPress={() => claim(d)} />
                    </View>
                  </Coupon>
                );
              })}
              <AppText variant="caption" color="inkMuted" lineHeight={18}>
                Deals are set by each business. One claim per person, while stocks last. Terms are shown on each deal.
              </AppText>
            </View>
          ) : null}

          {tab === 'Support' ? (
            <View style={[styles.section, styles.supportGap]}>
              <AppText variant="cardTitle">Get help</AppText>
              <View>
                <TileRow icon="message" title="Contact the organiser" sub="Call or email about the event" onPress={() => setSheet('contact')} />
                <TileRow
                  icon="ticket"
                  title={ext ? 'Help with partner tickets' : reg ? 'Help with my registration' : 'Help with my tickets'}
                  sub={ext ? `Orders are handled by ${info.partner}` : 'Find, transfer or resend your QR'}
                  onPress={() => router.push('/help')}
                />
                <TileRow icon="refresh" title={reg ? 'Cancel registration' : 'Refunds and cancellations'} sub={info.refunds} onPress={() => setSheet('refund')} />
                <TileRow icon="flag" title="Report this event" sub="Let WHA know about a problem" last onPress={() => setSheet('report')} />
              </View>
            </View>
          ) : null}
        </View>
      </ScrollView>

      {pinned ? <View style={[styles.pinned, { top: barH }]}>{tabBar}</View> : null}
      <DetailTopBar title={ev.title} solid={solid} saveId={ev.id} />

      <StickyFooter caption={info.ctaTop} total={info.ctaMain} shadow>
        {presale ? (
          <Button label={reminder ? 'Reminder on' : 'Notify me'} icon={reminder ? 'check' : 'bell'} variant={reminder ? 'done' : 'primary'} size="md" elevated={!reminder} onPress={() => setSheet(reminder ? 'notifyOff' : 'notify')} />
        ) : (
          <Button
            label={reg ? 'Register' : 'Get tickets'}
            size="md"
            elevated
            onPress={() => (ext ? setSheet('leave') : router.push(reg ? `/register/${ev.id}` : `/tickets/${ev.id}`))}
          />
        )}
      </StickyFooter>

      <CalendarSheet
        visible={sheet === 'cal'}
        onClose={close}
        when={`${info.dateLine} · ${info.timeLine}`}
        onPick={(name) => {
          setCalendar(ev.id, name);
          close();
          toast(`Added to ${name}`, 'calendarCheck');
        }}
      />
      <ConfirmSheet
        visible={sheet === 'calRemove'}
        onClose={close}
        title="Remove from your calendar?"
        message={`We’ll remove this event from ${calName ?? 'your calendar'}. You can add it again anytime.`}
        cancelLabel="Keep it"
        confirmLabel="Remove"
        onConfirm={() => {
          setCalendar(ev.id, null);
          close();
        }}
      />
      <Sheet
        visible={sheet === 'notify'}
        onClose={close}
        title="Get notified when tickets go live"
        footer={
          <View style={styles.pair}>
            <Button label="Not now" variant="outline" size="md" flex onPress={close} />
            <Button
              label="Turn on reminder"
              size="md"
              flex
              onPress={() => {
                flag('reminders', ev.id, true);
                close();
                toast('Reminder on', 'bell');
              }}
            />
          </View>
        }
      >
        <AppText variant="body" color="inkMuted" lineHeight={21}>
          {`Tickets go on sale ${info.saleDate ?? 'soon'}. Popular events can sell out fast, so we’ll remind you right on time.`}
        </AppText>
        <View>
          <SwitchRow label="Push notification" sub="When tickets go on sale" value={notif.push} onChange={(v) => setNotif({ ...notif, push: v })} />
          <SwitchRow label="Email" sub={`To ${user.email}`} value={notif.email} onChange={(v) => setNotif({ ...notif, email: v })} />
          <SwitchRow label="1 hour before" sub="A heads-up so you’re ready" value={notif.early} onChange={(v) => setNotif({ ...notif, early: v })} />
        </View>
      </Sheet>
      <ConfirmSheet
        visible={sheet === 'notifyOff'}
        onClose={close}
        title="Turn off the reminder?"
        message={`You won’t hear from us when tickets go on sale ${info.saleDate ?? ''}.`}
        cancelLabel="Keep reminder"
        confirmLabel="Turn off"
        onConfirm={() => {
          flag('reminders', ev.id, false);
          close();
        }}
      />
      <ContactSheet
        visible={sheet === 'contact'}
        onClose={close}
        avatar
        name={organiser.name}
        phone={organiser.phone}
        email={organiser.email}
        subject={`Question about ${ev.title}`}
        note="For orders, tickets or payments, use Help with my tickets instead so we can see your booking."
      />
      {mode === 'paid' || presale ? (
        <ReasonSheet
          visible={sheet === 'refund'}
          onClose={close}
          title="Refunds and cancellations"
          policy={info.policy}
          question="Why are you requesting a refund?"
          reasons={REFUND_REASONS}
          placeholder="Anything else we should know? (optional)"
          submitLabel="Request refund"
          cancelLabel="Not now"
          doneTitle="Refund requested"
          doneMessage="We’ve sent your request to the organiser. You’ll hear back within 3 business days, and approved refunds go back to your original payment method."
        />
      ) : (
        <Sheet
          visible={sheet === 'refund'}
          onClose={() => {
            close();
            setCancelled(false);
          }}
          title={cancelled ? undefined : reg ? 'Cancel registration' : 'Refunds and cancellations'}
          footer={
            cancelled ? (
              <Button
                label="Done"
                size="md"
                block
                onPress={() => {
                  close();
                  setCancelled(false);
                }}
              />
            ) : reg ? (
              <Button label="Cancel my registration" size="md" block onPress={() => setCancelled(true)} />
            ) : (
              <Button label={`Go to ${info.partner}`} trailingIcon="external" size="md" block onPress={close} />
            )
          }
        >
          {cancelled ? (
            <SuccessNote title="Registration cancelled" message="Your spot has been released. We’ve emailed you a confirmation." />
          ) : (
            <>
              <PolicyBox text={info.policy} />
              <AppText variant="bodyLg" color="inkSoft">
                {reg ? 'Can’t make it? Cancel so someone else can take your spot.' : `Your order was made on ${info.partner}, so refunds are handled there.`}
              </AppText>
            </>
          )}
        </Sheet>
      )}
      <ReportSheet visible={sheet === 'report'} onClose={close} subject="event" />
      <DealSheet
        visible={sheet === 'deal'}
        onClose={close}
        deal={deal?.d}
        again={deal?.again}
        how={ext ? `Show this QR with your ${info.partner} ticket on the night.` : presale ? 'Enter this code in Promo code when tickets go on sale.' : 'Enter this code in Promo code when you pay for your tickets.'}
        scan="The organiser scans this QR to redeem it."
        cta={dealCta}
      />
      <ConfirmSheet
        visible={sheet === 'leave'}
        onClose={close}
        title={`You’re heading to ${info.partner}`}
        message={`Tickets for this event are sold by our partner. Payment, refunds and ticket delivery are handled on their site.`}
        cancelLabel="Stay on WHA"
        confirmLabel={`Continue to ${info.partner}`}
        onConfirm={close}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, minWidth: 0, gap: spacing.xxs },
  gap2: { gap: spacing.xxs },
  scroll: { paddingBottom: spacing.x6 },
  head: { paddingTop: spacing.x4, paddingHorizontal: gutter, paddingBottom: spacing.xs, gap: spacing.md },
  by: { alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  facts: { marginTop: spacing.ml, borderTopWidth: size.hairline, borderTopColor: colors.hairline },
  calBtn: { width: size.chip, height: size.chip, borderRadius: size.chip / 2, borderWidth: 1.5, borderColor: colors.border, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' },
  calOn: { backgroundColor: colors.successSoft, borderColor: colors.successSoft },
  mapLink: { flexDirection: 'row', alignItems: 'center', gap: spacing.xxs },
  presale: { marginTop: spacing.sm, backgroundColor: colors.surfaceSelected, borderRadius: radius.x4, paddingVertical: spacing.xl, paddingHorizontal: spacing.x2, flexDirection: 'row', alignItems: 'flex-start', gap: spacing.lg },
  circle: { width: size.chipMd, height: size.chipMd, borderRadius: size.chipMd / 2, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' },
  countdown: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.sm },
  cd: { minWidth: size.input, backgroundColor: colors.surface, borderRadius: radius.lg, paddingVertical: spacing.sm, paddingHorizontal: spacing.md, alignItems: 'center' },
  teaser: { marginTop: spacing.xl, marginHorizontal: gutter, height: size.buttonMd, borderRadius: radius.x2, backgroundColor: colors.surfaceSelected, paddingHorizontal: spacing.xl, flexDirection: 'row', alignItems: 'center', gap: spacing.ml },
  teaserIcon: { width: size.chipXs, height: size.chipXs, borderRadius: size.chipXs / 2, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' },
  tabsWrap: { marginTop: spacing.lg },
  tabs: { paddingHorizontal: gutter, gap: 17, borderBottomWidth: size.hairline, borderBottomColor: colors.border, backgroundColor: colors.surface },
  pinned: { position: 'absolute', left: 0, right: 0, zIndex: 2 },
  section: { paddingTop: spacing.x3, paddingHorizontal: gutter, paddingBottom: spacing.x8, gap: spacing.x4 },
  divided: { borderTopWidth: spacing.md, borderTopColor: colors.surfaceSoft, paddingTop: spacing.x5, gap: spacing.xl },
  aboutText: { gap: spacing.md },
  more: { alignSelf: 'flex-start', minHeight: size.chipMd, justifyContent: 'center' },
  block: { gap: spacing.ml },
  card: { borderWidth: size.hairline, borderColor: colors.hairline, borderRadius: radius.x4, overflow: 'hidden', backgroundColor: colors.surface },
  cardBody: { paddingTop: spacing.xl, paddingHorizontal: spacing.x2, paddingBottom: spacing.x2, gap: spacing.lg },
  pair: { flexDirection: 'row', gap: spacing.ml },
  orgCard: { padding: spacing.x2, gap: spacing.xl },
  orgHead: { flexDirection: 'row', alignItems: 'center', gap: spacing.lg },
  moreRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.xl, paddingVertical: spacing.xl, borderBottomWidth: size.hairline, borderBottomColor: colors.hairline },
  dealsGap: { gap: spacing.lg },
  dealsIntro: { backgroundColor: colors.surfaceSelected, borderRadius: radius.x4, padding: spacing.x2, flexDirection: 'row', alignItems: 'flex-start', gap: spacing.lg },
  dealFoot: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.md, marginTop: spacing.md },
  supportGap: { gap: spacing.xs },
});
