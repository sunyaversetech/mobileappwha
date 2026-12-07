/** An app-only deal from an organiser or business: shown as a coupon, claimed for a code. */
export type Deal = { id: string; big: string; small: string; tag: string; title: string; terms: string; ends: string; left?: string; code: string };

/** Where a promo code is being used: a provider kind or `ev-<eventId>`. */
export type PromoContext = {
  biz: string;
  /** Subtotal of the items the code can discount (A$). */
  items: number;
  /** Add-on names in a service booking. */
  addons?: string[];
  /** General admission tickets in an event order. */
  ga?: number;
};

type Promo = { biz: string; name: string; pct?: number; amt?: number; min?: number; minGa?: number; need?: string; used?: boolean; fail?: string; title?: string };

const PROMOS: Record<string, Promo> = {
  'WHA-FADE20': { biz: 'barber', name: 'Fade Theory Barbers', pct: 20, title: '20% off your first cut' },
  'WHA-EARLY10': { biz: 'barber', name: 'Fade Theory Barbers', amt: 10, min: 40, title: 'A$10 off before 11 am' },
  'WHA-LOYAL5': { biz: 'barber', name: 'Fade Theory Barbers', fail: 'Book 4 cuts through WHA first. This would be your 2nd.' },
  'WHA-SSA20': { biz: 'ssa', name: 'SSA PUJARI', amt: 20, min: 150, title: 'A$20 off any home puja' },
  'WHA-KIT45': { biz: 'ssa', name: 'SSA PUJARI', amt: 45, need: 'Puja samagri kit', title: 'Free puja samagri kit' },
  'WHA-LUMEN15': { biz: 'photo', name: 'Lumen Photography', pct: 15, title: '15% off your first session' },
  'WHA-LUMEN10X': { biz: 'photo', name: 'Lumen Photography', fail: 'Only with an event booking of 2 hrs or more.' },
  'WHA-SHINE20': { biz: 'clean', name: 'Sparkle & Shine Cleaning', used: true },
  'WHA-MID15': { biz: 'clean', name: 'Sparkle & Shine Cleaning', fail: 'Only for Tuesday or Wednesday bookings. Yours is on a Thursday.' },
  'WHA-ACETRY': { biz: 'tennis', name: 'Ace Court Tennis', used: true },
  'WHA-TERM10': { biz: 'tennis', name: 'Ace Court Tennis', fail: 'Only for a full 10-lesson term booking.' },
  'WHA-KRM15': { biz: 'massage', name: 'Kingston Remedial Massage', pct: 15, title: '15% off a 60-min massage' },
  'WHA-ALBA10': { biz: 'ev-a', name: 'Albatross Live in Newcastle', amt: 10, title: 'Save A$10 on your order' },
  'WHA-CREW4': { biz: 'ev-a', name: 'Albatross Live in Newcastle', minGa: 4, amt: 20, title: 'A$20 off 4 or more GA tickets' },
  'WHA-OWLS': { biz: 'ev-c', name: 'The Night Owls Live in Canberra' },
  'WHA-FIRST10': { biz: 'ev-e14', name: 'Craft Beer & Cider Festival', amt: 10, title: 'Save A$10 when tickets go live' },
};

export type PromoResult = { ok: true; code: string; off: number; title: string } | { ok: false; msg: string };

/** Validate a promo code against a booking or order, with the design's error copy. */
export function promoCheck(raw: string, ctx: PromoContext, usedCodes: Record<string, boolean> = {}): PromoResult {
  const code = raw.trim().toUpperCase();
  const p = PROMOS[code];
  if (!code) return { ok: false, msg: 'Enter a promo code.' };
  if (!p) return { ok: false, msg: 'This code isn’t valid. Check it and try again.' };
  if (p.biz !== ctx.biz) return { ok: false, msg: `This code is for ${p.name}, not this booking.` };
  if (p.used || usedCodes[code]) return { ok: false, msg: 'You’ve already used this code. Each deal works once per person.' };
  if (p.fail) return { ok: false, msg: p.fail };
  if (p.minGa && (ctx.ga ?? 0) < p.minGa) return { ok: false, msg: `Needs ${p.minGa} or more General admission tickets in one order.` };
  if (p.min && ctx.items < p.min) return { ok: false, msg: `Spend at least A$${p.min} to use this code.` };
  if (p.need && !(ctx.addons ?? []).includes(p.need)) return { ok: false, msg: `Add the ${p.need.toLowerCase()} to your booking to use this code.` };
  const off = Math.min(ctx.items, p.pct ? Math.round(ctx.items * p.pct) / 100 : (p.amt ?? 0));
  return { ok: true, code, off, title: p.title ?? '' };
}

/** Claimed codes that could apply to this context (chips under the promo field). */
export const codesFor = (biz: string) => Object.keys(PROMOS).filter((c) => PROMOS[c].biz === biz && !PROMOS[c].used && !PROMOS[c].fail);
