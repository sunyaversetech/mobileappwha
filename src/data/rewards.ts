import type { Href } from 'expo-router';
import type { ImageKey } from '@/assets/images';

export type DealStatus = 'Active' | 'Used' | 'Expired';

/** A deal the user has claimed (My deals). */
export type ClaimedDeal = {
  id: string;
  st: DealStatus;
  big: string;
  small: string;
  biz: string;
  title: string;
  note: string;
  soon?: boolean;
  code: string;
  img: ImageKey;
  href: Href;
};

export const MY_DEALS: ClaimedDeal[] = [
  { id: 'bb1', st: 'Active', big: '20%', small: 'off', biz: 'Fade Theory Barbers', title: '20% off your first cut', note: 'Ends 31 Dec', code: 'WHA-FADE20', img: 'barberShop', href: '/provider/s5' },
  { id: 'ev1', st: 'Active', big: 'A$10', small: 'off', biz: 'Albatross Live in Newcastle', title: 'Save A$10 on your order', note: 'Ends 10 Dec', soon: true, code: 'WHA-ALBA10', img: 'albatross', href: '/event/a' },
  { id: 'ms1', st: 'Active', big: '15%', small: 'off', biz: 'Kingston Remedial Massage', title: '15% off a 60-min remedial massage', note: 'Ends 20 Dec', code: 'WHA-KRM15', img: 'massageStudio', href: '/provider/s9' },
  { id: 'tn1', st: 'Used', big: 'FREE', small: 'Trial', biz: 'Ace Court Tennis', title: 'Free 30-min trial lesson', note: 'Redeemed 28 Nov', code: 'WHA-ACETRY', img: 'tennis', href: '/provider/s4' },
  { id: 'cl1', st: 'Used', big: '20%', small: 'off', biz: 'Sparkle & Shine Cleaning', title: '20% off your first clean', note: 'Redeemed 12 Nov', code: 'WHA-SHINE20', img: 'cleaning', href: '/provider/s3' },
  { id: 'ssa2', st: 'Expired', big: 'FREE', small: 'Samagri', biz: 'SSA PUJARI', title: 'Free puja samagri kit', note: 'Expired 30 Nov', code: 'WHA-KIT45', img: 'ssaPujari', href: '/provider/s1' },
];

export type PointsKind = 'earned' | 'pending' | 'used';
export type PointsEntry = { id: string; kind: PointsKind; pts: number; title: string; sub: string; date: string };

export const POINTS_HISTORY: PointsEntry[] = [
  { id: 'h5', kind: 'pending', pts: 93, title: 'Albatross Live in Newcastle', sub: '2 tickets · lands after the event on 14 Dec', date: '2 Dec' },
  { id: 'h4', kind: 'earned', pts: 30, title: 'Kids beginners (6–9)', sub: 'Ace Court Tennis', date: '28 Nov' },
  { id: 'h3', kind: 'used', pts: -500, title: 'Used on Skin fade', sub: 'Fade Theory Barbers · saved A$5.00', date: '28 Nov' },
  { id: 'h2', kind: 'earned', pts: 205, title: 'Ganesh Puja', sub: 'SSA PUJARI', date: '22 Nov' },
  { id: 'h1', kind: 'earned', pts: 154, title: 'Standard home clean', sub: 'Sparkle & Shine Cleaning', date: '9 Oct' },
  { id: 'h0', kind: 'earned', pts: 500, title: 'Private tennis lessons × 5', sub: 'Ace Court Tennis', date: '2 Oct' },
  { id: 'hx', kind: 'earned', pts: 851, title: 'Griha Pravesh Puja', sub: 'SSA PUJARI', date: '14 Sep' },
];

/** 100 points = A$1. */
export const pointsValue = (pts: number) => `A$${(pts / 100).toFixed(2)}`;
