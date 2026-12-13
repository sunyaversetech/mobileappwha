/** An app-only deal from an organiser or business: shown as a coupon, claimed for a code. */
export type Deal = { id: string; big: string; small: string; tag: string; title: string; terms: string; ends: string; left?: string; code: string };
