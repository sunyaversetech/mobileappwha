import { useState } from 'react';
import { KeyboardAvoidingView, Platform, StyleSheet, View } from 'react-native';
import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { accountKeys } from '@/api/hooks/useAccount';
import { useApiMutation } from '@/api/hooks/useApiMutation';
import { businessKeys, useBusiness } from '@/api/hooks/useBusiness';
import { useToReview } from '@/api/hooks/useReviews';
import { businessApi } from '@/api/services/businesses';
import { Artwork } from '@/components/common/Artwork';
import { LoadScreen } from '@/components/common/LoadState';
import { StarRating } from '@/components/common/StarRating';
import { AppText, Button, Chip, Header, Screen, ScrollBody, Sheet, StickyFooter, TextField } from '@/components/ui';
import { BAD_TAGS, GOOD_TAGS, RATING_LABELS, REVIEW_MAX, REVIEW_MIN, reviewComment, splitReview } from '@/data/account';
import type { ProviderView } from '@/data/business';
import { backOr } from '@/lib/nav';
import { shortName } from '@/lib/text';
import { useApp } from '@/store/AppStore';
import { useAuth } from '@/store/AuthStore';
import { alpha, colors, radius, size, spacing } from '@/theme';

const THUMB = 56;

/** Write or edit a review of a business you've booked (WriteReview). */
export default function WriteReview() {
  const params = useLocalSearchParams<{ business?: string; review?: string; rating?: string }>();
  const { signedIn } = useApp();
  const biz = useBusiness(params.business);
  if (!signedIn) return <Redirect href="/auth" />;
  if (!biz.data) return <LoadScreen skeleton="form" query={biz} title="Write a review" />;
  return <ReviewForm key={biz.data.id} p={biz.data} reviewId={params.review || undefined} start={Number(params.rating) || 0} />;
}

function ReviewForm({ p, reviewId, start }: { p: ProviderView; reviewId?: string; start: number }) {
  const { user: me } = useAuth();
  const mine = p.reviewList.find((r) => (reviewId ? r.id === reviewId : r.userId === me?.id));
  const [first] = useState(() => splitReview(mine?.text ?? ''));
  const [rating, setRating] = useState(start || mine?.rating || 0);
  const [tags, setTags] = useState<string[]>(first.tags);
  const [text, setText] = useState(first.text);
  const [done, setDone] = useState<{ edited: boolean; points: number } | null>(null);
  const { done: visits, left } = useToReview();

  const visit = visits.find((v) => v.businessId === p.id);
  const next = left.find((v) => v.businessId !== p.id);
  const good = rating >= 4;
  const ok = rating > 0;
  const comment = reviewComment(tags, text);
  const valid = ok && comment.length >= REVIEW_MIN && comment.length <= REVIEW_MAX;

  const save = useApiMutation(
    () => (mine ? businessApi.editReview(mine.id, rating, comment).then(() => 0) : businessApi.postReview(p.id, rating, comment).then((r) => r.points_awarded ?? 0)),
    { invalidate: [businessKeys.all, accountKeys.points], onSuccess: (points) => setDone({ edited: !!mine, points }) },
  );

  const pickRating = (n: number) => {
    if (n >= 4 !== good) setTags([]);
    setRating(n);
  };
  const toggleTag = (t: string) => setTags(tags.includes(t) ? tags.filter((x) => x !== t) : [...tags, t]);
  const goNext = () => (next ? router.setParams({ business: next.businessId, review: '', rating: '' }) : backOr('/profile'));
  const label = !ok ? 'Choose a rating to continue' : comment.length < REVIEW_MIN ? 'Tell us a little more' : mine ? 'Update review' : 'Post review';

  return (
    <Screen>
      <Header title={mine ? 'Edit your review' : 'Write a review'} large />
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollBody gap={spacing.x5} padBottom={spacing.x10} keyboardShouldPersistTaps="handled">
          <View style={styles.biz}>
            <Artwork img={p.img} focusY={p.focusY} icon="building" iconSize={size.iconLg} radius={radius.x2} width={THUMB} height={THUMB} />
            <View style={styles.flex}>
              <AppText variant="rowTitle">{p.name}</AppText>
              <AppText variant="bodySm" color="inkMuted">
                {visit ? `${visit.svc} · ${visit.when}` : p.meta}
              </AppText>
            </View>
          </View>

          <View style={styles.overall}>
            <AppText variant="rowTitle">How was your experience?</AppText>
            <StarRating value={rating} onChange={pickRating} size={size.iconHero} hit={50} strokeWidth={1.4} label={(n) => `${n} star${n > 1 ? 's' : ''}, ${RATING_LABELS[n]}`} style={styles.bigStars} />
            <AppText variant="body" weight="semibold" color={ok ? 'ink' : 'inkFaint'}>
              {ok ? RATING_LABELS[rating] : 'Tap a star to rate'}
            </AppText>
          </View>

          {ok ? (
            <>
              <View style={styles.section}>
                <AppText variant="cardTitle">{good ? 'What went well?' : 'What could be better?'}</AppText>
                <View style={styles.wrap}>
                  {(good ? GOOD_TAGS : BAD_TAGS).map((t) => (
                    <Chip key={t} label={t} tone="medium" selected={tags.includes(t)} onPress={() => toggleTag(t)} />
                  ))}
                </View>
              </View>
              <View style={styles.section}>
                <AppText variant="cardTitle">Tell others more</AppText>
                <TextField multiline value={text} onChangeText={(v) => setText(v.slice(0, REVIEW_MAX))} placeholder="What did you like? Anything that could be better?" accessibilityLabel="Your review" />
                <AppText variant="caption" color={comment.length > REVIEW_MAX ? 'danger' : 'inkFaint'} style={styles.count}>{`${comment.length} / ${REVIEW_MAX}`}</AppText>
              </View>
              <AppText variant="caption" color="inkMuted" lineHeight={18}>
                {`Posted as ${shortName(me?.name || 'WHA member')}. Reviews are only from completed bookings and show a “Verified booking” tag. ${p.name} can reply publicly.`}
              </AppText>
            </>
          ) : null}
        </ScrollBody>
        <StickyFooter>
          <Button label={label} disabled={!valid} loading={save.isPending} block onPress={() => save.mutate()} />
        </StickyFooter>
      </KeyboardAvoidingView>

      <Sheet
        visible={!!done}
        onClose={() => backOr('/profile')}
        title={done?.edited ? 'Review updated' : 'Thanks for your review'}
        footer={
          <View style={styles.doneBtns}>
            <Button label="See your review" size="md" block onPress={() => router.replace({ pathname: '/provider/[id]', params: { id: p.id, tab: 'Reviews' } })} />
            <Button label={next ? `Review ${next.biz} next` : 'Done'} variant="ghost" size="md" block onPress={goNext} style={styles.plain} />
          </View>
        }
      >
        <AppText variant="body" color="inkMuted" lineHeight={21}>
          {`It’s now live on ${p.name}’s page.${done?.points ? ` You earned ${done.points} points.` : ''} You can edit or delete it any time from the Reviews tab.`}
        </AppText>
      </Sheet>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, minWidth: 0, gap: spacing.xxs },
  biz: { flexDirection: 'row', alignItems: 'center', gap: spacing.lg },
  overall: { alignItems: 'center', gap: spacing.md, paddingVertical: spacing.x3, paddingHorizontal: spacing.lg, backgroundColor: colors.surfaceSoft, borderRadius: radius.x5 },
  bigStars: { gap: spacing.xs },
  section: { gap: spacing.lg },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md },
  count: { alignSelf: 'flex-end', marginTop: -spacing.xs },
  doneBtns: { gap: spacing.xs },
  plain: { backgroundColor: alpha.transparent },
});
