import type { AskFilters, AskResult } from '@/api/services/ask';
import type { IconName } from '@/theme';
import { toDeal, toFeedCard, type Deal, type FeedCard } from './feed';

/** One question in the thread, its answer (once it arrives) and how many steps are shown. */
export type AskTurn = { id: number; q: string; context: AskFilters | null; /** Search with exactly these filters (a filter was taken off). */ filters?: AskFilters; result?: AskResult; error?: unknown; step: number };

/** What the voice demo "hears" when the device has no speech recogniser. */
export const ASK_VOICE_DEMO = 'something fun for kids this weekend';

/** Starter chips: short label, the question it asks, and its icon. */
export const ASK_IDEAS: { label: string; q: string; icon: IconName }[] = [
  { label: 'Kids this weekend', q: 'Something fun for kids this weekend', icon: 'user' },
  { label: 'Live music tonight', q: 'Live music tonight under $30', icon: 'music' },
  { label: 'Barber on Saturday', q: 'Barber open Saturday near me', icon: 'scissors' },
  { label: 'Pujari', q: 'Pujari for a Griha Pravesh', icon: 'flame' },
  { label: 'Free events', q: 'Free events this weekend', icon: 'gift' },
  { label: 'Outdoor activities', q: 'Outdoor activities near me', icon: 'outdoors' },
];

/** A new turn; a follow-up carries the last answer's filters so it narrows them. */
export function addTurn(turns: AskTurn[], raw: string): AskTurn[] {
  const q = raw.trim();
  if (!q) return turns;
  const prev = turns[turns.length - 1];
  const context = [...turns].reverse().find((t) => t.result)?.result?.filters ?? null;
  return [...turns, { id: (prev?.id ?? 0) + 1, q, context, step: 0 }];
}

/** A turn that searches again with one filter taken off; it reads as what was removed. */
export function addWithoutTurn(turns: AskTurn[], pill: AskPill): AskTurn[] {
  const prev = turns[turns.length - 1];
  return [...turns, { id: (prev?.id ?? 0) + 1, q: `Without “${pill.label}”`, context: null, filters: pill.without, step: 0 }];
}

const CATEGORY_LABEL: Record<string, string> = {
  music: 'Music & nightlife',
  arts: 'Arts & culture',
  food: 'Food & drink',
  family: 'Family & kids',
  sports: 'Sports & fitness',
  festivals: 'Festivals',
  community: 'Community',
  beauty: 'Beauty & wellness',
  home: 'Home services',
  lessons: 'Lessons & classes',
  photography: 'Photography',
  religious: 'Religious & spiritual',
};
const SORT_LABEL: Record<AskFilters['sort'], string | null> = { rec: null, soon: 'Soonest first', near: 'Closest first', rate: 'Best rated', cheap: 'Cheapest first' };

/** One thing Ask WHA understood, and the filters without it. */
export type AskPill = { key: string; label: string; icon?: IconName; without: AskFilters };

/** What an answer's filters say, one pill each: search words, categories, the day, free, deals, top price and sort. */
export function filterPills(f: AskFilters): AskPill[] {
  const pills: AskPill[] = [];
  for (const w of f.keywords) pills.push({ key: `w:${w}`, label: w, icon: 'search', without: { ...f, keywords: f.keywords.filter((k) => k !== w) } });
  for (const c of f.categories) pills.push({ key: `c:${c}`, label: CATEGORY_LABEL[c] ?? c, icon: 'tag', without: { ...f, categories: f.categories.filter((k) => k !== c) } });
  const day = f.dates ? f.dates.label : f.lens === 'today' ? 'Today' : f.lens === 'weekend' ? 'This weekend' : null;
  if (day) pills.push({ key: 'day', label: day, icon: 'calendar', without: { ...f, lens: 'any', dates: null } });
  if (f.free_only) pills.push({ key: 'free', label: 'Free', without: { ...f, free_only: false } });
  if (f.deals_only) pills.push({ key: 'deals', label: 'Deals', without: { ...f, deals_only: false } });
  if (f.max_price != null) pills.push({ key: 'max', label: `Under A$${f.max_price}`, without: { ...f, max_price: null } });
  const sort = SORT_LABEL[f.sort];
  if (sort) pills.push({ key: 'sort', label: sort, without: { ...f, sort: 'rec' } });
  if (f.tab !== 'all') pills.push({ key: 'tab', label: f.tab === 'events' ? 'Events only' : 'Services only', without: { ...f, tab: 'all' } });
  return pills;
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
