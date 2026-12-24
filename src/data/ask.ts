import type { AskFilters, AskResult } from '@/api/services/ask';
import type { IconName } from '@/theme';
import { toDeal, toFeedCard, type Deal, type FeedCard } from './feed';

/** One question in the thread, its answer (once it arrives) and how many steps are shown. */
export type AskTurn = { id: number; q: string; context: AskFilters | null; result?: AskResult; error?: unknown; step: number };

/** What the voice demo "hears" when the device has no speech recogniser. */
export const ASK_VOICE_DEMO = 'something fun for kids this weekend';

/** Starter chips: short label, the question it asks, and its icon. */
export const ASK_IDEAS: { label: string; q: string; icon: IconName }[] = [
  { label: 'Kids this weekend', q: 'Something fun for kids this weekend', icon: 'user' },
  { label: 'Live music tonight', q: 'Live music tonight under $30', icon: 'music' },
  { label: 'Barber on Saturday', q: 'Barber open Saturday near me', icon: 'scissors' },
  { label: 'Pujari', q: 'Pujari for a Griha Pravesh', icon: 'flame' },
];

/** A new turn; a follow-up carries the last answer's filters so it narrows them. */
export function addTurn(turns: AskTurn[], raw: string): AskTurn[] {
  const q = raw.trim();
  if (!q) return turns;
  const prev = turns[turns.length - 1];
  const context = [...turns].reverse().find((t) => t.result)?.result?.filters ?? null;
  return [...turns, { id: (prev?.id ?? 0) + 1, q, context, step: 0 }];
}

/** One pick in an answer: an event or business card, or a deal. */
export type AskPick = { why: string } & ({ kind: 'card'; card: FeedCard } | { kind: 'deal'; deal: Deal });

/** What a turn shows: progress lines, the picks in order and the summary. */
export function turnView(t: AskTurn) {
  if (!t.result) return { lines: [`Understanding “${t.q}”`], done: false, picks: [] as AskPick[], summary: '', follow: [] as string[] };
  const lines = t.result.steps;
  return {
    lines: lines.slice(0, Math.min(t.step + 1, lines.length)),
    done: t.step >= lines.length,
    picks: t.result.picks.map((p): AskPick => (p.card.kind === 'deal' ? { kind: 'deal', deal: toDeal(p.card), why: p.why } : { kind: 'card', card: toFeedCard(p.card), why: p.why })),
    summary: t.result.summary,
    follow: t.result.follow_ups,
  };
}
