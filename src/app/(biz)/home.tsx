import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { canManage, useBiz, useBizUpdate, useReport } from '@/api/hooks/useBiz';
import { useBusiness } from '@/api/hooks/useBusiness';
import { useBizCalendar } from '@/api/hooks/useBizBookings';
import { useBizReviews } from '@/api/hooks/useReviews';
import { Skeleton } from '@/components/common/Skeleton';
import { StarRating } from '@/components/common/StarRating';
import { AccountSheet } from '@/components/common/AccountSheet';
import { BizIdentity } from '@/components/common/BizIdentity';
import { ChoiceCard } from '@/components/common/ChoiceCard';
import { DateRangeFields } from '@/components/common/DateField';
import { NAV_CLEARANCE } from '@/components/navigation/FloatingNav';
import { AppText, Button, Card, Icon, IconButton, ProgressBar, Screen, SectionHeader, Sheet, Tap, useTopInset } from '@/components/ui';
import { BOOKING_TAG, HOME_ACTIONS, homeStats, pageTasks, periodText, reviewByline, pauseActive, pauseDraft, pauseOptions, pausePatch, pauseText } from '@/data/biz';
import type { BizPause } from '@/store/AppStore';
import { alpha, colors, gutter, radius, size, spacing } from '@/theme';

const TIME_COL = 56;

/** Business dashboard: this week's numbers, today's bookings, quick actions and setup (BizHome takes | listed | new). */
export default function BizHome() {
  const { mode, summary, business, checklist, tz, role } = useBiz();
  // Pausing, setup and the page preview of a new business are owner and admin tools (the server refuses staff).
  const manage = canManage(role);
  const top = useTopInset(spacing.x2);
  const [sw, setSw] = useState(false);
  const [pauseOpen, setPauseOpen] = useState(false);
  const [draft, setDraft] = useState<BizPause>(() => pauseDraft());
  const [options] = useState(() => pauseOptions());
  const save = useBizUpdate({ onSuccess: () => setPauseOpen(false) });

  const isNew = mode === 'new';
  const listed = mode === 'listed';
  const name = summary?.name ?? '';
  const nReq = checklist?.required_done ?? 0;
  const nAll = checklist?.required_total ?? 4;
  const inReview = business?.status === 'in_review';
  const paused = pauseActive(business?.pause) ? business.pause : null;
  const page = useBusiness(isNew ? undefined : summary?.id).data;
  const tasks = isNew ? [] : pageTasks(mode, business, page && { services: page.services.length, team: page.team.length, hours: page.hours, deals: page.deals.length });
  const week = useReport('Overview', '7d');
  const stats = homeStats(week.data?.kpis ?? []);
  const donePct = Math.round((tasks.filter((t) => t.done).length / Math.max(tasks.length, 1)) * 100);
  const cal = useBizCalendar(1, mode === 'takes');
  const today = (cal.data?.items ?? []).slice(0, 4);
  const latest = useBizReviews().data?.[0];
  const review = isNew ? null : latest;
  const isPaused = mode === 'takes' && !!paused;
  const model = isNew ? (inReview ? { label: 'In review', bg: colors.surfaceSelected } : { label: 'Not live yet', bg: colors.warningSoft }) : listed ? { label: 'List only', bg: colors.surfaceMuted } : null;

  return (
    <Screen background={colors.surfaceSoft}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: NAV_CLEARANCE }}>
        <View style={[styles.head, { paddingTop: top }]}>
          <View style={styles.headRow}>
            <BizIdentity name={name} img={summary?.image} eyebrow="Business account" onPress={() => setSw(true)} accessibilityLabel={`Switch account, current ${name}`} />
            <IconButton icon="bell" tone="muted" accessibilityLabel="Notifications" onPress={() => router.push('/notifications')} badge={<View style={styles.bellDot} />} />
          </View>
          <View style={styles.statusRow}>
            {model ? (
              <View style={[styles.pill, { backgroundColor: model.bg }]}>
                <AppText variant="caption" weight="semibold">
                  {model.label}
                </AppText>
              </View>
            ) : null}
            {mode === 'takes' ? (
              <Tap
                disabled={!manage}
                onPress={() => !paused && setPauseOpen(true)}
                accessibilityLabel={paused ? 'Bookings paused' : 'Taking bookings. Pause bookings'}
                style={[styles.pauseBtn, paused && styles.pauseBtnOn]}
              >
                <View style={[styles.dot, { backgroundColor: paused ? colors.warning : colors.success }]} />
                <AppText variant="caption" weight="semibold">
                  {paused ? 'Paused' : 'Taking bookings'}
                </AppText>
              </Tap>
            ) : null}
            <AppText variant="bodySm" color="inkMuted" numberOfLines={1} style={styles.shrink}>
              {isNew ? 'Only visible to you' : 'Live · verified'}
            </AppText>
            <Tap
              disabled={isNew && !manage}
              onPress={() => (!isNew && summary ? router.push({ pathname: '/provider/[id]', params: { id: summary.id } }) : router.push('/biz-setup'))}
              accessibilityLabel="View page"
              style={styles.viewPage}
            >
              <AppText variant="bodySm" weight="semibold" color="link">
                View page
              </AppText>
              <Icon name="chevronRight" size={size.iconSm} color="link" strokeWidth={2.2} />
            </Tap>
          </View>
        </View>

        <View style={styles.body}>
          {isPaused && paused ? (
            <View accessibilityRole="alert" style={styles.paused}>
              <Icon name="pause" size={size.iconLg} color="warningStrong" strokeWidth={2.2} />
              <View style={styles.flex}>
                <AppText variant="rowTitle" weight="bold">
                  Bookings paused
                </AppText>
                <AppText variant="bodySm" color="inkSoft">
                  {pauseText(paused, tz)}
                </AppText>
              </View>
              {manage ? <Button label="Resume" variant="outline" size="xs" loading={save.isPending} onPress={() => save.mutate({ pause: null })} /> : null}
            </View>
          ) : null}

          {isNew && manage ? (
            <Card tone="dark" gap={spacing.lg} radius={radius.x5} onPress={() => router.push('/biz-setup')}>
              <View style={styles.setupTop}>
                <View style={styles.setupIcon}>
                  <Icon name="checkSquare" size={size.iconMd} color="inkOnDark" strokeWidth={2} />
                </View>
                <View style={styles.flex}>
                  <AppText variant="cardTitle" color="inkOnDark">
                    {inReview ? 'Verification requested' : 'Complete setup to go live'}
                  </AppText>
                  <AppText variant="bodySm" color={alpha.white80} lineHeight={19}>
                    {inReview
                      ? 'We usually review within 24 hours. You can keep setting up while you wait.'
                      : 'Your business isn’t visible in the WHA marketplace yet. Finish the required steps and request verification.'}
                  </AppText>
                </View>
              </View>
              <ProgressBar value={nReq / nAll} track={alpha.white18} fill={colors.surface} />
              <View style={styles.between}>
                <AppText variant="bodySm" weight="semibold" color="inkOnDarkMuted" style={styles.setupCount}>{`${nReq} of ${nAll} required steps done`}</AppText>
                <View style={styles.setupCta}>
                  <AppText variant="body" weight="semibold">
                    {inReview ? 'View' : 'Complete setup'}
                  </AppText>
                </View>
              </View>
            </Card>
          ) : null}

          {stats.length ? (
            <View style={styles.section}>
              <SectionHeader title="Last 7 days" sub={week.data ? periodText(week.data) : undefined} />
              <View style={styles.grid}>
                {stats.map((st) => (
                  <Card key={st.label} gap={spacing.xs} padding={spacing.xl} onPress={() => router.push(st.href)} style={styles.stat}>
                    <View style={styles.statLabel}>
                      <Icon name={st.icon} size={size.iconSm + 1} color="inkMuted" strokeWidth={2.2} />
                      <AppText variant="bodySm" color="inkMuted">
                        {st.label}
                      </AppText>
                    </View>
                    <AppText variant="title" size="h2" lineHeight={28}>
                      {st.value}
                    </AppText>
                    <AppText variant="caption" weight="semibold" color={st.up ? 'success' : 'inkMuted'}>
                      {st.trend}
                    </AppText>
                  </Card>
                ))}
              </View>
            </View>
          ) : null}

          {mode === 'takes' ? (
            <View style={styles.section}>
              <SectionHeader title={`Today · ${cal.data?.days[0]?.booked ?? 0} bookings`} action="See all" onAction={() => router.navigate('/bookings')} />
              <Card padding={spacing.none} style={styles.listCard}>
                {today.map((b, i) => {
                  const tag = BOOKING_TAG[b.tag];
                  const [t, ampm] = b.time_text.split(' ');
                  return (
                    <Tap
                      key={b.id}
                      onPress={() => router.navigate({ pathname: '/bookings', params: { open: b.id } })}
                      accessibilityLabel={`${b.time_text}, ${b.customer.name}, ${b.service.name}, ${tag.label}`}
                      style={[styles.bkRow, i < today.length - 1 && styles.rule]}
                    >
                      <View style={styles.timeCol}>
                        <AppText variant="rowTitle" weight="bold">
                          {t}
                        </AppText>
                        <AppText variant="caption" color="inkMuted">
                          {ampm}
                        </AppText>
                      </View>
                      <View style={styles.flex}>
                        <AppText variant="rowTitle">{b.customer.name}</AppText>
                        <AppText variant="bodySm" color="inkMuted" numberOfLines={1}>{[b.service.name, b.team_member?.name].filter(Boolean).join(' · ')}</AppText>
                      </View>
                      <View style={[styles.pill, { backgroundColor: tag.bg }]}>
                        <AppText variant="caption" weight="semibold" color={tag.fg}>
                          {tag.label}
                        </AppText>
                      </View>
                    </Tap>
                  );
                })}
                {today.length === 0 ? (
                  <View style={styles.bkRow}>
                    {cal.isPending ? <Skeleton kind="list" count={2} /> : <AppText variant="body" color="inkMuted">No bookings today yet.</AppText>}
                  </View>
                ) : null}
              </Card>
            </View>
          ) : null}

          <View style={styles.section}>
            <SectionHeader title="Quick actions" />
            <View style={styles.actions}>
              {HOME_ACTIONS[mode].map((q) => (
                <Card key={q.label} padding={spacing.lg} gap={spacing.sm} onPress={() => router.push(q.href)} style={styles.action}>
                  <View style={styles.actionIcon}>
                    <Icon name={q.icon} size={size.iconMd} strokeWidth={2.2} />
                  </View>
                  <AppText variant="caption" weight="semibold" align="center" lineHeight={15}>
                    {q.label}
                  </AppText>
                </Card>
              ))}
            </View>
          </View>

          {!isNew ? (
            <Card gap={spacing.lg}>
              <View style={styles.between}>
                <AppText variant="cardTitle">Finish your page</AppText>
                <AppText variant="bodySm" weight="bold">{`${donePct}%`}</AppText>
              </View>
              <ProgressBar value={donePct / 100} track={colors.surfaceSelected} />
              {tasks.map((t) => (
                <Tap key={t.label} onPress={() => router.push(t.href)} accessibilityLabel={`${t.label}${t.done ? ', done' : ''}`} style={styles.task}>
                  <View style={[styles.taskDot, t.done ? styles.taskDone : styles.taskTodo]}>
                    {t.done ? <Icon name="check" size={size.iconSm - 2} color="inkOnDark" strokeWidth={3.2} /> : null}
                  </View>
                  <AppText variant="body" weight={t.done ? 'regular' : 'semibold'} color={t.done ? 'inkMuted' : 'ink'} style={[styles.flex, t.done && styles.struck]}>
                    {t.label}
                  </AppText>
                  {t.done ? null : <Icon name="chevronRight" size={size.iconSm + 2} color="inkFaint" strokeWidth={2.2} />}
                </Tap>
              ))}
            </Card>
          ) : null}

          {review ? (
            <View style={styles.section}>
              <SectionHeader title="Latest review" action="All reviews" onAction={() => router.push('/biz/reviews')} />
              <Card gap={spacing.sm} padding={spacing.xl}>
                <StarRating value={review.rating} size={size.iconSm} label={() => `${review.rating} out of 5 stars`} />
                {review.text ? (
                  <AppText variant="body" color="inkSoft" lineHeight={21}>
                    {review.text}
                  </AppText>
                ) : null}
                <AppText variant="caption" color="inkMuted">
                  {reviewByline(review)}
                </AppText>
                {review.reply ? null : <Button label="Reply" variant="outline" size="xs" onPress={() => router.push('/biz/reviews')} style={styles.reply} />}
              </Card>
            </View>
          ) : null}
        </View>
      </ScrollView>

      <AccountSheet visible={sw} onClose={() => setSw(false)} />
      <Sheet
        visible={pauseOpen}
        onClose={() => setPauseOpen(false)}
        title="Pause bookings"
        subtitle="Customers can still see your page, but can’t book new appointments. Existing bookings stay as they are."
        footer={
          <View style={styles.pair}>
            <Button label="Cancel" variant="outline" size="md" flex onPress={() => setPauseOpen(false)} />
            <Button
              label="Pause bookings"
              size="md"
              flex
              loading={save.isPending}
              onPress={() => save.mutate({ pause: pausePatch(draft, tz) })}
            />
          </View>
        }
      >
        <View accessibilityRole="radiogroup" style={styles.options}>
          {options.map((o) => (
            <ChoiceCard key={o.key} title={o.label} sub={o.sub} selected={draft.kind === o.key} onPress={() => setDraft({ ...draft, kind: o.key })} />
          ))}
        </View>
        {draft.kind === 'custom' ? <DateRangeFields from={draft.from} to={draft.to} onChange={(from, to) => setDraft({ ...draft, from, to })} /> : null}
      </Sheet>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, minWidth: 0, gap: spacing.xxs },
  shrink: { flexShrink: 1 },
  head: { backgroundColor: colors.surface, paddingHorizontal: gutter, paddingBottom: spacing.x3, gap: spacing.x2, borderBottomWidth: size.hairline, borderBottomColor: colors.hairline },
  headRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.lg },
  bellDot: { marginTop: spacing.xs, marginRight: spacing.md, width: size.badgeDot, height: size.badgeDot, borderRadius: size.badgeDot / 2, backgroundColor: colors.accent, borderWidth: size.borderBold, borderColor: colors.surfaceMuted },
  statusRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  pill: { height: size.tag, paddingHorizontal: spacing.ml, borderRadius: size.tag / 2, justifyContent: 'center' },
  pauseBtn: { height: size.tagLg, paddingHorizontal: spacing.ml, borderRadius: size.tagLg / 2, borderWidth: size.border, borderColor: colors.border, backgroundColor: colors.surface, flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  pauseBtnOn: { backgroundColor: colors.warningSoft, borderColor: colors.warningBorder },
  dot: { width: size.dot, height: size.dot, borderRadius: size.dot / 2 },
  viewPage: { marginLeft: 'auto', flexDirection: 'row', alignItems: 'center', gap: spacing.xxs },
  body: { paddingTop: spacing.x3, paddingHorizontal: gutter, gap: spacing.x3 },
  paused: { borderRadius: radius.x4, backgroundColor: colors.warningSoft, paddingVertical: spacing.xl, paddingHorizontal: spacing.x2, flexDirection: 'row', alignItems: 'center', gap: spacing.lg },
  setupTop: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.lg },
  setupIcon: { width: size.chip, height: size.chip, borderRadius: size.chip / 2, backgroundColor: alpha.white14, alignItems: 'center', justifyContent: 'center' },
  // The count wraps on narrow phones so the button stays inside the card.
  setupCount: { flex: 1, minWidth: 0 },
  setupCta: { flexShrink: 0, height: size.chipMd, paddingHorizontal: spacing.x2, borderRadius: size.chipMd / 2, backgroundColor: colors.surface, justifyContent: 'center' },
  between: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.ml },
  section: { gap: spacing.ml },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.ml },
  stat: { width: '48.5%', flexGrow: 1 },
  statLabel: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  listCard: { paddingHorizontal: spacing.xl },
  bkRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.lg, paddingVertical: spacing.lg },
  rule: { borderBottomWidth: size.hairline, borderBottomColor: colors.hairline },
  timeCol: { width: TIME_COL },
  actions: { flexDirection: 'row', gap: spacing.md },
  action: { flex: 1, minWidth: 0, alignItems: 'center', paddingHorizontal: spacing.xs },
  actionIcon: { width: size.chip, height: size.chip, borderRadius: size.chip / 2, backgroundColor: colors.surfaceSelected, alignItems: 'center', justifyContent: 'center' },
  task: { flexDirection: 'row', alignItems: 'center', gap: spacing.ml },
  taskDot: { width: size.iconLg, height: size.iconLg, borderRadius: size.iconLg / 2, alignItems: 'center', justifyContent: 'center' },
  taskDone: { backgroundColor: colors.success },
  taskTodo: { borderWidth: size.borderBold, borderColor: colors.borderStrong, backgroundColor: colors.surface },
  struck: { textDecorationLine: 'line-through' },
  reply: { alignSelf: 'flex-start', marginTop: spacing.xs },
  pair: { flexDirection: 'row', gap: spacing.ml },
  options: { gap: spacing.md },
});
