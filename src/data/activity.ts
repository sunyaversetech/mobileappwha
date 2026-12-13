import type { Href } from 'expo-router';
import type { ImageSource } from '@/assets/images';
import type { IconName } from '@/theme';

export type ActivityType = 'Tickets' | 'Bookings' | 'Classes';

/** One row in Activity (a ticket, booking or class). */
export type ActivityEntry = {
  id: string;
  up: boolean;
  grp: string;
  type: ActivityType;
  kind: string;
  status: string;
  title: string;
  meta: string;
  img?: ImageSource | null;
  focusY?: number;
  /** Category icon shown when there is no image. */
  icon?: IconName;
  href: Href;
  /** "Next up" card copy. */
  when?: string;
  cta?: string;
  /** Book-again target (past items). */
  again?: Href;
  /** Review key (past items that can be reviewed). */
  rid?: string;
  /** Stars already given. */
  given?: number;
  cancelled?: boolean;
};

export const ACTIVITY: ActivityEntry[] = [
  { id: 't-alb', up: true, grp: 'This week', type: 'Tickets', kind: 'Event ticket', status: '2 tickets', title: 'Albatross Live in Newcastle', meta: 'Mon 14 Dec · 6:00 pm · Hamilton Station Hotel', img: 'albatross', focusY: 30, href: '/ticket/a', when: 'Mon 14 Dec', cta: 'View tickets' },
  { id: 'b-puja', up: true, grp: 'This week', type: 'Bookings', kind: 'Booking', status: 'Confirmed', title: 'Satyanarayan Puja & Katha', meta: 'Thu 3 Dec · 9:00 am · SSA PUJARI', img: 'ssaPujari', focusY: 55, href: '/booking/ssa', when: 'Tomorrow', cta: 'View booking' },
  { id: 'b-clean', up: true, grp: 'This week', type: 'Bookings', kind: 'Booking', status: 'Confirmed', title: 'Standard home clean + oven', meta: 'Thu 3 Dec · 8:00 am · Sparkle & Shine Cleaning', img: 'cleaning', focusY: 40, href: '/booking/clean' },
  { id: 'b-barber', up: true, grp: 'This week', type: 'Bookings', kind: 'Booking', status: 'Confirmed', title: 'Skin fade', meta: 'Thu 3 Dec · 10:15 am · Fade Theory Barbers', img: 'barberShop', focusY: 45, href: '/booking/barber' },
  { id: 'c-tennis', up: true, grp: 'This week', type: 'Classes', kind: 'Group class', status: '1 player', title: 'Kids beginners (6–9)', meta: 'Tomorrow · Sat 5 Dec · 10:00 am · Ace Court Tennis', img: 'tennis', focusY: 35, href: '/booking/class' },
  { id: 't-owls', up: true, grp: 'Later', type: 'Tickets', kind: 'Partner ticket', status: 'Held by TixPoint', title: 'The Night Owls Live in Canberra', meta: 'Sat 19 Dec · 8:00 pm · Belconnen Community Centre', img: 'nightOwls', focusY: 22, href: '/event/c' },
  { id: 'p-barber', up: false, grp: 'November', type: 'Bookings', kind: 'Booking', status: 'Completed', title: 'Skin fade', meta: 'Sat 28 Nov · Fade Theory Barbers', img: 'barberShop', focusY: 45, href: '/booking/barber', again: '/provider/s5', rid: 'barber' },
  { id: 'p-puja', up: false, grp: 'November', type: 'Bookings', kind: 'Booking', status: 'Completed', title: 'Ganesh Puja', meta: 'Sun 22 Nov · SSA PUJARI', img: 'ssaPujari', focusY: 55, href: '/booking/ssa', again: '/provider/s1', rid: 'ssa' },
  { id: 'p-tennis', up: false, grp: 'November', type: 'Classes', kind: 'Group class', status: 'Attended', title: 'Kids beginners (6–9)', meta: 'Sat 28 Nov · Ace Court Tennis', img: 'tennis', focusY: 35, href: '/booking/class', again: '/provider/s4', rid: 'tennis', given: 5 },
  { id: 'p-clean', up: false, grp: 'October', type: 'Bookings', kind: 'Booking', status: 'Cancelled', title: 'Deep clean', meta: 'Fri 16 Oct · Sparkle & Shine Cleaning', img: 'cleaning', focusY: 40, href: '/booking/clean', again: '/provider/s3', cancelled: true },
];
