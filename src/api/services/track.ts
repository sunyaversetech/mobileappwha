import { api } from '../client';

export type TrackEvent = 'view' | 'website' | 'call' | 'directions' | 'book_tap';
/** Where a business page was opened from (views only). */
export type TrackSource = 'explore' | 'ask' | 'deals' | 'search' | 'saved' | 'link' | 'other';

const SOURCES: TrackSource[] = ['explore', 'ask', 'deals', 'search', 'saved', 'link', 'other'];

/** A route param read as a source (anything else counts as `other`). */
export const asSource = (v: unknown): TrackSource => (SOURCES.includes(v as TrackSource) ? (v as TrackSource) : 'other');

/**
 * Counts page activity for the business's reports (`POST /track`). Best
 * effort: the server counts each person once a day per kind, and a failure
 * never reaches the person.
 */
export function track(businessId: string, event: TrackEvent, source?: TrackSource) {
  api.post('/track', { business_id: businessId, event, source: event === 'view' ? source : undefined }).catch(() => undefined);
}
