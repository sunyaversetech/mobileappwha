import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, ScrollView, StyleSheet, TextInput, View, type ScrollViewInstance } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { errorMessage } from '@/api/errors';
import { isPoint, usePlace } from '@/api/hooks/useWhatsOn';
import { askApi } from '@/api/services/ask';
import { Artwork } from '@/components/common/Artwork';
import { Coupon } from '@/components/common/Coupon';
import { DateBadge } from '@/components/common/DateBadge';
import { AppText, Button, Header, Icon, Screen, Sheet, Tap, useBottomInset } from '@/components/ui';
import { ASK_IDEAS, ASK_VOICE_DEMO, addTurn, addWithoutTurn, filterPills, turnView, type AskPill, type AskTurn } from '@/data/ask';
import type { Deal, FeedCard } from '@/data/feed';
import { openRef } from '@/lib/nav';
import { useDebounced } from '@/lib/useDebounced';
import { useApp } from '@/store/AppStore';
import { alpha, colors, fontFamily, fontSize, gutter, noFocusRing, radius, shadows, size, spacing } from '@/theme';

const BOT = size.chipSm;
const THUMB = 72;
const MIC = 92;
const MIC_AREA = 120;
const BAR_W = 4;
const BAR_H = 28;
const BARS = 14;
const CHAT_PAD_BOTTOM = 130;
/** Pause between "thinking" steps, and the voice demo's word pacing (ms). */
const STEP_MS = 650;
const VOICE_LEAD = 500;
const VOICE_WORD = 320;
const VOICE_TAIL = 700;
const PULSE_MS = 1600;
/** Typing pauses this long before names are suggested (ms). */
const SUGGEST_WAIT = 300;

/** Ask WHA: chat that turns a plain question into events, services and deals near you, with voice input (AIHome). */
export default function Ask() {
  const params = useLocalSearchParams<{ voice?: string; q?: string }>();
  const { user, city, asks, rememberAsk } = useApp();
  const place = usePlace();
  const area = isPoint(city) ? undefined : city;
  const bottom = useBottomInset(spacing.ml);
  const scroll = useRef<ScrollViewInstance>(null);
  const [turns, setTurns] = useState<AskTurn[]>(() => (params.q ? addTurn([], params.q) : []));
  const [draft, setDraft] = useState('');
  const [fb, setFb] = useState<'up' | 'down' | null>(null);
  const [voice, setVoice] = useState(params.voice === '1');
  const [listening, setListening] = useState(params.voice === '1');
  const [transcript, setTranscript] = useState('');

  // Send each new question once; a follow-up carries the last answer's filters.
  const [sent] = useState(() => new WeakSet<AskTurn>());
  useEffect(() => {
    for (const t of turns) {
      if (t.result || t.error || sent.has(t)) continue;
      sent.add(t);
      askApi.ask(t.q, place, t.context, area, t.filters).then(
        (result) => setTurns((ts) => ts.map((x) => (x.id === t.id ? { ...x, result } : x))),
        (error: unknown) => setTurns((ts) => ts.map((x) => (x.id === t.id ? { ...x, error } : x))),
      );
    }
  }, [turns, sent, place, area]);

  // Reveal each answer one step at a time.
  const pending = turns.find((t) => t.result && t.step < t.result.steps.length);
  const pendingId = pending?.id;
  const pendingStep = pending?.step;
  useEffect(() => {
    if (pendingId === undefined) return;
    const t = setTimeout(() => setTurns((ts) => ts.map((x) => (x.id === pendingId ? { ...x, step: x.step + 1 } : x))), STEP_MS);
    return () => clearTimeout(t);
  }, [pendingId, pendingStep]);

  // Voice demo: "hear" a question word by word, then ask it.
  useEffect(() => {
    if (!listening) return;
    const words = ASK_VOICE_DEMO.split(' ');
    const timers = words.map((_, i) => setTimeout(() => setTranscript(words.slice(0, i + 1).join(' ')), VOICE_LEAD + i * VOICE_WORD));
    timers.push(
      setTimeout(() => {
        setListening(false);
        setVoice(false);
        setTurns((ts) => addTurn(ts, ASK_VOICE_DEMO));
        rememberAsk(ASK_VOICE_DEMO);
        setFb(null);
      }, VOICE_LEAD + words.length * VOICE_WORD + VOICE_TAIL),
    );
    return () => timers.forEach(clearTimeout);
  }, [listening, rememberAsk]);

  const ask = (q: string) => {
    if (!q.trim()) return;
    setTurns((ts) => addTurn(ts, q));
    rememberAsk(q.trim());
    setDraft('');
    setFb(null);
  };
  const startVoice = () => {
    setTranscript('');
    setVoice(true);
    setListening(true);
  };
  const micTap = () => {
    if (!listening) return startVoice();
    setListening(false);
    if (transcript.trim()) {
      setVoice(false);
      ask(transcript);
    }
  };
  const closeVoice = () => {
    setListening(false);
    setVoice(false);
  };
  const retry = (t: AskTurn) => setTurns((ts) => ts.map((x) => (x.id === t.id ? { id: t.id, q: t.q, context: t.context, filters: t.filters, step: 0 } : x)));
  /** Search again with one understood filter taken off. */
  const without = (pill: AskPill) => {
    setTurns((ts) => addWithoutTurn(ts, pill));
    setFb(null);
  };
  const hasDraft = !!draft.trim();

  // Names of events and businesses that start like what's being typed, once typing pauses.
  const typed = useDebounced(draft.trim(), SUGGEST_WAIT);
  const suggest = useQuery({
    queryKey: ['ask', 'suggest', typed.toLowerCase()],
    queryFn: () => askApi.suggest(typed),
    enabled: typed.length >= 2,
    staleTime: 60_000,
    retry: false,
    placeholderData: keepPreviousData,
  });
  const suggestions = draft.trim().length >= 2 && typed.length >= 2 ? (suggest.data ?? []) : [];

  return (
    <Screen background={colors.surfaceSoft}>
      <Header
        title="Ask WHA"
        titleIcon="sparkle"
        border={false}
        background={colors.surfaceSoft}
        onBack={() => (router.canGoBack() ? router.back() : router.replace('/explore'))}
        right={turns.length ? <Button label="New chat" icon="refresh" variant="outline" size="xs" onPress={() => (setTurns([]), setDraft(''), setFb(null))} /> : null}
      />
      {/* The composer is pinned to this box's bottom, which sits above the keyboard (Screen pads for it). */}
      <View style={styles.flex}>
        <ScrollView
          ref={scroll}
          style={styles.flex}
          contentContainerStyle={styles.thread}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          onContentSizeChange={() => turns.length && scroll.current?.scrollToEnd({ animated: true })}
          // The thread gets shorter when the keyboard opens: keep the latest answer in view.
          onLayout={() => turns.length && scroll.current?.scrollToEnd({ animated: false })}
        >
          {turns.length === 0 ? (
            <>
              <View style={styles.botRow}>
                <BotMark filled />
                <View style={styles.greet}>
                  <AppText variant="bodyLg">{`Hi ${user.first}! Tell me what you’re after and I’ll find events, services and deals near ${area ?? 'you'}.`}</AppText>
                </View>
              </View>
              <View style={[styles.wrap, styles.indent]}>
                {ASK_IDEAS.map((i) => (
                  <SuggestChip key={i.label} label={i.q} onPress={() => ask(i.q)} />
                ))}
              </View>
              {asks.length ? (
                <View style={styles.recent}>
                  <AppText variant="eyebrow" tracking="label" color="inkMuted" style={styles.recentHead}>
                    Your recent asks
                  </AppText>
                  {asks.map((q) => (
                    <Tap key={q} onPress={() => ask(q)} accessibilityLabel={`Ask again: ${q}`} style={styles.recentRow}>
                      <Icon name="clockCircle" size={size.iconSm + 2} color="inkMuted" strokeWidth={2} />
                      <AppText variant="body">{q}</AppText>
                    </Tap>
                  ))}
                </View>
              ) : null}
            </>
          ) : null}

          {turns.map((t, ti) => {
            const v = turnView(t);
            const last = ti === turns.length - 1 && v.done;
            return (
              <View key={t.id} style={styles.turn}>
                <View style={styles.mine}>
                  <AppText variant="bodyLg" color="inkOnDark" lineHeight={21}>
                    {t.q}
                  </AppText>
                </View>
                <View style={styles.steps} accessibilityLiveRegion="polite">
                  {v.lines.map((text, i) => {
                    const done = i < t.step;
                    return (
                      <View key={text} style={styles.step}>
                        <View style={styles.mark}>
                          {done ? (
                            <Icon name="check" size={size.iconSm} color="inkMuted" strokeWidth={2.4} />
                          ) : (
                            <AppText variant="bodySm" color="ink">
                              …
                            </AppText>
                          )}
                        </View>
                        <AppText variant="bodySm" color={done ? 'inkMuted' : 'ink'} style={styles.shrink}>
                          {text}
                        </AppText>
                      </View>
                    );
                  })}
                </View>
                {t.error ? (
                  <View style={styles.botRow}>
                    <BotMark />
                    <View style={styles.summary}>
                      <AppText variant="bodyLg">{errorMessage(t.error)}</AppText>
                      <View style={styles.wrap}>
                        <SuggestChip label="Try again" icon onPress={() => retry(t)} />
                      </View>
                    </View>
                  </View>
                ) : null}
                {v.done ? (
                  <>
                    <View style={styles.botRow}>
                      <BotMark />
                      <AppText variant="bodyLg" style={styles.summary}>
                        {v.summary}
                      </AppText>
                    </View>
                    {last && t.result ? <FilterPills pills={filterPills(t.result.filters)} onRemove={without} /> : null}
                    {v.picks.map((p) =>
                      p.kind === 'deal' ? <DealResult key={`deal-${p.deal.id}`} deal={p.deal} why={p.why} /> : <ResultCard key={p.card.id} card={p.card} why={p.why} />,
                    )}
                    {last ? (
                      <>
                        <View style={styles.wrap}>
                          {v.follow.map((q) => (
                            <SuggestChip key={q} label={q} icon onPress={() => ask(q)} />
                          ))}
                        </View>
                        <View style={styles.feedback}>
                          <AppText variant="bodySm" color="inkMuted" style={styles.flex}>
                            {fb ? 'Thanks for the feedback' : 'Was this helpful?'}
                          </AppText>
                          <Thumb icon="thumbsUp" label="Helpful" on={fb === 'up'} onPress={() => setFb('up')} />
                          <Thumb icon="thumbsDown" label="Not helpful" on={fb === 'down'} onPress={() => setFb('down')} />
                        </View>
                      </>
                    ) : null}
                  </>
                ) : null}
              </View>
            );
          })}
        </ScrollView>

        <LinearGradient colors={[alpha.soft0, colors.surfaceSoft]} locations={[0, 0.3]} style={[styles.dock, { paddingBottom: bottom }]} pointerEvents="box-none">
          {suggestions.length ? (
            <View style={styles.suggestions} accessibilityRole="list">
              {suggestions.map((s, i) => (
                <Tap key={`${s.kind}-${s.text}`} onPress={() => ask(s.text)} accessibilityLabel={`Search for ${s.text}`} style={[styles.suggestion, i > 0 && styles.suggestionRule]}>
                  <Icon name={s.kind === 'event' ? 'calendar' : 'building'} size={size.iconSm + 2} color="inkMuted" strokeWidth={2} />
                  <AppText variant="body" numberOfLines={1} style={styles.shrink}>
                    {s.text}
                  </AppText>
                </Tap>
              ))}
            </View>
          ) : null}
          <View style={styles.composer}>
            <TextInput
              value={draft}
              onChangeText={setDraft}
              onSubmitEditing={() => ask(draft)}
              autoFocus={params.voice !== '1' && !params.q}
              returnKeyType="search"
              accessibilityLabel="Ask WHA"
              placeholder={turns.length ? 'Ask a follow-up…' : 'Ask about events, services or deals…'}
              placeholderTextColor={colors.inkFaint}
              style={styles.input}
            />
            <Tap onPress={startVoice} accessibilityLabel="Search by voice" style={styles.voiceBtn}>
              <Icon name="mic" size={size.icon} strokeWidth={2.2} />
            </Tap>
            <Tap onPress={() => ask(draft)} accessibilityLabel="Ask" style={[styles.send, { backgroundColor: hasDraft ? colors.primary : colors.borderStrong }]}>
              <Icon name="arrowUp" size={size.iconMd} color="inkOnDark" strokeWidth={2.4} />
            </Tap>
          </View>
        </LinearGradient>
      </View>

      <Sheet visible={voice} onClose={closeVoice} title={listening ? 'Listening…' : 'Tap the mic to try again'} scroll={false} gap={spacing.x3}>
        <AppText variant="title" color={transcript ? 'ink' : 'inkFaint'} lineHeight={28} accessibilityLiveRegion="polite" style={styles.transcript}>
          {transcript || (listening ? 'Say what you’re looking for' : 'I didn’t catch that')}
        </AppText>
        <View style={styles.micArea}>
          {listening ? (
            <>
              <PulseRing delay={0} />
              <PulseRing delay={PULSE_MS / 2} />
            </>
          ) : null}
          <Tap onPress={micTap} accessibilityLabel={listening ? 'Stop and search' : 'Start listening'} style={styles.mic}>
            <Icon name="mic" size={size.iconHero - 4} color="inkOnDark" strokeWidth={2} />
          </Tap>
        </View>
        <VoiceBars on={listening} />
        <AppText variant="bodySm" color="inkMuted" align="center">
          {listening ? 'Try “barber open Saturday near me”. Tap the mic when you’re done.' : 'Check your microphone permission, then try again.'}
        </AppText>
      </Sheet>
    </Screen>
  );
}

/** Round sparkle avatar beside WHA's replies. */
function BotMark({ filled }: { filled?: boolean }) {
  return (
    <View style={styles.bot}>
      <Icon name={filled ? 'sparkle' : 'sparkles'} size={size.icon - 1} color="accent" strokeWidth={1.8} />
    </View>
  );
}

/** Dashed suggestion pill (starter ideas, follow-ups). */
function SuggestChip({ label, icon, onPress }: { label: string; icon?: boolean; onPress: () => void }) {
  return (
    <Tap onPress={onPress} accessibilityLabel={`Ask: ${label}`} style={styles.suggest}>
      {icon ? <Icon name="sparkles" size={size.iconSm - 1} color="accent" strokeWidth={1.8} /> : null}
      <AppText variant="bodySm" weight="semibold" color="link">
        {label}
      </AppText>
    </Tap>
  );
}

/** What was understood, one pill each; tapping a pill searches again without it. */
function FilterPills({ pills, onRemove }: { pills: AskPill[]; onRemove: (p: AskPill) => void }) {
  if (!pills.length) return null;
  return (
    <View style={styles.wrap}>
      {pills.map((p) => (
        <Tap key={p.key} onPress={() => onRemove(p)} accessibilityLabel={`${p.label}. Remove this filter`} style={styles.pill}>
          {p.icon ? <Icon name={p.icon} size={size.iconSm} color="inkMuted" strokeWidth={2} /> : null}
          <AppText variant="bodySm" weight="semibold">
            {p.label}
          </AppText>
          <Icon name="close" size={size.iconSm} color="inkMuted" strokeWidth={2.4} />
        </Tap>
      ))}
    </View>
  );
}

/** A matched event or business with WHA's reason for picking it. */
function ResultCard({ card, why }: { card: FeedCard; why: string }) {
  const ev = card.ref.kind === 'event';
  const kind = `${ev ? 'Event' : 'Service'} · ${card.kindLabel}`;
  const line2 = [card.right, card.sig1].filter(Boolean).join(' · ');
  return (
    <Tap onPress={() => openRef(card.ref, 'ask')} accessibilityLabel={`${kind}, ${card.title}`} style={styles.card}>
      <View style={styles.cardTop}>
        {ev && card.hasDate ? (
          <DateBadge day={card.day} mon={card.mon} size={THUMB} />
        ) : card.img ? (
          <Artwork img={card.img} focusY={card.focusY} icon={card.icon} radius={radius.x2} width={THUMB} height={THUMB} />
        ) : (
          <DateBadge day="★" mon={card.right.replace('★', '').trim() || 'New'} size={THUMB} />
        )}
        <View style={styles.cardText}>
          <AppText variant="eyebrow" tracking="label" color="link">
            {kind}
          </AppText>
          <AppText variant="rowTitle" weight="bold">
            {card.title}
          </AppText>
          <AppText variant="bodySm" color="inkMuted" numberOfLines={1}>
            {card.line1}
          </AppText>
          {line2 ? (
            <AppText variant="bodySm" weight="semibold">
              {line2}
            </AppText>
          ) : null}
        </View>
      </View>
      <View style={styles.why}>
        <Icon name="sparkles" size={size.iconSm + 1} color="accent" strokeWidth={1.8} />
        <AppText variant="bodySm" color="inkSoft" style={styles.shrink}>
          {why}
        </AppText>
      </View>
    </Tap>
  );
}

/** A matched deal, as the coupon Explore shows, with WHA's reason for picking it. */
function DealResult({ deal, why }: { deal: Deal; why: string }) {
  return (
    <View style={styles.dealPick}>
      <Coupon big={deal.big} small={deal.small} onPress={() => openRef({ kind: 'service', id: deal.businessId }, 'ask')}>
        <AppText variant="rowTitle" weight="bold" numberOfLines={2}>
          {deal.title}
        </AppText>
        <AppText variant="bodySm" color="inkMuted" numberOfLines={1}>
          {deal.biz}
        </AppText>
        <AppText variant="caption" weight="semibold" color="warning">
          {deal.ends}
        </AppText>
      </Coupon>
      <View style={styles.why}>
        <Icon name="sparkles" size={size.iconSm + 1} color="accent" strokeWidth={1.8} />
        <AppText variant="bodySm" color="inkSoft" style={styles.shrink}>
          {why}
        </AppText>
      </View>
    </View>
  );
}

function Thumb({ icon, label, on, onPress }: { icon: 'thumbsUp' | 'thumbsDown'; label: string; on: boolean; onPress: () => void }) {
  return (
    <Tap onPress={onPress} accessibilityLabel={label} accessibilityState={{ selected: on }} style={[styles.thumb, on && styles.thumbOn]}>
      <Icon name={icon} size={size.iconSm + 2} strokeWidth={2.2} />
    </Tap>
  );
}

/** Expanding ring behind the mic while listening. */
function PulseRing({ delay }: { delay: number }) {
  const [v] = useState(() => new Animated.Value(0));
  useEffect(() => {
    const loop = Animated.loop(Animated.timing(v, { toValue: 1, duration: PULSE_MS, easing: Easing.out(Easing.ease), useNativeDriver: true }));
    const t = setTimeout(() => loop.start(), delay);
    return () => {
      clearTimeout(t);
      loop.stop();
    };
  }, [v, delay]);
  const style = { opacity: v.interpolate({ inputRange: [0, 1], outputRange: [0.55, 0] }), transform: [{ scale: v.interpolate({ inputRange: [0, 1], outputRange: [1, 1.9] }) }] };
  return <Animated.View pointerEvents="none" style={[styles.ring, style]} />;
}

/** Level meter under the mic; bars bounce while listening. */
function VoiceBars({ on }: { on: boolean }) {
  return (
    <View style={styles.bars} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {Array.from({ length: BARS }, (_, i) => (
        <Bar key={i} i={i} on={on} />
      ))}
    </View>
  );
}

function Bar({ i, on }: { i: number; on: boolean }) {
  const [v] = useState(() => new Animated.Value(0.35));
  useEffect(() => {
    if (!on) {
      v.setValue(1);
      return;
    }
    const half = (700 + (i % 5) * 120) / 2;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(v, { toValue: 1, duration: half, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
        Animated.timing(v, { toValue: 0.35, duration: half, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
      ]),
    );
    const t = setTimeout(() => loop.start(), i * 60);
    return () => {
      clearTimeout(t);
      loop.stop();
    };
  }, [on, i, v]);
  const color = on ? (i % 3 === 0 ? colors.accent : colors.borderBlue) : colors.border;
  return <Animated.View style={[styles.bar, { backgroundColor: color, transform: [{ scaleY: v }] }]} />;
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  shrink: { flexShrink: 1 },
  thread: { paddingTop: spacing.md, paddingHorizontal: gutter, paddingBottom: CHAT_PAD_BOTTOM, gap: spacing.xl },
  botRow: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.ml, marginTop: spacing.sm },
  bot: { width: BOT, height: BOT, borderRadius: BOT / 2, backgroundColor: colors.surfaceIce, alignItems: 'center', justifyContent: 'center' },
  greet: {
    flex: 1,
    backgroundColor: colors.surface,
    borderWidth: size.hairline,
    borderColor: colors.hairline,
    borderRadius: radius.x5,
    borderTopLeftRadius: radius.md,
    paddingVertical: spacing.ml,
    paddingHorizontal: spacing.xl,
  },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md },
  indent: { paddingLeft: BOT + spacing.ml },
  suggest: {
    height: size.chipMd,
    paddingHorizontal: spacing.xl,
    borderRadius: size.chipMd / 2,
    borderWidth: size.border,
    borderStyle: 'dashed',
    borderColor: colors.borderBlue,
    backgroundColor: colors.surface,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  pill: {
    height: size.chipSm,
    paddingHorizontal: spacing.lg,
    borderRadius: size.chipSm / 2,
    borderWidth: size.border,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  suggestions: { backgroundColor: colors.surface, borderWidth: size.border, borderColor: colors.border, borderRadius: radius.x4, paddingHorizontal: spacing.xl, marginBottom: spacing.md, ...shadows.card },
  suggestion: { flexDirection: 'row', alignItems: 'center', gap: spacing.ml, minHeight: size.touch },
  suggestionRule: { borderTopWidth: size.hairline, borderTopColor: colors.hairline },
  recent: { marginTop: spacing.ml },
  recentHead: { marginBottom: spacing.xs },
  recentRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.ml, paddingVertical: spacing.lg, borderBottomWidth: size.hairline, borderBottomColor: colors.border },
  turn: { gap: spacing.xl },
  mine: {
    alignSelf: 'flex-end',
    maxWidth: '80%',
    backgroundColor: colors.primary,
    borderRadius: radius.x5,
    borderBottomRightRadius: radius.md,
    paddingVertical: spacing.ml,
    paddingHorizontal: spacing.xl,
  },
  steps: { gap: spacing.sm, paddingTop: spacing.xxs, paddingHorizontal: spacing.xxs },
  step: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  mark: { width: size.icon, height: size.icon, alignItems: 'center', justifyContent: 'center' },
  summary: { flex: 1, paddingTop: spacing.xs },
  card: { backgroundColor: colors.surface, borderWidth: size.hairline, borderColor: colors.hairline, borderRadius: radius.x4, padding: spacing.lg, gap: spacing.ml },
  cardTop: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.lg },
  cardText: { flex: 1, minWidth: 0, gap: 3 },
  dealPick: { gap: spacing.ml },
  why: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.md, backgroundColor: colors.surfaceTint, borderRadius: radius.xl, paddingVertical: spacing.md, paddingHorizontal: spacing.ml },
  feedback: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  thumb: { width: size.chipMd, height: size.chipMd, borderRadius: size.chipMd / 2, borderWidth: size.border, borderColor: colors.border, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' },
  thumbOn: { borderColor: colors.ink },
  dock: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingTop: spacing.ml, paddingHorizontal: spacing.x2 },
  composer: {
    backgroundColor: colors.surface,
    borderWidth: size.border,
    borderColor: colors.border,
    borderRadius: radius.x9,
    paddingVertical: spacing.sm,
    paddingRight: spacing.sm,
    paddingLeft: spacing.x3,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    ...shadows.card,
  },
  input: { flex: 1, minWidth: 0, height: size.touch, padding: 0, fontFamily: fontFamily.body.regular, fontSize: fontSize.bodyLg, color: colors.ink, ...noFocusRing },
  voiceBtn: { width: size.chip, height: size.chip, borderRadius: size.chip / 2, backgroundColor: colors.surfaceIce, alignItems: 'center', justifyContent: 'center' },
  send: { width: size.touch, height: size.touch, borderRadius: size.touch / 2, alignItems: 'center', justifyContent: 'center' },
  transcript: { minHeight: spacing.x20 + 2 },
  micArea: { alignSelf: 'center', width: MIC_AREA, height: MIC_AREA, alignItems: 'center', justifyContent: 'center' },
  ring: { position: 'absolute', top: spacing.xl, left: spacing.xl, right: spacing.xl, bottom: spacing.xl, borderRadius: MIC_AREA / 2, backgroundColor: colors.accent },
  mic: { width: MIC, height: MIC, borderRadius: MIC / 2, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center', ...shadows.raised },
  bars: { alignSelf: 'center', height: BAR_H, flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  bar: { width: BAR_W, height: BAR_H, borderRadius: BAR_W / 2 },
});
