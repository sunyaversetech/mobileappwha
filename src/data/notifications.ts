import type { Href } from 'expo-router';
import type { IconName } from '@/theme';
import type { AccountKey } from '@/store/AppStore';

export type Notification = { id: string; g: 'Today' | 'Earlier'; icon: IconName; title: string; body: string; time: string; href: Href; fresh?: boolean };

const PERSONAL: Notification[] = [
  { id: 'n1', g: 'Today', icon: 'calendar', title: 'Your booking is tomorrow', body: 'Satyanarayan Puja & Katha with SSA PUJARI · Thu 3 Dec, 9:00 am', time: '2 hours ago', href: '/booking/ssa', fresh: true },
  { id: 'n2', g: 'Today', icon: 'tag', title: 'Deal ending soon', body: 'Save A$10 on your order for Albatross Live in Newcastle ends 10 Dec.', time: '5 hours ago', href: '/deals', fresh: true },
  { id: 'n3', g: 'Today', icon: 'star', title: 'How was your skin fade?', body: 'Rate Fade Theory Barbers and help others choose.', time: '8 hours ago', href: '/to-review', fresh: true },
  { id: 'n4', g: 'Earlier', icon: 'points', title: '30 points landed', body: 'From Kids beginners (6–9) at Ace Court Tennis. You now have 1,240 points.', time: 'Sat 28 Nov', href: '/rewards' },
  { id: 'n5', g: 'Earlier', icon: 'ticket', title: 'Tickets on sale now', body: 'The Night Owls Live in Canberra · Sat 19 Dec. You asked us to remind you.', time: 'Fri 27 Nov', href: '/event/c' },
  { id: 'n6', g: 'Earlier', icon: 'check', title: 'Booking confirmed', body: 'Standard home clean + oven with Sparkle & Shine Cleaning · Thu 3 Dec, 8:00 am', time: 'Wed 25 Nov', href: '/booking/clean' },
];

const BUSINESS: Record<Exclude<AccountKey, 'personal'>, Notification[]> = {
  barber: [
    { id: 'b1', g: 'Today', icon: 'calendar', title: 'New booking', body: 'Alex M. booked a Skin fade with Marco Rossi · Today, 10:15 am · paid in app', time: '20 min ago', href: '/bookings', fresh: true },
    { id: 'b2', g: 'Today', icon: 'tag', title: 'Deal redeemed', body: 'WHA-FADE20 (20% off your first cut) was scanned for Alex M.', time: '1 hour ago', href: { pathname: '/catalog', params: { tab: 'Deals' } }, fresh: true },
    { id: 'b3', g: 'Today', icon: 'star', title: 'New 5★ review', body: 'Liam T.: “Jay is a legend. Cleanest fade I’ve had in Canberra.”', time: '3 hours ago', href: '/biz/reviews', fresh: true },
    { id: 'b4', g: 'Earlier', icon: 'check', title: 'Booking cancelled', body: 'Chris D. cancelled Men’s haircut · Today, 3:00 pm. The slot is open again.', time: 'Yesterday', href: '/bookings' },
    { id: 'b5', g: 'Earlier', icon: 'points', title: 'Payout sent', body: 'A$968.20 is on its way to your account ending 4821.', time: 'Mon 30 Nov', href: '/biz/earnings' },
    { id: 'b6', g: 'Earlier', icon: 'ticket', title: '3 tickets sold', body: 'Fade Masterclass for beginners · Sat 12 Dec. 9 of 12 spots left.', time: 'Sun 29 Nov', href: { pathname: '/catalog', params: { tab: 'Events' } } },
  ],
  massage: [
    { id: 'm1', g: 'Today', icon: 'tag', title: 'Deal redeemed', body: 'WHA-KRM15 (15% off a 60-min massage) was scanned for Alex M.', time: '2 hours ago', href: { pathname: '/catalog', params: { tab: 'Deals' } }, fresh: true },
    { id: 'm2', g: 'Today', icon: 'star', title: 'New 5★ review', body: 'Mei L.: “Best remedial massage in Kingston.”', time: '5 hours ago', href: '/biz/reviews', fresh: true },
    { id: 'm3', g: 'Earlier', icon: 'check', title: '74 website taps this week', body: 'Up 9% on last week. People are finding you in Explore.', time: 'Mon 30 Nov', href: '/biz/earnings' },
  ],
  new: [
    { id: 'w1', g: 'Today', icon: 'check', title: 'Finish setting up to go live', body: 'Add your contact details, photos and ID, then request verification.', time: 'Just now', href: '/biz-setup', fresh: true },
    { id: 'w2', g: 'Today', icon: 'star', title: 'Welcome to WHA for business', body: 'Your business dashboard is ready. Add services, events and deals any time.', time: 'Just now', href: '/home', fresh: true },
  ],
};

export const notificationsFor = (account: AccountKey) => (account === 'personal' ? PERSONAL : BUSINESS[account]);

export const isUnread = (n: Notification, seen: Record<string, boolean>) => !!n.fresh && !seen[n.id];

export const unreadCount = (account: AccountKey, seen: Record<string, boolean>) => notificationsFor(account).filter((n) => isUnread(n, seen)).length;
