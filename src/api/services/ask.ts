import { api } from '../client';
import { deviceTimeZone, type Card, type DealCard, type Place } from './whatsOn';

/** How Ask WHA read a question; send it back as `context` so a follow-up narrows it. */
export type AskFilters = {
  understood: string;
  tab: 'all' | 'events' | 'services';
  lens: 'today' | 'weekend' | 'any';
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

/** Ask WHA — `POST /ask` (sign-in optional; 429 RATE_LIMITED when asked too often). */
export const askApi = {
  ask: (question: string, place: Place, context?: AskFilters | null, area?: string) =>
    api.post<AskResult>('/ask', { question, ...place, tz: deviceTimeZone(), area, context: context ?? undefined }),
};
