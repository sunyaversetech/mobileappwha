/** A confirmed service booking as shown on the Booking pass page. */
export type BookingPass = {
  ref: string;
  headline: string;
  dateLong: string;
  /** "9:00 – 11:00 am" */
  timeRange: string;
  duration: string;
  /** Catalog service id of the business (Book again, View business). */
  serviceId: string;
  /** Menu items to preselect when rescheduling. */
  services: string[];
  pro: string;
  proNote: string;
  where: { label: string; sub: string };
  itemsTitle: string;
  items: { name: string; sub: string; price: number }[];
  total: number;
  paidOn: string;
  notes: string;
  policy: string;
  /** Status suffix ("Tomorrow"). */
  when: string;
  group?: boolean;
};

/** Sample bookings from the design, keyed like their Activity links (/booking/ssa …). */
export const BOOKINGS: Record<string, BookingPass> = {
  ssa: {
    ref: 'WHA-20471',
    headline: 'Satyanarayan Puja & Katha',
    dateLong: 'Thursday, 3 December',
    timeRange: '9:00 – 11:00 am',
    duration: '2 hrs',
    serviceId: 's1',
    services: ['sat'],
    pro: 'Pt. Ramesh Sharma',
    proNote: 'Your pujari',
    where: { label: 'At your home', sub: '27 Bowman St, Macquarie ACT' },
    itemsTitle: 'Services',
    items: [{ name: 'Satyanarayan Puja & Katha', sub: '2 hrs', price: 201 }],
    total: 201,
    paidOn: 'paid 1 Dec',
    notes: 'Family names for sankalp: [names]. Parking in the driveway.',
    policy: 'Free cancellation up to 48 hours before. Later cancellations are charged 50%.',
    when: 'Tomorrow',
  },
  clean: {
    ref: 'WHA-20488',
    headline: 'Standard home clean + oven',
    dateLong: 'Thursday, 3 December',
    timeRange: '8:00 – 10:45 am',
    duration: '2 hrs 45 min',
    serviceId: 's3',
    services: ['std', 'oven'],
    pro: 'Maria Lopez',
    proNote: 'Your cleaner',
    where: { label: 'At your home', sub: '27 Bowman St, Macquarie ACT' },
    itemsTitle: 'Services',
    items: [
      { name: 'Standard home clean', sub: '2 hrs', price: 120 },
      { name: 'Oven clean', sub: 'Add-on · 45 min', price: 60 },
    ],
    total: 180,
    paidOn: 'paid 1 Dec',
    notes: 'Key in the lockbox. Friendly dog in the backyard.',
    policy: 'Free cancellation up to 24 hours before. Later cancellations are charged 50%.',
    when: 'Tomorrow',
  },
  barber: {
    ref: 'WHA-20530',
    headline: 'Skin fade',
    dateLong: 'Thursday, 3 December',
    timeRange: '10:15 – 11:00 am',
    duration: '45 min',
    serviceId: 's5',
    services: ['fade'],
    pro: 'Marco Rossi',
    proNote: 'Your barber',
    where: { label: 'Fade Theory Barbers', sub: '24 Lathlain St, Belconnen ACT' },
    itemsTitle: 'Services',
    items: [{ name: 'Skin fade', sub: '45 min', price: 50 }],
    total: 50,
    paidOn: 'paid 1 Dec',
    notes: 'Number 1 on the sides, keep the length on top.',
    policy: 'Free cancellation up to 4 hours before. No-shows are charged in full.',
    when: 'Tomorrow',
  },
  class: {
    ref: 'WHA-20502',
    headline: 'Kids beginners (6–9)',
    dateLong: 'Saturday, 5 December',
    timeRange: '10:00 – 11:00 am',
    duration: '1 hr · group class',
    serviceId: 's4',
    services: ['gk'],
    pro: 'Daniel Reyes',
    proNote: 'Head coach · 8 players max',
    where: { label: 'Woden Tennis Centre', sub: '9 Irving St, Phillip ACT' },
    itemsTitle: 'Class',
    items: [{ name: 'Kids beginners (6–9) · single class', sub: '1 player · Leo Morgan', price: 30 }],
    total: 30,
    paidOn: 'paid 1 Dec',
    notes: 'Bring a racquet and water.',
    policy: 'Cancel 24 hrs ahead for a make-up class in the same term.',
    when: 'In 3 days',
    group: true,
  },
};
