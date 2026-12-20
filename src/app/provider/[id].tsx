import { useEffect, useState } from 'react';
import { Linking, Modal, ScrollView, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import * as Clipboard from 'expo-clipboard';
import { LinearGradient } from 'expo-linear-gradient';
import { accountKeys, useMyDeals } from '@/api/hooks/useAccount';
import { useApiMutation } from '@/api/hooks/useApiMutation';
import { businessKeys, useBusiness } from '@/api/hooks/useBusiness';
import { accountApi } from '@/api/services/account';
import { businessApi } from '@/api/services/businesses';
import { asSource, track } from '@/api/services/track';
import type { ImageSource } from '@/assets/images';
import { Artwork } from '@/components/common/Artwork';
import { DealList, DealsTeaser } from '@/components/common/Deals';
import { DetailTopBar } from '@/components/common/DetailTopBar';
import { ExpandableText } from '@/components/common/ExpandableText';
import { EmptyNote, LoadScreen } from '@/components/common/LoadState';
import { ContactSheet, DealSheet, ReportSheet } from '@/components/common/DetailSheets';
import { MapPreview } from '@/components/common/MapPreview';
import { StarRating } from '@/components/common/StarRating';
import { TileRow } from '@/components/common/TileRow';
import { AppImage, AppText, Avatar, Button, Chip, ConfirmSheet, Icon, IconButton, Screen, Sheet, StickyFooter, Tap, UnderlineTabs, useBottomInset, useToast, useTopInset } from '@/components/ui';
import { businessPlace, type ProviderView } from '@/data/business';
import { DAY_NAMES, menuItems } from '@/data/providers';
import type { Deal } from '@/data/promos';
import { openMaps } from '@/lib/links';
import { useMapPoint } from '@/lib/useMapPoint';
import { useStickyTabs } from '@/lib/useStickyTabs';
import { useApp } from '@/store/AppStore';
import { useAuth } from '@/store/AuthStore';
import { alpha, colors, gutter, radius, shadows, size, spacing } from '@/theme';

type Tab = 'Services' | 'Portfolio' | 'Deals' | 'About' | 'Team' | 'Reviews';
type SheetKey = 'contact' | 'policy' | 'report' | 'deal' | 'leave' | 'delReview';

const HERO = size.hero;
const SOLID_AT = 190;
const TABS_H = size.buttonMd;
const TEAM_AVATAR = 76;
const PORTFOLIO_ROW = 104;
/** Today's row in the Monday-first hours list. */
const todayRow = () => (new Date().getDay() + 6) % 7;

/** Business profile for every provider template: services, deals, portfolio, team, reviews and about (TeamProvider). */
export default function ProviderDetail() {
  const params = useLocalSearchParams<{ id: string; tab?: Tab; from?: string }>();
  const q = useBusiness(params.id);
  const bizId = q.data?.id;
  const from = asSource(params.from);
  useEffect(() => {
    if (bizId) track(bizId, 'view', from);
  }, [bizId, from]);
  if (!q.data) return <LoadScreen skeleton="detail" query={q} />;
  return <ProviderBody p={q.data} initialTab={params.tab} />;
}

function ProviderBody({ p, initialTab }: { p: ProviderView; initialTab?: Tab }) {
  const { startBooking, signedIn } = useApp();
  const { user: me } = useAuth();
  const toast = useToast();
  const myDeals = useMyDeals();
  const claimed = Object.fromEntries((myDeals.data?.items ?? []).map((d) => [d.deal_id, true]));
  const TODAY = todayRow();
  const barH = useTopInset(spacing.xs) + size.touch + spacing.ml;
  const footPad = useBottomInset(spacing.md);
  const { scroll, solid, pinned, onScroll, setPos, keepTabs, scrollToSection } = useStickyTabs(barH, SOLID_AT);

  const gallery = p.gallery ?? [];
  const all = menuItems(p);
  const bookable = !p.listed;
  const [tab, setTab] = useState<Tab>(initialTab ?? 'Services');
  const [cat, setCat] = useState('All');
  const [pcat, setPcat] = useState('All');
  const [sel, setSel] = useState<string[]>(p.sel);
  const [sheet, setSheet] = useState<SheetKey | null>(null);
  const [deal, setDeal] = useState<{ d: Deal; again: boolean } | null>(null);
  const [view, setView] = useState<number | null>(null);
  const close = () => setSheet(null);

  const mine = me ? p.reviewList.find((r) => r.userId === me.id) : undefined;
  const others = p.reviewList.filter((r) => r !== mine);
  const delReview = useApiMutation((id: string) => businessApi.deleteReview(id), { success: 'Review deleted', invalidate: [businessKeys.all] });

  const tabs = (['Services', ...(gallery.length ? ['Portfolio'] : []), 'Deals', 'About', 'Team', 'Reviews'] as Tab[])
    .filter((t) => t !== 'Deals' || p.deals.length)
    .map((t) => ({ key: t, label: t, badge: t === 'Deals' ? p.deals.length : undefined }));
  const pickTab = (t: Tab) => {
    setTab(t);
    keepTabs();
  };
  const goHours = () => {
    setTab('About');
    setTimeout(() => scrollToSection('hours', TABS_H), 60);
  };

  // One service per booking.
  const chosen = all.filter((x) => sel.includes(x.id));
  const group = chosen.some((x) => x.group);
  const total = chosen.reduce((a, x) => a + x.price, 0);
  const toggle = (id: string) => setSel(sel.includes(id) ? [] : [id]);

  const claimDeal = useApiMutation((d: Deal) => accountApi.claimDeal(d.id), {
    invalidate: [accountKeys.deals()],
    onSuccess: (r, d) => {
      setDeal({ d: { ...d, code: r.deal.code || d.code }, again: r.already_claimed });
      setSheet('deal');
    },
  });
  const claim = (d: Deal) => {
    if (!signedIn) return router.push('/auth');
    claimDeal.mutate(d);
  };
  const venue = p.mode === 'venue';
  const point = useMapPoint(p.coords?.lat, p.coords?.lng, venue ? p.place.sub : null);
  const directions = () => {
    track(p.id, 'directions');
    openMaps(p.place.sub);
  };
  const copyAddress = async () => {
    await Clipboard.setStringAsync(p.place.sub);
    toast('Address copied', 'copy');
  };
  const cont = () => {
    track(p.id, 'book_tap');
    startBooking(p.id, sel[0]);
    router.push('/book/pro');
  };
  const bookShot = (i: number) => {
    setView(null);
    setTab('Services');
    setCat('All');
    if (gallery[i].svc) setSel([gallery[i].svc]);
    scroll.current?.scrollTo({ y: 0, animated: true });
  };

  const tabBar = <UnderlineTabs items={tabs} value={tab} onChange={pickTab} height={TABS_H} style={styles.tabs} />;
  const shot = view !== null ? gallery[view] : null;
  const shotSvc = shot ? all.find((x) => x.id === shot.svc) : undefined;
  const portfolio = [0, 1, 2].map((i) => gallery[i]);
  const pcats = ['All', ...new Set(gallery.map((g) => g.tag))];

  return (
    <Screen statusBar={solid ? 'dark' : 'light'}>
      <ScrollView ref={scroll} onScroll={onScroll} scrollEventThrottle={16} showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
        <Artwork img={p.img} focusY={p.focusY} icon="building" radius={0} height={HERO} iconSize={56}>
          <LinearGradient colors={[alpha.scrimSoft, alpha.navy0]} locations={[0, 0.3]} style={StyleSheet.absoluteFill} pointerEvents="none" />
        </Artwork>

        <View style={styles.head}>
          <View style={styles.nameRow}>
            <AppText variant="hero" size="title" lineHeight={32} style={styles.shrink}>
              {p.name}
            </AppText>
            <Icon name="verified" size={size.iconLg} color="accent" />
          </View>
          <AppText variant="body" color="inkMuted">
            {p.meta}
          </AppText>
          <View style={styles.facts}>
            <Tap onPress={() => pickTab('Reviews')} accessibilityLabel={`Rating ${p.rating} from ${p.reviews} reviews. Show reviews`} style={styles.fact}>
              <Icon name="starFilled" size={size.iconSm + 2} color={colors.wattle} fill={colors.wattle} />
              <AppText variant="body" weight="bold">
                {p.rating}
              </AppText>
              <AppText variant="body" weight="semibold" color="link">{`(${p.reviews} reviews)`}</AppText>
            </Tap>
            <View style={styles.sep} />
            <Tap onPress={goHours} accessibilityLabel="Show opening hours" style={styles.fact}>
              <AppText variant="body" weight="bold" color={p.open.now ? 'success' : 'ink'}>
                {p.open.now ? 'Open' : 'Closed'}
              </AppText>
              <AppText variant="body" color="inkMuted">{`· ${p.open.next}`}</AppText>
              <Icon name="chevronRight" size={size.iconSm} color="inkMuted" />
            </Tap>
          </View>
        </View>

        <DealsTeaser deals={p.deals} onPress={() => pickTab('Deals')} style={styles.teaser} />

        <View onLayout={(e) => setPos('tabs', e)} style={styles.tabsWrap}>
          {tabBar}
        </View>

        <View onLayout={(e) => setPos('content', e)}>
          {tab === 'Services' ? (
            <View style={styles.services}>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.bleed} contentContainerStyle={styles.chips}>
                {['All', ...p.groups.map((g) => g.title)].map((c) => (
                  <Chip key={c} label={c} tone="medium" selected={cat === c} onPress={() => setCat(c)} />
                ))}
              </ScrollView>
              {p.groups
                .filter((g) => cat === 'All' || g.title === cat)
                .map((g) => (
                  <View key={g.title}>
                    <AppText variant="cardTitle" style={styles.groupTitle}>
                      {g.title}
                    </AppText>
                    {g.items.map((x) => {
                      const on = sel.includes(x.id);
                      return (
                        <View key={x.id} style={styles.svc}>
                          <View style={styles.flex}>
                            <AppText variant="rowTitleLg">{x.name}</AppText>
                            <AppText variant="bodySm" color="inkMuted">
                              {x.dur}
                            </AppText>
                            {x.desc ? (
                              <ExpandableText variant="bodySm" color="inkMuted">
                                {x.desc}
                              </ExpandableText>
                            ) : null}
                            <AppText variant="rowTitle" style={styles.price}>{`${x.from ? 'From A$' : 'A$'}${x.price}${x.group ? ' / class' : ''}`}</AppText>
                          </View>
                          {bookable ? (
                            <Tap accessibilityState={{ selected: on }} accessibilityLabel={`${on ? 'Remove' : 'Add'} ${x.name}`} onPress={() => toggle(x.id)} style={[styles.add, on && styles.addOn]}>
                              <Icon name={on ? 'check' : 'plus'} size={size.icon} color={on ? 'onPrimary' : 'ink'} strokeWidth={2.4} />
                            </Tap>
                          ) : null}
                        </View>
                      );
                    })}
                  </View>
                ))}
              {p.groups.length ? null : <EmptyNote icon="calendar" title="No services to book yet" body={`${p.name} hasn’t added services to book in the app.`} />}
            </View>
          ) : null}

          {tab === 'Deals' ? (
            <View style={styles.section}>
              <DealList
                intro={
                  p.listed
                    ? `Claim a deal to get your QR code, then show it at ${p.name} or use the code on their website.`
                    : 'Claim a deal to get your code. Enter it as a promo code when you pay in the app, or show the QR in store.'
                }
                deals={p.deals}
                claimed={claimed}
                onClaim={claim}
              />
            </View>
          ) : null}

          {tab === 'Portfolio' ? (
            <View style={[styles.section, styles.gapLg]}>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.bleed} contentContainerStyle={styles.chips}>
                {pcats.map((c) => (
                  <Chip key={c} label={c} tone="medium" selected={pcat === c} onPress={() => setPcat(c)} />
                ))}
              </ScrollView>
              <View style={styles.grid}>
                {gallery.map((g, i) =>
                  pcat === 'All' || g.tag === pcat ? (
                    <Tap key={g.title} accessibilityLabel={`Open photo: ${g.title}`} onPress={() => setView(i)} style={styles.tile}>
                      <AppImage source={g.img} />
                      <View style={styles.tileTag}>
                        <AppText variant="caption" weight="semibold">
                          {g.tag}
                        </AppText>
                      </View>
                    </Tap>
                  ) : null,
                )}
              </View>
              <View style={styles.includes}>
                <AppText variant="eyebrow" tracking="label" color="link">
                  Every booking includes
                </AppText>
                {(p.includes ?? []).map((inc) => (
                  <View key={inc} style={styles.incRow}>
                    <Icon name="check" size={size.iconSm + 2} color="accent" strokeWidth={2.6} />
                    <AppText variant="body">{inc}</AppText>
                  </View>
                ))}
              </View>
            </View>
          ) : null}

          {tab === 'Team' ? (
            <View style={[styles.section, styles.team]}>
              {p.team.map((m, i) => (
                <View key={`${m.name}${i}`} style={styles.member}>
                  <Avatar initials={m.init} size={TEAM_AVATAR} />
                  <AppText variant="body" weight="semibold" align="center">
                    {m.name}
                  </AppText>
                  <AppText variant="caption" color="inkMuted" align="center">
                    {m.role}
                  </AppText>
                </View>
              ))}
            </View>
          ) : null}

          {tab === 'Reviews' ? (
            <View style={[styles.section, styles.gapXl]}>
              <View style={styles.bigRating}>
                <AppText variant="hero" size="display" lineHeight={40}>
                  {p.rating}
                </AppText>
                <View style={styles.gap2}>
                  <StarRating value={Math.round(Number(p.rating) || 0)} size={size.iconSm} />
                  <AppText variant="bodySm" color="inkMuted">{`${p.reviews} ${p.reviews === 1 ? 'review' : 'reviews'}`}</AppText>
                </View>
              </View>
              {mine ? (
                <View style={styles.mine}>
                  <View style={styles.mineHead}>
                    <AppText variant="eyebrow" tracking="label" color="link">
                      Your review
                    </AppText>
                    <View style={styles.mineActions}>
                      <Tap onPress={() => router.push({ pathname: '/write-review', params: { business: p.id, review: mine.id } })}>
                        <AppText variant="bodySm" weight="semibold" color="link">
                          Edit
                        </AppText>
                      </Tap>
                      <Tap onPress={() => setSheet('delReview')}>
                        <AppText variant="bodySm" weight="semibold">
                          Delete
                        </AppText>
                      </Tap>
                    </View>
                  </View>
                  <StarRating value={mine.rating} size={size.iconSm} />
                  {mine.text ? (
                    <AppText variant="body" color="inkSoft" lineHeight={21}>
                      {mine.text}
                    </AppText>
                  ) : null}
                  <ReviewBy by={mine.by} />
                </View>
              ) : null}
              {others.map((r) => (
                <View key={r.id} style={styles.reviewCard}>
                  <StarRating value={r.rating} size={size.iconSm} />
                  <AppText variant="body" color="inkSoft" lineHeight={21}>
                    {r.text}
                  </AppText>
                  <ReviewBy by={r.by} />
                  {r.reply ? (
                    <AppText variant="bodySm" color="inkMuted" lineHeight={19}>
                      {`Reply from ${p.name}: ${r.reply}`}
                    </AppText>
                  ) : null}
                </View>
              ))}
              {p.reviewList.length ? null : <EmptyNote icon="star" title="No reviews yet" body="Reviews come from people who’ve booked here." />}
            </View>
          ) : null}

          {tab === 'About' ? (
            <>
              <View style={[styles.section, styles.gapXl]}>
                <AppText variant="cardTitle">About</AppText>
                {p.about ? (
                  <AppText variant="bodyLg" color="inkSoft" lineHeight={23}>
                    {p.about}
                  </AppText>
                ) : null}
                <View style={styles.portfolio}>
                  <View style={styles.between}>
                    <AppText variant="cardTitle">Portfolio</AppText>
                    <AppText variant="bodySm" color="inkMuted">{gallery.length === 1 ? '1 photo' : `${gallery.length} photos`}</AppText>
                  </View>
                  <View style={styles.mosaic}>
                    <PortfolioTile shot={portfolio[0]} fallback={p.img} focusY={p.focusY} label="Portfolio photo 1" style={styles.mosaicBig} onPress={() => gallery.length && setView(0)} />
                    <View style={styles.mosaicCol}>
                      <PortfolioTile shot={portfolio[1]} fallback={p.img} focusY={30} label="Portfolio photo 2" style={styles.flexTile} onPress={() => gallery.length && setView(1)} />
                      <PortfolioTile
                        shot={portfolio[2]}
                        fallback={p.img}
                        focusY={70}
                        label="Portfolio photo 3"
                        more={gallery.length > 3 ? gallery.length - 2 : undefined}
                        style={styles.flexTile}
                        onPress={() => {
                          if (!gallery.length) return;
                          setPcat('All');
                          pickTab('Portfolio');
                        }}
                      />
                    </View>
                  </View>
                </View>
                <View style={styles.policyCard}>
                  <AppText variant="body" color="inkMuted">
                    Cancellation
                  </AppText>
                  <AppText variant="body" weight="semibold" style={styles.shrink} align="right">
                    {p.policy.replace(/ cancellation/, '')}
                  </AppText>
                </View>
              </View>

              <View style={[styles.location, styles.gapXl]}>
                <AppText variant="cardTitle">Location</AppText>
                <View style={styles.mode}>
                  <View style={styles.modeIcon}>
                    <Icon name={p.mode === 'venue' ? 'building' : 'home'} size={size.iconMd} />
                  </View>
                  <View style={styles.flex}>
                    <AppText variant="rowTitle">{p.mode === 'venue' ? 'You visit the business' : 'They come to you'}</AppText>
                    <AppText variant="bodySm" color="inkSoft" lineHeight={19}>
                      {p.mode === 'venue'
                        ? `Appointments are held at ${p.place.title}. You’ll get the address and directions in your booking.`
                        : 'Services happen at your home or chosen venue. You’ll add the address when you book.'}
                    </AppText>
                  </View>
                </View>
                <View style={styles.card}>
                  <MapPreview height={168} pin={venue} center={point} onPress={venue ? directions : undefined} accessibilityLabel={`Directions to ${p.name}`}>
                    {p.mode === 'mobile' ? (
                      <View style={styles.radiusWrap} pointerEvents="none">
                        <View style={styles.radius} />
                        <View style={styles.radiusDot} />
                      </View>
                    ) : null}
                  </MapPreview>
                  <View style={styles.cardBody}>
                    <View style={styles.gap2}>
                      <AppText variant="rowTitle">{p.place.title}</AppText>
                      <AppText variant="body" color="inkMuted">
                        {p.place.sub}
                      </AppText>
                    </View>
                    {p.mode === 'venue' ? (
                      <View style={styles.pair}>
                        <Button label="Directions" icon="directions" size="sm" flex onPress={directions} />
                        <Button label="Copy address" icon="copy" variant="outline" size="sm" flex onPress={copyAddress} />
                      </View>
                    ) : (
                      <>
                        <View style={styles.tags}>
                          {p.suburbs.map((s) => (
                            <View key={s} style={styles.suburb}>
                              <AppText variant="bodySm" weight="medium">
                                {s}
                              </AppText>
                            </View>
                          ))}
                        </View>
                        <AppText variant="bodySm" color="inkMuted">
                          {p.travel}
                        </AppText>
                      </>
                    )}
                  </View>
                </View>
                <View onLayout={(e) => setPos('hours', e)} style={styles.gapMl}>
                  <AppText variant="cardTitle">Opening hours</AppText>
                  <View style={styles.hours}>
                    {DAY_NAMES.map((day, k) => {
                      const time = p.hours[k] ?? '';
                      const shut = /closed/i.test(time);
                      const today = k === TODAY;
                      const dot = shut ? colors.borderStrong : today && !p.open.now ? colors.ink : colors.success;
                      return (
                        <View key={day} style={[styles.hourRow, k < 6 && styles.hourLine, today && styles.hourToday]}>
                          <View style={styles.hourDay}>
                            <View style={[styles.hourDot, { backgroundColor: dot }]} />
                            <AppText variant="body" weight={today ? 'bold' : 'regular'} color={today ? 'ink' : shut ? 'inkMuted' : 'inkSoft'}>
                              {day}
                            </AppText>
                            {today ? (
                              <View style={[styles.nowTag, p.open.now ? styles.nowOpen : styles.nowShut]}>
                                <AppText variant="caption" weight="bold" color={p.open.now ? 'successStrong' : 'ink'}>
                                  {p.open.now ? 'Open now' : 'Closed now'}
                                </AppText>
                              </View>
                            ) : null}
                          </View>
                          <AppText variant="body" weight={today ? 'bold' : 'regular'} color={today ? 'ink' : shut ? 'inkMuted' : 'inkSoft'}>
                            {time}
                          </AppText>
                        </View>
                      );
                    })}
                  </View>
                </View>
              </View>

              <View style={[styles.section, styles.gapXs]}>
                <AppText variant="cardTitle">Get help</AppText>
                <View>
                  {p.phone || p.email ? <TileRow icon="phone" title="Contact the business" sub="Call or email before you book" onPress={() => setSheet('contact')} /> : null}
                  {p.listed ? <TileRow icon="globe" title="Website" sub={p.website} onPress={() => setSheet('leave')} /> : null}
                  <TileRow icon="message" title="Help with a booking" sub="Changes, payments and refunds" onPress={() => router.push('/help')} />
                  <TileRow icon="refresh" title="Cancellation policy" sub={p.policy} onPress={() => setSheet('policy')} />
                  <TileRow icon="flag" title="Report this business" sub="Let WHA know about a problem" last onPress={() => setSheet('report')} />
                </View>
              </View>
            </>
          ) : null}
        </View>
      </ScrollView>

      {pinned ? <View style={[styles.pinned, { top: barH }]}>{tabBar}</View> : null}
      <DetailTopBar title={p.name} solid={solid} saveId={p.id} saveKind="service" place={businessPlace(p)} />

      {bookable ? (
        <StickyFooter
          summary={group ? `From A$${total}` : chosen.length ? `A$${total}` : 'No services added'}
          summarySub={group ? `Group class · ${chosen[0].name}` : chosen.length ? chosen[0].name : 'Tap + to pick a service'}
          shadow
        >
          {chosen.length ? <Button label="Continue" size="md" elevated onPress={cont} /> : <Button label="Add a service" size="md" disabled />}
        </StickyFooter>
      ) : (
        <View style={[styles.listedBar, { paddingBottom: footPad }]}>
          <IconButton icon="phone" tone="outline" size={size.buttonMd} iconSize={size.iconMd} accessibilityLabel={`Call ${p.name}`} onPress={() => (track(p.id, 'call'), Linking.openURL(`tel:${p.phone.replace(/\s/g, '')}`))} />
          <Button label="Book on their website" size="md" flex onPress={() => setSheet('leave')} />
        </View>
      )}

      <ContactSheet visible={sheet === 'contact'} onClose={close} name={p.name} phone={p.phone} email={p.email} subject={`Question for ${p.name}`} />
      <Sheet visible={sheet === 'policy'} onClose={close} title="Cancellation policy" footer={<Button label="Got it" size="md" block onPress={close} />}>
        <AppText variant="bodyLg" color="inkSoft" lineHeight={23}>
          {`${p.policy}. Each service sets its own terms, shown before you pay. If the business cancels, you get a full refund.`}
        </AppText>
      </Sheet>
      <ReportSheet visible={sheet === 'report'} onClose={close} subject="business" />
      <DealSheet
        visible={sheet === 'deal'}
        onClose={close}
        deal={deal?.d}
        again={deal?.again}
        how={p.listed ? `Show this QR at the counter, or use the code on ${p.website ?? 'their website'}.` : 'Enter this code in Promo code when you pay in the app, or show this QR in store.'}
        scan={`${p.name} scans this QR to redeem it.`}
        cta={{
          label: p.listed ? 'Book on their website' : 'Book with this deal',
          onPress: () => {
            if (p.listed) setSheet('leave');
            else {
              close();
              pickTab('Services');
            }
          },
        }}
      />
      <ConfirmSheet
        visible={sheet === 'leave'}
        onClose={close}
        title="You’re leaving WHA"
        message={`You’ll book and pay on ${p.name}’s own website, ${p.website}. WHA doesn’t handle this booking.`}
        cancelLabel="Stay on WHA"
        confirmLabel="Visit website"
        onConfirm={() => {
          close();
          if (p.website) {
            track(p.id, 'website');
            Linking.openURL(`https://${p.website}`);
          }
        }}
      />
      <ConfirmSheet
        visible={sheet === 'delReview'}
        onClose={close}
        title="Delete your review?"
        message="It will be removed from this page. You can write a new one later from Activity."
        cancelLabel="Keep it"
        confirmLabel="Delete review"
        onConfirm={() => {
          if (mine) delReview.mutate(mine.id);
          close();
        }}
      />

      <Modal visible={!!shot} animationType="fade" onRequestClose={() => setView(null)} statusBarTranslucent>
        {shot && view !== null ? <PhotoViewer index={view} shots={gallery} svcName={shotSvc?.name.toLowerCase() ?? ''} onClose={() => setView(null)} onPick={setView} onBook={() => bookShot(view)} /> : null}
      </Modal>
    </Screen>
  );
}

/** "Priya S. · … ✓ Verified booking" line under a review. */
function ReviewBy({ by }: { by: string }) {
  return (
    <View style={styles.by}>
      <AppText variant="caption" color="inkMuted">
        {by}
      </AppText>
      <View style={styles.verified}>
        <Icon name="check" size={12} color="success" strokeWidth={3} />
        <AppText variant="caption" weight="semibold" color="success">
          Verified booking
        </AppText>
      </View>
    </View>
  );
}

/** One tile of the About › Portfolio mosaic; falls back to crops of the cover photo. */
function PortfolioTile({
  shot,
  fallback,
  focusY,
  label,
  more,
  style,
  onPress,
}: {
  shot?: { img: ImageSource; title: string };
  fallback: ImageSource | null;
  focusY: number;
  label: string;
  more?: number;
  style: StyleProp<ViewStyle>;
  onPress: () => void;
}) {
  return (
    <Tap accessibilityLabel={shot?.title ?? label} onPress={onPress} style={[styles.mosaicTile, style]}>
      <AppImage source={shot?.img ?? fallback} focusY={shot ? 50 : focusY} />
      {more ? (
        <View style={styles.more}>
          <AppText variant="title" size="h4" color="onPrimary">{`+${more}`}</AppText>
        </View>
      ) : null}
    </Tap>
  );
}

/** Full-screen navy photo viewer with prev / next and "Book …". */
function PhotoViewer({
  index,
  shots,
  svcName,
  onClose,
  onPick,
  onBook,
}: {
  index: number;
  shots: { img: ImageSource; title: string; tag: string }[];
  svcName: string;
  onClose: () => void;
  onPick: (i: number) => void;
  onBook: () => void;
}) {
  const top = useTopInset(spacing.x6);
  const bottom = useBottomInset(spacing.x10);
  const g = shots[index];
  const n = shots.length;
  return (
    <View style={[styles.viewer, { paddingTop: top, paddingBottom: bottom }]} accessibilityViewIsModal>
      <View style={styles.viewerHead}>
        <View style={styles.flex}>
          <AppText variant="sectionTitle" color="onPrimary">
            {g.title}
          </AppText>
          <AppText variant="bodySm" color="inkOnDarkMuted">{`${index + 1} of ${n} · ${g.tag}`}</AppText>
        </View>
        <IconButton icon="close" tone="white" size={size.chipMd} iconSize={size.iconSm + 2} accessibilityLabel="Close" onPress={onClose} />
      </View>
      <View style={styles.viewerBody}>
        <View style={styles.viewerImg}>
          <AppImage source={g.img} />
        </View>
      </View>
      <View style={styles.dots}>
        {shots.map((s, i) => (
          <View key={s.title} style={[styles.dot, i === index && styles.dotOn]} />
        ))}
      </View>
      <View style={styles.viewerFoot}>
        <IconButton icon="chevronLeft" size={size.buttonMd} iconSize={size.icon} iconColor={colors.onPrimary} accessibilityLabel="Previous photo" onPress={() => onPick((index + n - 1) % n)} style={styles.viewerNav} />
        {svcName ? <Button label={`Book ${svcName}`} variant="light" size="md" flex onPress={onBook} /> : <View style={styles.flex} />}
        <IconButton icon="chevronRight" size={size.buttonMd} iconSize={size.icon} iconColor={colors.onPrimary} accessibilityLabel="Next photo" onPress={() => onPick((index + 1) % n)} style={styles.viewerNav} />
      </View>
    </View>
  );
}

const RADIUS = 150;
const RADIUS_DOT = 14;

const styles = StyleSheet.create({
  flex: { flex: 1, minWidth: 0, gap: 3 },
  shrink: { flexShrink: 1 },
  gap2: { gap: spacing.xxs },
  gapXs: { gap: spacing.xs },
  gapMl: { gap: spacing.ml },
  gapLg: { gap: spacing.lg },
  gapXl: { gap: spacing.xl },
  scroll: { paddingBottom: spacing.x6 },
  head: { paddingTop: spacing.x4, paddingHorizontal: gutter, paddingBottom: spacing.xs, gap: spacing.md },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  facts: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: spacing.ml },
  fact: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  sep: { width: spacing.xs, height: spacing.xs, borderRadius: spacing.xxs, backgroundColor: colors.borderStrong },
  teaser: { marginTop: spacing.xl },
  tabsWrap: { marginTop: spacing.lg },
  tabs: { paddingHorizontal: gutter, gap: spacing.x4, borderBottomWidth: size.hairline, borderBottomColor: colors.border, backgroundColor: colors.surface },
  pinned: { position: 'absolute', left: 0, right: 0, zIndex: 2 },
  section: { paddingTop: spacing.x3, paddingHorizontal: gutter, paddingBottom: spacing.x8 },
  services: { paddingTop: spacing.x2, paddingHorizontal: gutter, paddingBottom: spacing.x8 },
  bleed: { marginHorizontal: -gutter, flexGrow: 0 },
  chips: { paddingHorizontal: gutter, gap: spacing.md },
  groupTitle: { marginTop: spacing.x2 },
  svc: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.xl, paddingVertical: spacing.xl, borderBottomWidth: size.hairline, borderBottomColor: colors.hairline },
  price: { marginTop: spacing.xs },
  add: { width: size.chip, height: size.chip, borderRadius: size.chip / 2, borderWidth: size.border, borderColor: colors.borderStrong, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' },
  addOn: { backgroundColor: colors.primary, borderColor: colors.primary },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md },
  tile: { width: '48.5%', aspectRatio: 1, borderRadius: radius.x3, overflow: 'hidden', backgroundColor: colors.surfaceIce },
  tileTag: { position: 'absolute', left: spacing.md, bottom: spacing.md, height: spacing.x6, paddingHorizontal: 9, borderRadius: spacing.lg, backgroundColor: alpha.white92, justifyContent: 'center' },
  includes: { marginTop: spacing.xs, backgroundColor: colors.surfaceSelected, borderRadius: radius.x4, paddingVertical: spacing.xl, paddingHorizontal: spacing.x2, gap: spacing.ml },
  incRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.ml },
  team: { flexDirection: 'row', flexWrap: 'wrap', rowGap: spacing.x2, columnGap: spacing.ml },
  member: { width: '31%', alignItems: 'center', gap: spacing.sm },
  bigRating: { flexDirection: 'row', alignItems: 'center', gap: spacing.ml },
  mine: { backgroundColor: colors.surfaceSelected, borderRadius: radius.x4, padding: spacing.xl, gap: spacing.md },
  mineHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  mineActions: { flexDirection: 'row', gap: spacing.xl },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  tag: { height: spacing.x7, paddingHorizontal: spacing.ml, borderRadius: spacing.x7 / 2, backgroundColor: colors.surface, justifyContent: 'center' },
  reviewCard: { backgroundColor: colors.surface, borderWidth: size.hairline, borderColor: colors.hairline, borderRadius: radius.x4, padding: spacing.xl, gap: spacing.sm },
  by: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: spacing.md },
  verified: { flexDirection: 'row', alignItems: 'center', gap: 3 },
  portfolio: { gap: spacing.ml, marginTop: spacing.sm },
  between: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between' },
  mosaic: { flexDirection: 'row', gap: spacing.sm, height: PORTFOLIO_ROW * 2 + spacing.sm, borderRadius: radius.x4, overflow: 'hidden' },
  mosaicBig: { flex: 2 },
  mosaicCol: { flex: 1, gap: spacing.sm },
  flexTile: { flex: 1 },
  mosaicTile: { overflow: 'hidden', backgroundColor: colors.surfaceIce },
  more: { ...StyleSheet.absoluteFill, backgroundColor: alpha.navy55, alignItems: 'center', justifyContent: 'center' },
  policyCard: { backgroundColor: colors.surface, borderWidth: size.hairline, borderColor: colors.hairline, borderRadius: radius.x4, paddingVertical: spacing.lg + spacing.xs, paddingHorizontal: spacing.x2, flexDirection: 'row', justifyContent: 'space-between', gap: spacing.lg },
  location: { paddingHorizontal: gutter, paddingBottom: spacing.ml },
  mode: { backgroundColor: colors.surfaceSelected, borderRadius: radius.x4, paddingVertical: spacing.xl, paddingHorizontal: spacing.x2, flexDirection: 'row', alignItems: 'flex-start', gap: spacing.lg },
  modeIcon: { width: size.chipMd, height: size.chipMd, borderRadius: size.chipMd / 2, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' },
  card: { borderWidth: size.hairline, borderColor: colors.hairline, borderRadius: radius.x4, overflow: 'hidden', backgroundColor: colors.surface },
  cardBody: { paddingTop: spacing.xl, paddingHorizontal: spacing.x2, paddingBottom: spacing.x2, gap: spacing.lg },
  pair: { flexDirection: 'row', gap: spacing.ml },
  radiusWrap: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center' },
  radius: { position: 'absolute', width: RADIUS, height: RADIUS, borderRadius: RADIUS / 2, backgroundColor: alpha.blue14, borderWidth: 2, borderColor: alpha.blue55 },
  radiusDot: { width: RADIUS_DOT, height: RADIUS_DOT, borderRadius: RADIUS_DOT / 2, backgroundColor: colors.primary, borderWidth: 3, borderColor: colors.surface, ...shadows.chip },
  suburb: { height: size.chipSm, paddingHorizontal: spacing.lg, borderRadius: size.chipSm / 2, backgroundColor: colors.surfaceMuted, justifyContent: 'center' },
  hours: { borderRadius: radius.x4, paddingVertical: spacing.xs, paddingHorizontal: spacing.x2, backgroundColor: colors.surface, borderWidth: size.hairline, borderColor: colors.hairline, overflow: 'hidden' },
  hourRow: { minHeight: size.touch, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.ml },
  hourLine: { borderBottomWidth: size.hairline, borderBottomColor: colors.hairline },
  hourToday: { backgroundColor: colors.surfaceSoft, marginHorizontal: -spacing.x2, paddingHorizontal: spacing.x2 },
  hourDay: { flexDirection: 'row', alignItems: 'center', gap: spacing.ml },
  hourDot: { width: size.dot, height: size.dot, borderRadius: size.dot / 2 },
  nowTag: { height: spacing.x5, paddingHorizontal: spacing.md, borderRadius: spacing.x5 / 2, justifyContent: 'center' },
  nowOpen: { backgroundColor: colors.successSoft },
  nowShut: { backgroundColor: colors.surfaceSelected },
  listedBar: { paddingTop: spacing.lg, paddingHorizontal: gutter, flexDirection: 'row', alignItems: 'center', gap: spacing.ml, backgroundColor: colors.surface, borderTopWidth: size.hairline, borderTopColor: colors.border, ...shadows.sheet },
  viewer: { flex: 1, backgroundColor: colors.primary, paddingHorizontal: gutter, gap: spacing.x2 },
  viewerHead: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.lg },
  viewerBody: { flex: 1, minHeight: 0, justifyContent: 'center' },
  viewerImg: { width: '100%', aspectRatio: 1, borderRadius: radius.x5, overflow: 'hidden' },
  dots: { flexDirection: 'row', justifyContent: 'center', gap: spacing.sm },
  dot: { width: spacing.sm, height: spacing.sm, borderRadius: spacing.xs, backgroundColor: alpha.white35 },
  dotOn: { width: spacing.x3, backgroundColor: colors.surface },
  viewerFoot: { flexDirection: 'row', alignItems: 'center', gap: spacing.ml },
  viewerNav: { borderWidth: size.border, borderColor: alpha.white35 },
});
