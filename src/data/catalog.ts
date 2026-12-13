import type { ImageKey } from '@/assets/images';
import type { IconName } from '@/theme';

/** How an event sells entry; picks the EventDetail variant and checkout flow. */
export type Ticketing = 'paid' | 'external' | 'registration' | 'presale';
/** Which provider template a service uses (TeamProvider variants). */
export type ProviderKind = 'ssa' | 'clean' | 'tennis' | 'barber' | 'photo' | 'massage';

export type EventItem = {
  id: string;
  ev: true;
  dt: string;
  start: Date;
  group: string;
  type: string;
  title: string;
  place: string;
  lat: number;
  lng: number;
  num: number;
  ticketing: Ticketing;
  featured?: boolean;
  img?: ImageKey;
  focusY?: number;
};

export type ServiceItem = {
  id: string;
  ev: false;
  group: string;
  type: string;
  title: string;
  meta: string;
  rating: string;
  reviews: number;
  lat: number;
  lng: number;
  num: number;
  price: string;
  mobile: boolean;
  provider: ProviderKind;
  listed?: boolean;
  featured?: boolean;
  img?: ImageKey;
  focusY?: number;
};

export type CatalogItem = EventItem | ServiceItem;

type RawEvent = Omit<EventItem, 'ev' | 'start'>;

const RAW_EVENTS: RawEvent[] = [
  { id: 'a', featured: true, dt: '2026-12-14T18:00', group: 'Music', type: 'Concert', title: 'Albatross Live in Newcastle', place: 'The Hamilton Station Hotel, Newcastle', lat: -32.92, lng: 151.748, num: 45, ticketing: 'paid', img: 'albatross', focusY: 30 },
  { id: 'b', dt: '2026-12-04T17:00', group: 'Community', type: 'Language meetup', title: 'Mandarin Social Lounge', place: 'black vc Coworking Space, Civic', lat: -35.279, lng: 149.129, num: 15, ticketing: 'paid' },
  { id: 'c', featured: true, dt: '2026-12-19T20:00', group: 'Music', type: 'Concert', title: 'The Night Owls Live in Canberra', place: 'Lonsdale Street Social, Braddon', lat: -35.271, lng: 149.134, num: 59, ticketing: 'external', img: 'nightOwls', focusY: 22 },
  { id: 'd', dt: '2026-12-13T10:00', group: 'Community', type: 'Community day', title: 'Belconnen Community Day', place: 'Belconnen Community Centre, Belconnen', lat: -35.24, lng: 149.067, num: 0, ticketing: 'registration' },
  { id: 'e5', img: 'eventNightMarket', dt: '2026-12-04T17:00', group: 'Food', type: 'Night market', title: 'Twilight Night Market', place: 'Kingston Foreshore, Kingston', lat: -35.315, lng: 149.146, num: 0, ticketing: 'registration' },
  { id: 'e6', img: 'eventCarols', dt: '2026-12-20T19:30', group: 'Family', type: 'Carols', title: 'Christmas Carols by Candlelight', place: 'Commonwealth Park, Parkes', lat: -35.288, lng: 149.137, num: 0, ticketing: 'registration' },
  { id: 'e7', img: 'eventDiwali', featured: true, dt: '2026-12-12T11:00', group: 'Festivals', type: 'Cultural festival', title: 'Diwali Mela & Food Fair', place: 'EPIC Showground, Mitchell', lat: -35.215, lng: 149.13, num: 10, ticketing: 'paid' },
  { id: 'e8', dt: '2026-12-10T20:00', group: 'Nightlife', type: 'Comedy', title: 'Stand-up Comedy Night', place: 'The Laugh Room, Civic', lat: -35.2805, lng: 149.131, num: 25, ticketing: 'external' },
  { id: 'e9', img: 'eventJazz', dt: '2026-12-06T15:00', group: 'Music', type: 'Jazz', title: 'Summer Jazz in the Park', place: 'Glebe Park, Civic', lat: -35.278, lng: 149.133, num: 0, ticketing: 'registration' },
  { id: 'e10', dt: '2026-12-05T10:00', group: 'Arts', type: 'Workshop', title: 'Watercolour Workshop for Beginners', place: 'Paper & Pigment Studio, Manuka', lat: -35.32, lng: 149.135, num: 65, ticketing: 'paid' },
  { id: 'e11', dt: '2026-12-13T07:00', group: 'Sports', type: 'Fun run', title: 'Lakeside Fun Run 5K', place: 'Regatta Point, Parkes', lat: -35.29, lng: 149.12, num: 30, ticketing: 'paid' },
  { id: 'e12', dt: '2026-12-21T10:30', group: 'Family', type: 'Kids show', title: 'Kids Science Holiday Show', place: 'National Science Hall, Parkes', lat: -35.2985, lng: 149.129, num: 18, ticketing: 'paid' },
  { id: 'e13', dt: '2026-12-05T21:00', group: 'Nightlife', type: 'DJ night', title: 'Rooftop DJ Sessions', place: 'Skyline Rooftop, Braddon', lat: -35.272, lng: 149.135, num: 20, ticketing: 'external' },
  { id: 'e14', img: 'eventCraftBeer', featured: true, dt: '2026-12-12T12:00', group: 'Food', type: 'Festival', title: 'Craft Beer & Cider Festival', place: 'Capital Brewing Yard, Fyshwick', lat: -35.33, lng: 149.17, num: 39, ticketing: 'presale' },
  { id: 'e15', dt: '2026-12-09T19:00', group: 'Arts', type: 'Poetry', title: 'Open Mic Poetry Night', place: 'Word & Brew Café, Queanbeyan', lat: -35.353, lng: 149.234, num: 0, ticketing: 'registration' },
  { id: 'e16', dt: '2026-12-31T20:00', group: 'Festivals', type: 'New Year’s Eve', title: 'NYE Fireworks Harbour Cruise', place: 'King Street Wharf, Sydney', lat: -33.857, lng: 151.21, num: 149, ticketing: 'external' },
  { id: 'e17', dt: '2026-12-05T06:30', group: 'Sports', type: 'Yoga', title: 'Sunrise Yoga by the Lake', place: 'Weston Park, Yarralumla', lat: -35.3, lng: 149.1, num: 15, ticketing: 'paid' },
  { id: 'e18', img: 'eventStreetFood', dt: '2026-12-11T17:30', group: 'Food', type: 'Street food', title: 'Asian Street Food Night', place: 'Gungahlin Town Square, Gungahlin', lat: -35.184, lng: 149.133, num: 0, ticketing: 'registration' },
  { id: 'e19', dt: '2026-12-17T19:00', group: 'Arts', type: 'Film', title: 'Indie Film Screening & Q&A', place: 'Capital Picture House, Civic', lat: -35.2795, lng: 149.1305, num: 22, ticketing: 'paid' },
  { id: 'e20', img: 'eventMovieNight', dt: '2026-12-19T20:00', group: 'Family', type: 'Outdoor cinema', title: 'Family Movie Night under the Stars', place: 'Tuggeranong Town Park, Tuggeranong', lat: -35.415, lng: 149.068, num: 0, ticketing: 'registration' },
];

const parseLocal = (dt: string) => {
  const [y, m, d] = dt.slice(0, 10).split('-').map(Number);
  const [hh, mm] = dt.slice(11).split(':').map(Number);
  return new Date(y, m - 1, d, hh, mm);
};

export const events: EventItem[] = RAW_EVENTS.map((e) => ({ ...e, ev: true, start: parseLocal(e.dt) }));

export const services: ServiceItem[] = (
  [
    { id: 's1', featured: true, rating: '4.9', reviews: 128, group: 'Religious', type: 'Pujari', title: 'SSA PUJARI', meta: 'Pujari services · Canberra', lat: -35.2809, lng: 149.13, price: 'From A$151', num: 151, mobile: true, provider: 'ssa', img: 'ssaPujari', focusY: 55 },
    { id: 's3', rating: '4.8', reviews: 92, group: 'Cleaning', type: 'Home cleaning', title: 'Sparkle & Shine Cleaning', meta: 'Solo cleaner · Belconnen', lat: -35.2389, lng: 149.0656, price: 'From A$120', num: 120, mobile: true, provider: 'clean', img: 'cleaning', focusY: 40 },
    { id: 's5', featured: true, rating: '4.6', reviews: 213, group: 'Beauty', type: 'Barber', title: 'Fade Theory Barbers', meta: 'Haircuts, fades & beards · Belconnen', lat: -35.2385, lng: 149.066, price: 'From A$25', num: 25, mobile: false, provider: 'barber', img: 'barberShop', focusY: 45 },
    { id: 's4', featured: true, rating: '4.9', reviews: 57, group: 'Fitness', type: 'Tennis', title: 'Ace Court Tennis', meta: 'Private lessons & classes · Woden', lat: -35.345, lng: 149.09, price: 'From A$30', num: 30, mobile: false, provider: 'tennis', img: 'tennis', focusY: 35 },
    { id: 's6', rating: '4.5', reviews: 148, group: 'Beauty', type: 'Nails', title: 'Polished Nail Bar', meta: 'Gel, acrylic & nail art · Gungahlin', lat: -35.1835, lng: 149.134, price: 'From A$45', num: 45, mobile: false, provider: 'barber' },
    { id: 's7', rating: '4.8', reviews: 39, group: 'Beauty', type: 'Makeup artist', title: 'Glow by Sana', meta: 'Bridal & party makeup · Canberra', lat: -35.265, lng: 149.12, price: 'From A$180', num: 180, mobile: true, provider: 'clean' },
    { id: 's8', rating: '4.9', reviews: 71, group: 'Celebrations', type: 'Mehndi', title: 'Henna by Riya', meta: 'Bridal & festival henna · Canberra', lat: -35.255, lng: 149.09, price: 'From A$60', num: 60, mobile: true, provider: 'clean' },
    { id: 's9', listed: true, rating: '4.4', reviews: 186, group: 'Beauty', type: 'Massage', title: 'Kingston Remedial Massage', meta: 'Remedial & relaxation · Kingston', lat: -35.316, lng: 149.144, price: 'From A$90', num: 90, mobile: false, provider: 'massage', img: 'massageStudio', focusY: 55 },
    { id: 's10', rating: '4.7', reviews: 102, group: 'Fitness', type: 'Yoga', title: 'Braddon Yoga Loft', meta: 'Drop-in & term classes · Braddon', lat: -35.2716, lng: 149.136, price: 'From A$25', num: 25, mobile: false, provider: 'tennis' },
    { id: 's11', rating: '4.6', reviews: 33, group: 'Fitness', type: 'Personal training', title: 'Fit with Josh PT', meta: '1:1 and small groups · Dickson', lat: -35.2505, lng: 149.1396, price: 'From A$70', num: 70, mobile: true, provider: 'clean' },
    { id: 's12', rating: '4.8', reviews: 45, group: 'Lessons', type: 'Tutoring', title: 'Bright Minds Tutoring', meta: 'Maths & English, Years 3–12 · Kaleen', lat: -35.2186, lng: 149.1046, price: 'From A$55', num: 55, mobile: true, provider: 'clean' },
    { id: 's13', listed: true, rating: '4.5', reviews: 28, group: 'Lessons', type: 'Music lessons', title: 'Dickson School of Music', meta: 'Piano & guitar lessons · Dickson', lat: -35.25, lng: 149.141, price: 'From A$45', num: 45, mobile: false, provider: 'massage' },
    { id: 's14', rating: '4.7', reviews: 120, group: 'Lessons', type: 'Swimming', title: 'Splash Kids Swim School', meta: 'Kids swimming classes · Tuggeranong', lat: -35.4155, lng: 149.067, price: 'From A$22', num: 22, mobile: false, provider: 'tennis' },
    { id: 's15', featured: true, rating: '4.9', reviews: 52, group: 'Photography', type: 'Photographer', title: 'Lumen Photography', meta: 'Events, family & portraits · Canberra', lat: -35.28, lng: 149.11, price: 'From A$180', num: 180, mobile: true, provider: 'photo', img: 'photoStudio', focusY: 45 },
    { id: 's16', listed: true, rating: '4.3', reviews: 77, group: 'Celebrations', type: 'Catering', title: 'Spice Route Catering', meta: 'Indian catering for events · Mitchell', lat: -35.215, lng: 149.129, price: 'From A$25 pp', num: 25, mobile: true, provider: 'massage' },
    { id: 's17', rating: '4.6', reviews: 41, group: 'Celebrations', type: 'DJ', title: 'DJ Nova Events', meta: 'Weddings & parties · Canberra', lat: -35.27, lng: 149.1, price: 'From A$400', num: 400, mobile: true, provider: 'clean' },
    { id: 's18', listed: true, rating: '4.2', reviews: 66, group: 'Home', type: 'Handyman', title: 'Fix-It Fred Handyman', meta: 'Repairs & odd jobs · Woden', lat: -35.346, lng: 149.086, price: 'From A$85', num: 85, mobile: true, provider: 'massage' },
    { id: 's19', rating: '4.5', reviews: 58, group: 'Home', type: 'Gardening', title: 'Green Thumb Garden Care', meta: 'Mowing, weeding & tidy-ups · Gungahlin', lat: -35.183, lng: 149.132, price: 'From A$60', num: 60, mobile: true, provider: 'clean' },
    { id: 's20', listed: true, rating: '4.4', reviews: 84, group: 'Cleaning', type: 'Car detailing', title: 'Gloss Boss Mobile Detailing', meta: 'Inside & out at your place · Queanbeyan', lat: -35.3533, lng: 149.2343, price: 'From A$99', num: 99, mobile: true, provider: 'massage' },
  ] satisfies Omit<ServiceItem, 'ev'>[]
).map((s) => ({ ...s, ev: false as const }));

export const catalog: CatalogItem[] = [...events, ...services];
export const byId = (id?: string | string[]) => catalog.find((it) => it.id === (Array.isArray(id) ? id[0] : id));
export const eventById = (id?: string | string[]) => events.find((it) => it.id === (Array.isArray(id) ? id[0] : id));
export const serviceById = (id?: string | string[]) => services.find((it) => it.id === (Array.isArray(id) ? id[0] : id));

/** Category icon for an item's group. */
export const groupIcon: Record<string, IconName> = {
  Music: 'music',
  Arts: 'palette',
  Festivals: 'party',
  Food: 'food',
  Nightlife: 'moon',
  Community: 'community',
  Sports: 'ball',
  Family: 'heartFamily',
  Beauty: 'drop',
  Cleaning: 'cleaning',
  Fitness: 'activity',
  Lessons: 'graduation',
  Religious: 'temple',
  Photography: 'cameraAlt',
  Home: 'wrench',
  Celebrations: 'party',
};

/** Filter-sheet categories and the item groups they cover. */
export const CATEGORIES = [
  'Music & nightlife',
  'Arts & culture',
  'Food & drink',
  'Family & kids',
  'Sports & fitness',
  'Festivals & celebrations',
  'Community',
  'Beauty & wellness',
  'Home & cleaning',
  'Lessons & classes',
  'Photography',
  'Religious & spiritual',
] as const;

export const groupCategory: Record<string, (typeof CATEGORIES)[number]> = {
  Music: 'Music & nightlife',
  Nightlife: 'Music & nightlife',
  Arts: 'Arts & culture',
  Food: 'Food & drink',
  Family: 'Family & kids',
  Sports: 'Sports & fitness',
  Fitness: 'Sports & fitness',
  Festivals: 'Festivals & celebrations',
  Celebrations: 'Festivals & celebrations',
  Community: 'Community',
  Beauty: 'Beauty & wellness',
  Cleaning: 'Home & cleaning',
  Home: 'Home & cleaning',
  Lessons: 'Lessons & classes',
  Photography: 'Photography',
  Religious: 'Religious & spiritual',
};

// ---------- time & distance helpers (the design freezes "now" to Fri 4 Dec 2026, 5:30 pm) ----------

export const NOW = new Date(2026, 11, 4, 17, 30);
export const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
export const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export const MONTHS_LONG = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

export const fmtTime = (d: Date) => `${d.getHours() % 12 || 12}:${String(d.getMinutes()).padStart(2, '0')} ${d.getHours() < 12 ? 'am' : 'pm'}`;
export const fmtWhen = (d: Date) => `${WEEKDAYS[d.getDay()].slice(0, 3)}, ${d.getDate()} ${MONTHS[d.getMonth()]}, ${fmtTime(d)}`;
export const fmtDay = (d: Date) => `${WEEKDAYS[d.getDay()].slice(0, 3)} ${d.getDate()} ${MONTHS[d.getMonth()]}`;
export const dayNum = (d: Date) => String(d.getDate()).padStart(2, '0');
export const monUpper = (d: Date) => MONTHS[d.getMonth()].toUpperCase();
/** Whole days from today to `d` (0 = today, negative = past). */
export const dayOffset = (d: Date, from: Date = new Date()) =>
  Math.round((new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime() - new Date(from.getFullYear(), from.getMonth(), from.getDate()).getTime()) / 864e5);

export type GeoPoint = { lat: number; lng: number };
export const CANBERRA: GeoPoint & { name: string } = { name: 'Canberra', lat: -35.2809, lng: 149.13 };

export const km = (a: GeoPoint, b: GeoPoint) => {
  const R = 6371;
  const r = Math.PI / 180;
  const dLa = (b.lat - a.lat) * r;
  const dLo = (b.lng - a.lng) * r;
  const x = Math.sin(dLa / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dLo / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(x));
};
export const fmtKm = (d: number) => (d < 1 ? 'Under 1 km' : `${Math.round(d)} km`);
export const suburb = (place: string) => place.split(', ').pop() ?? place;
export const metaSuburb = (meta: string) => meta.split(' · ').pop() ?? meta;
export const priceLabel = (it: CatalogItem) => (it.ev ? (it.num ? `From A$${it.num}` : 'Free') : it.price);
