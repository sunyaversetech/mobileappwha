import type { ImageSource } from '@/assets/images';
import type { Deal } from './promos';

/** One bookable item on a business's menu. */
export type ProviderService = {
  id: string;
  name: string;
  dur: string;
  desc: string;
  price: number;
  /** Price is a starting price ("From A$…"). */
  from?: boolean;
  /** Group class (pick a session and players instead of a time). */
  group?: boolean;
};

export type ServiceGroup = { title: string; items: ProviderService[] };
export type TeamMember = { init: string; name: string; role: string };
export type GalleryShot = { img: ImageSource; title: string; tag: string; svc: string };

/** A business profile (TeamProvider) and what its booking steps need. */
export type Provider = {
  name: string;
  img: ImageSource | null;
  focusY: number;
  rating: string;
  reviews: number;
  meta: string;
  /** `mobile` comes to you; `venue` you visit them. */
  mode: 'mobile' | 'venue';
  open: { now: boolean; next: string };
  /** Opening hours Monday → Sunday. */
  hours: string[];
  suburbs: string[];
  travel: string;
  place: { title: string; sub: string };
  policy: string;
  /** Listing only: book on their own website. */
  listed?: boolean;
  website?: string;
  deals: Deal[];
  groups: ServiceGroup[];
  /** Services ticked when the page opens. */
  sel: string[];
  team: TeamMember[];
  about: string;
  area: string;
  times: string[];
  gallery?: GalleryShot[];
  includes?: string[];
  review?: { text: string; by: string };
};

export const DAY_NAMES = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

export const menuItems = (p: Provider) => p.groups.flatMap((g) => g.items);

/** 165 → "2 hrs 45 min". */
export const fmtMins = (mins: number) => {
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return [h ? `${h} ${h === 1 ? 'hr' : 'hrs'}` : '', m ? `${m} min` : ''].filter(Boolean).join(' ') || '1 hr';
};
