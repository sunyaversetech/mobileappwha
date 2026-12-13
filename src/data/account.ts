export const RATING_LABELS = ['', 'Terrible', 'Poor', 'Okay', 'Good', 'Excellent'];
export const GOOD_TAGS = ['On time', 'Friendly', 'Great result', 'Professional', 'Good value', 'Clean and tidy', 'Would book again'];
export const BAD_TAGS = ['Late', 'Rushed', 'Not as described', 'Poor result', 'Unfriendly', 'Overpriced', 'Hard to contact'];

export const REVIEW_MIN = 10;
export const REVIEW_MAX = 500;

/** A review comment: the picked tags lead ("On time, Friendly. Great cut"), since reviews only store text. */
export const reviewComment = (tags: string[], text: string) => [tags.join(', '), text.trim()].filter(Boolean).join('. ');

/** Splits a comment back into the known tags it starts with and the rest. */
export function splitReview(comment: string): { tags: string[]; text: string } {
  const known = new Set([...GOOD_TAGS, ...BAD_TAGS]);
  const dot = comment.indexOf('. ');
  const head = (dot < 0 ? comment : comment.slice(0, dot)).split(', ');
  if (!head.length || !head.every((t) => known.has(t))) return { tags: [], text: comment };
  return { tags: head, text: dot < 0 ? '' : comment.slice(dot + 2) };
}
