import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { StarRating } from '@/components/common/StarRating';
import { AppText, Button, Card, Chip, Header, ProgressBar, Screen, Sheet, SheetButtons, TextField } from '@/components/ui';
import { BIZ_RATING, BIZ_REVIEWS, RATING_BARS, reviewsToReply } from '@/data/biz';
import { useApp } from '@/store/AppStore';
import { colors, gutter, radius, size, spacing } from '@/theme';
import { useBiz } from '@/api/hooks/useBiz';

const BAR_NUM_W = 10;

/** Business reviews: rating breakdown, filter for unanswered ones and public replies (BizMore reviews view). */
export default function BizReviews() {
  const { bizReplies, set } = useApp();
  const { mode: bizMode } = useBiz();
  const mode = bizMode === 'listed' ? 'listed' : 'takes';
  const r = BIZ_RATING[mode];
  const [filter, setFilter] = useState<'All' | 'Needs reply'>('All');
  const [cur, setCur] = useState<string | null>(null);
  const [draft, setDraft] = useState('');

  const replyOf = (id: string, own?: string) => bizReplies[id] || own || '';
  const needs = reviewsToReply(mode, bizReplies);
  const list = BIZ_REVIEWS[mode].filter((v) => filter === 'All' || !replyOf(v.id, v.reply));
  const curR = BIZ_REVIEWS[mode].find((v) => v.id === cur);
  const close = () => setCur(null);
  const post = () => {
    if (!cur || !draft.trim()) return;
    set({ bizReplies: { ...bizReplies, [cur]: draft.trim() } });
    close();
  };

  return (
    <Screen background={colors.surfaceSoft}>
      <Header title="Reviews" />
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.body}>
        <Card padding={spacing.x2} style={styles.summary}>
          <View style={styles.score}>
            <AppText variant="stat" size="displayLg" lineHeight={40}>
              {r.rating}
            </AppText>
            <AppText variant="caption" color="inkMuted">{`${r.count} reviews`}</AppText>
          </View>
          <View accessibilityLabel="Rating breakdown" style={styles.bars}>
            {RATING_BARS.map((b) => (
              <View key={b.n} accessibilityLabel={`${b.n} stars, ${b.pct}%`} style={styles.barRow}>
                <AppText variant="caption" color="inkMuted" style={styles.barNum}>
                  {String(b.n)}
                </AppText>
                <ProgressBar value={b.pct} track={colors.surfaceSelected} fill={colors.wattle} style={styles.flex} />
              </View>
            ))}
          </View>
        </Card>

        <View accessibilityRole="radiogroup" style={styles.chips}>
          {(['All', 'Needs reply'] as const).map((f) => (
            <Chip key={f} label={f === 'Needs reply' ? `Needs reply (${needs})` : f} tone="medium" selected={filter === f} onPress={() => setFilter(f)} />
          ))}
        </View>

        {list.map((v) => {
          const reply = replyOf(v.id, v.reply);
          return (
            <Card key={v.id} padding={spacing.lg} gap={spacing.sm}>
              <View style={styles.row}>
                <StarRating value={v.n} size={size.iconSm} label={() => `${v.n} out of 5 stars`} />
                <AppText variant="caption" color="inkMuted">
                  {v.when}
                </AppText>
              </View>
              <AppText variant="body" color="inkSoft" lineHeight={21}>
                {v.text}
              </AppText>
              <AppText variant="caption" color="inkMuted">
                {`${v.who} · ${v.svc} · `}
                <AppText variant="caption" weight="semibold" color="success">
                  Verified booking
                </AppText>
              </AppText>
              {reply ? (
                <View style={styles.reply}>
                  <AppText variant="caption" weight="bold">
                    Your reply
                  </AppText>
                  <AppText variant="bodySm" color="inkSoft" lineHeight={19}>
                    {reply}
                  </AppText>
                </View>
              ) : (
                <Button
                  label="Reply"
                  variant="outline"
                  size="xs"
                  style={styles.replyBtn}
                  onPress={() => {
                    setDraft('');
                    setCur(v.id);
                  }}
                />
              )}
            </Card>
          );
        })}
        {!list.length ? (
          <AppText variant="body" color="inkMuted" align="center">
            You’ve replied to every review.
          </AppText>
        ) : null}
      </ScrollView>

      <Sheet visible={!!curR} onClose={close} title={`Reply to ${curR?.who ?? ''}`} subtitle="Your reply shows publicly under the review. Keep it friendly and short." footer={<SheetButtons onCancel={close} label="Post reply" disabled={!draft.trim()} onPress={post} />}>
        <TextField multiline value={draft} onChangeText={setDraft} placeholder="Thanks for coming in…" accessibilityLabel="Your reply" />
      </Sheet>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  body: { padding: gutter, paddingTop: spacing.x2, gap: spacing.ml },
  summary: { flexDirection: 'row', alignItems: 'center', gap: spacing.x2 },
  score: { alignItems: 'center', gap: spacing.xxs },
  bars: { flex: 1, gap: spacing.xs },
  barRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  barNum: { width: BAR_NUM_W },
  chips: { flexDirection: 'row', gap: spacing.md },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  reply: { marginTop: spacing.sm, padding: spacing.ml, paddingHorizontal: spacing.lg, borderRadius: radius.xl, backgroundColor: colors.surfaceSoft, gap: spacing.xxs },
  replyBtn: { alignSelf: 'flex-start', marginTop: spacing.xs },
});
