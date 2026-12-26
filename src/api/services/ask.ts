import { api } from '../client';
import { deviceTimeZone, type Card, type DealCard, type Place } from './whatsOn';

/** How Ask WHA read a question; send it back as `context` so a follow-up narrows it. */
export type AskFilters = {
  understood: string;
  tab: 'all' | 'events' | 'services';
  lens: 'today' | 'weekend' | 'any';
  /** Other days ("tomorrow", "next week"): local dates, both included, and how to say them. */
  dates?: { from: string; to: string; label: string } | null;
  categories: string[];
  free_only: boolean;
  in_app_only: boolean;
  deals_only: boolean;
  max_price: number | null;
  sort: 'rec' | 'soon' | 'near' | 'rate' | 'cheap';
  keywords: string[];
};

export type AskResult = {
  question: string;
  understood: string;
  /** Progress lines ("Understood: …", "Searching …", …). */
  steps: string[];
  filters: AskFilters;
  /** Deals come back as deal cards when the question asks for deals. */
  picks: { card: Card | DealCard; why: string }[];
  summary: string;
  follow_ups: string[];
  /** Nothing matched exactly, so the search was widened. */
  relaxed: boolean;
};

/** A name to offer while typing: an upcoming event or a business. */
export type AskSuggestion = { text: string; kind: 'event' | 'service' };

/** Ask WHA — `POST /ask` (sign-in optional; 429 RATE_LIMITED when asked too often). */
export const askApi = {
  /** `filters` searches with exactly those filters (one taken off an earlier answer) instead of reading the question. */
  ask: (question: string, place: Place, context?: AskFilters | null, area?: string, filters?: AskFilters) =>
    api.post<AskResult>('/ask', { question, ...place, tz: deviceTimeZone(), area, context: context ?? undefined, filters }),
  /** Names that start like what's typed, six at most (`GET /search/suggest`). */
  suggest: (q: string) => api.get<{ suggestions: AskSuggestion[] }>('/search/suggest', { q, tz: deviceTimeZone() }).then((r) => r.suggestions),
};
