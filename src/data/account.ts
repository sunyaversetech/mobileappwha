import type { ImageKey } from '@/assets/images';

/** Past bookings waiting for a review. Done ids live in the store's `reviewed`. */
export type ReviewItem = { id: string; biz: string; svc: string; when: string; pro: string; init: string; img: ImageKey; focusY: number; serviceId: string };

export const REVIEW_ITEMS: ReviewItem[] = [
  { id: 'barber', biz: 'Fade Theory Barbers', svc: 'Skin fade', when: 'Sat, 28 Nov · 10:30 am', pro: 'Jay Tran', init: 'JT', img: 'barberShop', focusY: 45, serviceId: 's5' },
  { id: 'ssa', biz: 'SSA PUJARI', svc: 'Ganesh Puja', when: 'Sun, 22 Nov · 9:00 am', pro: 'Pt. Ramesh Sharma', init: 'RS', img: 'ssaPujari', focusY: 55, serviceId: 's1' },
];

export const REVIEW_KEYS = REVIEW_ITEMS.map((r) => r.id);

export const RATING_LABELS = ['', 'Terrible', 'Poor', 'Okay', 'Good', 'Excellent'];
export const GOOD_TAGS = ['On time', 'Friendly', 'Great result', 'Professional', 'Good value', 'Clean and tidy', 'Would book again'];
export const BAD_TAGS = ['Late', 'Rushed', 'Not as described', 'Poor result', 'Unfriendly', 'Overpriced', 'Hard to contact'];
