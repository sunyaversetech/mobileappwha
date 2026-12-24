import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { canManage, useBiz } from '@/api/hooks/useBiz';
import { useBizReviews, useReplyReview } from '@/api/hooks/useReviews';
import { LoadState } from '@/components/common/LoadState';
import { StarRating } from '@/components/common/StarRating';
import { AppText, Button, Card, Chip, Header, KeyboardScrollView, ProgressBar, Screen, Sheet, SheetButtons, TextField } from '@/components/ui';
import { needsReply, ratingSummary } from '@/data/biz';
import { REVIEW_MAX } from '@/data/account';
import { timeAgo } from '@/lib/time';
import { usePullRefresh } from '@/lib/usePullRefresh';
import { colors, gutter, radius, size, spacing } from '@/theme';

const BAR_NUM_W = 10;

/** Business reviews: rating breakdown, filter for unanswered ones and public replies (BizMore reviews view). */
export default function BizReviews() {
  const q = useBizReviews();
  // Replies are public and posted as the business: owners and admins only (the server refuses staff).
  const canReply = canManage(useBiz().role);
  const refresh = usePullRefresh(q);
  const all = q.data ?? [];
  const r = ratingSummary(all);
  const [filter, setFilter] = useState<'All' | 'Needs reply'>('All');
  const [cur, setCur] = useState<string | null>(null);
  const [draft, setDraft] = useState('');

  const needs = needsReply(all);
  const list = all.filter((v) => filter === 'All' || !v.reply);
  const curR = all.find((v) => v.id === cur);
  const close = () => setCur(null);
  const reply = useReplyReview(close);
  const post = () => {
    if (!cur || !draft.trim()) return;
    reply.mutate({ reviewId: cur, reply: draft.trim() });
  };

  return (
    <Screen background={colors.surfaceSoft}>
      <Header title="Reviews" />
      <KeyboardScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.body} refreshControl={refresh}>
        <LoadState skeleton="people" query={q} empty={{ when: all.length === 0, icon: 'star', title: 'No reviews yet', body: 'Customers can review you after a completed booking. Their reviews and your replies show here.' }}>
          <Card padding={spacing.x2} style={styles.summary}>
            <View style={styles.score}>
              <AppText variant="stat" size="displayLg" lineHeight={40}>
                {r.rating}
              </AppText>
              <AppText variant="caption" color="inkMuted">{`${r.count} reviews`}</AppText>
            </View>
            <View accessibilityLabel="Rating breakdown" style={styles.bars}>
              {r.bars.map((b) => (
                <View key={b.n} accessibilityLabel={`${b.n} stars, ${Math.round(b.pct * 100)}%`} style={styles.barRow}>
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
            const own = v.reply;
            return (
              <Card key={v.id} padding={spacing.lg} gap={spacing.sm}>
                <View style={styles.row}>
                  <StarRating value={v.rating} size={size.iconSm} label={() => `${v.rating} out of 5 stars`} />
                  <AppText variant="caption" color="inkMuted">
                    {timeAgo(v.date)}
                  </AppText>
                </View>
                {v.text ? (
                  <AppText variant="body" color="inkSoft" lineHeight={21}>
                    {v.text}
                  </AppText>
                ) : null}
                <AppText variant="caption" color="inkMuted">
                  {`${v.name} · `}
                  <AppText variant="caption" weight="semibold" color="success">
                    Verified booking
                  </AppText>
                </AppText>
                {own ? (
                  <View style={styles.reply}>
                    <AppText variant="caption" weight="bold">
                      Your reply
                    </AppText>
                    <AppText variant="bodySm" color="inkSoft" lineHeight={19}>
                      {own}
                    </AppText>
                  </View>
                ) : canReply ? (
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
                ) : null}
              </Card>
            );
          })}
          {!list.length ? (
            <AppText variant="body" color="inkMuted" align="center">
              You’ve replied to every review.
            </AppText>
          ) : null}
        </LoadState>
      </KeyboardScrollView>

      <Sheet
        visible={!!curR}
        onClose={close}
        title={`Reply to ${curR?.name ?? ''}`}
        subtitle="Your reply shows publicly under the review. Keep it friendly and short."
        footer={<SheetButtons onCancel={close} label="Post reply" disabled={!draft.trim() || reply.isPending} onPress={post} />}
      >
        <TextField multiline value={draft} onChangeText={setDraft} placeholder="Thanks for coming in…" accessibilityLabel="Your reply" maxLength={REVIEW_MAX} />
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
