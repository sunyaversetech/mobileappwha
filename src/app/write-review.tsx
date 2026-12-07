import { useState } from 'react';
import { KeyboardAvoidingView, Platform, StyleSheet, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { StarRating } from '@/components/common/StarRating';
import { AppImage, AppText, Avatar, Button, Chip, Header, Icon, Screen, ScrollBody, Sheet, StickyFooter, SwitchRow, Tap, TextField } from '@/components/ui';
import { BAD_TAGS, GOOD_TAGS, RATING_LABELS, REVIEW_ITEMS } from '@/data/account';
import { backOr } from '@/lib/nav';
import { useApp } from '@/store/AppStore';
import { alpha, colors, radius, size, spacing } from '@/theme';

const THUMB = 56;
const PHOTO = 76;
const FOCUS = [30, 70, 50, 50, 50];

/** Write or edit a review (WriteReview). */
export default function WriteReview() {
  const params = useLocalSearchParams<{ id?: string; rating?: string }>();
  const { reviewed, ratings, markReviewed } = useApp();
  const [id, setId] = useState(params.id ?? 'barber');
  const b = REVIEW_ITEMS.find((r) => r.id === id) ?? REVIEW_ITEMS[0];
  const editing = !!ratings[b.id];
  const [rating, setRating] = useState(Number(params.rating) || ratings[b.id] || 0);
  const [pro, setPro] = useState(0);
  const [tags, setTags] = useState<string[]>([]);
  const [text, setText] = useState('');
  const [photos, setPhotos] = useState(1);
  const [anon, setAnon] = useState(true);
  const [done, setDone] = useState(false);

  const good = rating >= 4;
  const ok = rating > 0;
  const next = REVIEW_ITEMS.find((r) => r.id !== b.id && !reviewed.includes(r.id));

  const pickRating = (n: number) => {
    if (n >= 4 !== good) setTags([]);
    setRating(n);
  };
  const submit = () => {
    if (!ok) return;
    markReviewed(b.id, rating, undefined, { rating, text: text.trim(), tags, anon, svc: b.svc });
    setDone(true);
  };
  const goNext = () => {
    if (!next) return backOr('/profile');
    setId(next.id);
    setRating(0);
    setPro(0);
    setTags([]);
    setText('');
    setPhotos(0);
    setAnon(true);
    setDone(false);
  };

  return (
    <Screen>
      <Header title={editing ? 'Edit your review' : 'Write a review'} large />
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollBody gap={spacing.x5} padBottom={spacing.x10} keyboardShouldPersistTaps="handled">
          <View style={styles.biz}>
            <View style={styles.thumb}>
              <AppImage source={b.img} focusY={b.focusY} />
            </View>
            <View style={styles.flex}>
              <AppText variant="rowTitle">{b.biz}</AppText>
              <AppText variant="bodySm" color="inkMuted">{`${b.svc} · ${b.when}`}</AppText>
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
                    <Chip key={t} label={t} tone="medium" selected={tags.includes(t)} onPress={() => setTags(tags.includes(t) ? tags.filter((x) => x !== t) : [...tags, t])} />
                  ))}
                </View>
              </View>
              <View style={styles.section}>
                <AppText variant="cardTitle">{`Rate ${b.pro}`}</AppText>
                <View style={styles.proRow}>
                  <Avatar initials={b.init} size={size.touch} />
                  <AppText variant="body" color="inkMuted" style={styles.flex}>
                    Optional
                  </AppText>
                  <StarRating value={pro} onChange={setPro} size={size.iconLg + 2} hit={34} hitHeight={size.chip} label={(n) => `Rate ${b.pro} ${n} out of 5`} />
                </View>
              </View>
              <View style={styles.section}>
                <AppText variant="cardTitle">Tell others more</AppText>
                <TextField multiline value={text} onChangeText={(v) => setText(v.slice(0, 500))} placeholder="What did you like? Anything that could be better?" accessibilityLabel="Your review" />
                <AppText variant="caption" color="inkFaint" style={styles.count}>{`${text.length} / 500`}</AppText>
              </View>
              <View style={styles.section}>
                <AppText variant="cardTitle">Add photos</AppText>
                <View style={styles.photos}>
                  {Array.from({ length: photos }, (_, i) => (
                    <View key={i} style={styles.photo}>
                      <AppImage source={b.img} focusY={FOCUS[i]} />
                      <Tap accessibilityLabel="Remove photo" onPress={() => setPhotos(photos - 1)} style={styles.remove}>
                        <Icon name="close" size={size.iconSm - 2} color="onPrimary" strokeWidth={2.6} />
                      </Tap>
                    </View>
                  ))}
                  {photos < 5 ? (
                    <Tap accessibilityLabel="Add a photo" onPress={() => setPhotos(photos + 1)} style={[styles.photo, styles.add]}>
                      <Icon name="camera" size={size.iconLg} color="link" />
                      <AppText variant="caption" weight="semibold" color="link">
                        Add
                      </AppText>
                    </Tap>
                  ) : null}
                </View>
              </View>
              <SwitchRow
                label={`Post as ${anon ? 'Alex M.' : 'Alex Morgan'}`}
                sub={anon ? 'Only your first name and initial are shown' : 'Your full name is shown'}
                value={anon}
                onChange={setAnon}
                last
                style={styles.anon}
              />
              <AppText variant="caption" color="inkMuted" lineHeight={18}>
                {`Reviews are only from completed bookings and show a “Verified booking” tag. ${b.biz} can reply publicly.`}
              </AppText>
            </>
          ) : null}
        </ScrollBody>
        <StickyFooter>
          <Button label={ok ? (editing ? 'Update review' : 'Post review') : 'Choose a rating to continue'} disabled={!ok} block onPress={submit} />
        </StickyFooter>
      </KeyboardAvoidingView>

      <Sheet
        visible={done}
        onClose={() => backOr('/profile')}
        title={editing ? 'Review updated' : 'Thanks for your review'}
        footer={
          <View style={styles.doneBtns}>
            <Button label="See your review" size="md" block onPress={() => router.replace({ pathname: '/provider/[id]', params: { id: b.serviceId, tab: 'Reviews' } })} />
            <Button label={next ? `Review ${next.biz} next` : 'Done'} variant="ghost" size="md" block onPress={goNext} style={styles.plain} />
          </View>
        }
      >
        <AppText variant="body" color="inkMuted" lineHeight={21}>
          {`It’s now live on ${b.biz}’s page. You can edit or delete it any time from the Reviews tab.`}
        </AppText>
      </Sheet>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, minWidth: 0, gap: spacing.xxs },
  biz: { flexDirection: 'row', alignItems: 'center', gap: spacing.lg },
  thumb: { width: THUMB, height: THUMB, borderRadius: radius.x2, overflow: 'hidden' },
  overall: { alignItems: 'center', gap: spacing.md, paddingVertical: spacing.x3, paddingHorizontal: spacing.lg, backgroundColor: colors.surfaceSoft, borderRadius: radius.x5 },
  bigStars: { gap: spacing.xs },
  section: { gap: spacing.lg },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md },
  proRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.lg },
  count: { alignSelf: 'flex-end', marginTop: -spacing.xs },
  photos: { flexDirection: 'row', gap: spacing.ml, flexWrap: 'wrap' },
  photo: { width: PHOTO, height: PHOTO, borderRadius: radius.x2, overflow: 'hidden', backgroundColor: colors.surfaceIce },
  remove: { position: 'absolute', top: spacing.xs, right: spacing.xs, width: spacing.x6, height: spacing.x6, borderRadius: spacing.xl - 2, backgroundColor: alpha.navy75, alignItems: 'center', justifyContent: 'center' },
  add: { backgroundColor: colors.surface, borderWidth: size.border, borderStyle: 'dashed', borderColor: colors.borderBlue, alignItems: 'center', justifyContent: 'center', gap: spacing.xxs },
  anon: { paddingVertical: spacing.none },
  doneBtns: { gap: spacing.xs },
  plain: { backgroundColor: alpha.transparent },
});
