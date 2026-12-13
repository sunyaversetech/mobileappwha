import type { ImageSource } from '@/assets/images';
import { metaSuburb, NOW, serviceById, services, type ProviderKind, type ServiceItem } from './catalog';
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

/** Shown on every business's Contact sheet. */
export const BUSINESS_CONTACT = { phone: '0412 345 678', email: 'hello@business.com.au' };

/** Group-class sessions by weekday (0 = Sunday): start, capacity, taken. */
export const CLASS_SESSIONS: Record<number, [string, number, number][]> = {
  2: [
    ['9:00 am', 8, 8],
    ['10:00 am', 8, 6],
  ],
  3: [['9:00 am', 8, 3]],
  6: [['4:00 pm', 8, 2]],
};
/** A full term is 8 classes with A$20 off. */
export const TERM_CLASSES = 8;
export const TERM_SAVING = 20;

export const DAY_NAMES = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

export const PROVIDERS: Record<ProviderKind, Provider> = {
  ssa: {
    name: "SSA PUJARI",
    img: "ssaPujari",
    focusY: 55,
    rating: "4.9",
    reviews: 128,
    meta: "Pujari · Canberra",
    mode: "mobile",
    open: { now: true, next: "Closes 8:00 pm" },
    hours: ["6:00 am – 8:00 pm", "6:00 am – 8:00 pm", "6:00 am – 8:00 pm", "6:00 am – 8:00 pm", "6:00 am – 8:00 pm", "6:00 am – 9:00 pm", "6:00 am – 9:00 pm"],
    suburbs: ["All Canberra suburbs", "Queanbeyan", "Googong", "Murrumbateman"],
    travel: "Free within Canberra · A$20 travel fee beyond",
    place: { title: "Comes to your home or venue", sub: "Within 40 km of Canberra" },
    policy: "Free cancellation up to 48 hrs before",
    deals: [
      { id: "ssa1", big: "A$20", small: "off", tag: "App exclusive", title: "A$20 off any home puja", terms: "Your first puja booked in the app. Min spend A$150.", ends: "Ends 31 Dec", code: "WHA-SSA20" },
      { id: "ssa2", big: "FREE", small: "Samagri", tag: "Bundle", title: "Free puja samagri kit", terms: "With Satyanarayan or Griha Pravesh puja. Worth A$45.", ends: "Ends 15 Jan", left: "18 left", code: "WHA-KIT45" },
    ],
    groups: [
      {
        title: "Home pujas",
        items: [
          { id: "gan", name: "Ganesh Puja", dur: "1 hr", desc: "For new beginnings, blessings and removing obstacles.", price: 151 },
          { id: "sat", name: "Satyanarayan Puja & Katha", dur: "2 hrs", desc: "Puja and katha for gratitude, family occasions and milestones.", price: 201 },
          { id: "rud", name: "Rudrabhishek", dur: "2 hrs", desc: "Abhishek of Lord Shiva with Vedic chanting.", price: 221 },
        ],
      },
      {
        title: "Havan",
        items: [
          { id: "hav", name: "Havan", dur: "1 hr 30 min", desc: "Sacred fire ritual for peace and purification.", price: 181 },
        ],
      },
      {
        title: "Ceremonies",
        items: [
          { id: "gri", name: "Griha Pravesh", dur: "2 hrs 30 min", desc: "Housewarming puja for a new home.", price: 251 },
        ],
      },
      {
        title: "Add-ons",
        items: [
          { id: "kit", name: "Puja samagri kit", dur: "Brought on the day", desc: "Flowers, diyas, incense and offerings.", price: 60 },
        ],
      },
    ],
    sel: ["sat"],
    team: [
      { init: "RS", name: "Pt. Ramesh Sharma", role: "Head pujari · Vedic rituals & weddings" },
      { init: "HA", name: "Pt. Hari Adhikari", role: "Griha pravesh & havan" },
      { init: "KB", name: "Pt. Krishna Bhattarai", role: "Satyanarayan katha & naming ceremonies" },
    ],
    about: "SSA PUJARI connects families in Canberra with pujaris for home and community pujas, in collaboration with Sanatan Samaj Australia. Our pujaris speak Nepali, Hindi and English and travel across Canberra and Queanbeyan.",
    area: "Canberra & surrounds",
    times: ["7:00 am", "9:00 am", "10:30 am", "1:00 pm", "4:00 pm", "6:00 pm"],
  },
  photo: {
    name: "Lumen Photography",
    img: "photoStudio",
    focusY: 45,
    rating: "4.9",
    reviews: 52,
    meta: "Photographer · Canberra",
    mode: "mobile",
    open: { now: true, next: "Closes 7:00 pm" },
    hours: ["9:00 am – 7:00 pm", "9:00 am – 7:00 pm", "9:00 am – 7:00 pm", "9:00 am – 7:00 pm", "9:00 am – 7:00 pm", "6:00 am – 8:00 pm", "6:00 am – 8:00 pm"],
    suburbs: ["All Canberra", "Queanbeyan", "Murrumbateman"],
    travel: "Free travel in Canberra · A$1/km beyond",
    place: { title: "Comes to you", sub: "Anywhere in Canberra & Queanbeyan" },
    policy: "Free rescheduling up to 48 hrs before",
    deals: [
      { id: "ph1", big: "15%", small: "off", tag: "App exclusive", title: "15% off your first session", terms: "Any family, headshot or graduation session booked in the app.", ends: "Ends 31 Jan", code: "WHA-LUMEN15" },
      { id: "ph2", big: "FREE", small: "10 photos", tag: "Bundle", title: "10 extra edited photos free", terms: "With any event booking of 2 hrs or more.", ends: "Ongoing", code: "WHA-LUMEN10X" },
    ],
    groups: [
      {
        title: "Sessions",
        items: [
          { id: "fam", name: "Family portrait session", dur: "1 hr", desc: "Outdoor or at home. 30 edited photos in an online gallery.", price: 250 },
          { id: "head", name: "Headshots", dur: "30 min", desc: "Up to 2 looks. 5 retouched photos for LinkedIn and websites.", price: 180 },
          { id: "grad", name: "Graduation photos", dur: "45 min", desc: "On campus or at the lake. 20 edited photos.", price: 220 },
        ],
      },
      {
        title: "Events",
        items: [
          { id: "evt", name: "Event photography", dur: "2 hrs", desc: "Birthdays, launches and community events. 80+ edited photos.", price: 450 },
          { id: "evt4", name: "Event photography · extended", dur: "4 hrs", desc: "Full coverage with candid and group shots. 150+ edited photos.", price: 820 },
        ],
      },
      {
        title: "Weddings",
        items: [
          { id: "wed", name: "Half-day wedding", dur: "5 hrs", desc: "Getting ready, ceremony and portraits. 300+ edited photos.", price: 1400, from: true },
        ],
      },
      {
        title: "Add-ons",
        items: [
          { id: "xtra", name: "10 extra edited photos", dur: "Delivered with your gallery", desc: "Pick more favourites from your proofs.", price: 60 },
          { id: "rush", name: "48-hour delivery", dur: "Gallery in 2 days", desc: "Skip the 7-day turnaround.", price: 80 },
        ],
      },
    ],
    sel: ["fam"],
    team: [
      { init: "MC", name: "Mia Chen", role: "Lead photographer · portraits & weddings" },
      { init: "TR", name: "Tom Reyes", role: "Photographer · events & headshots" },
    ],
    about: "Lumen Photography is a Canberra studio run by Mia Chen, shooting families, graduates, events and weddings since 2017. We come to you anywhere in Canberra and Queanbeyan, or shoot at your favourite spot by the lake. Every booking includes an online gallery and a print release.",
    area: "Canberra & Queanbeyan",
    times: ["7:00 am", "9:00 am", "11:00 am", "3:00 pm", "5:30 pm"],
    gallery: [
      { img: "galleryGoldenHour", title: "Golden hour family session", tag: "Family", svc: "fam" },
      { img: "galleryWedding", title: "Wedding at Lanyon Homestead", tag: "Weddings", svc: "wed" },
      { img: "galleryHeadshot", title: "Studio headshot", tag: "Headshots", svc: "head" },
      { img: "galleryLiveMusic", title: "Live music launch night", tag: "Events", svc: "evt" },
      { img: "galleryLakeDusk", title: "Lake Burley Griffin at dusk", tag: "Family", svc: "fam" },
      { img: "galleryGraduation", title: "ANU graduation", tag: "Graduation", svc: "grad" },
    ],
    includes: ["Online gallery within 7 days", "Edited high-res photos", "Print release for personal use", "Travel within Canberra included"],
    review: { text: "Mia made our toddlers laugh the whole session and the gallery arrived in five days. The golden hour shots at the lake are now on every wall.", by: "Hannah W. · Family portrait session · Nov 2026" },
  },
  clean: {
    name: "Sparkle & Shine Cleaning",
    img: "cleaning",
    focusY: 40,
    rating: "4.8",
    reviews: 92,
    meta: "Home cleaning · Belconnen",
    mode: "mobile",
    open: { now: true, next: "Closes 5:00 pm" },
    hours: ["8:00 am – 5:00 pm", "8:00 am – 5:00 pm", "8:00 am – 5:00 pm", "8:00 am – 5:00 pm", "8:00 am – 5:00 pm", "9:00 am – 1:00 pm", "Closed"],
    suburbs: ["Belconnen", "Gungahlin", "Inner North", "Woden"],
    travel: "No travel fee in these areas",
    place: { title: "Comes to your home", sub: "Within 40 km of Belconnen" },
    policy: "Free cancellation up to 24 hrs before",
    deals: [
      { id: "cl1", big: "20%", small: "off", tag: "First clean", title: "20% off your first clean", terms: "Any regular or deep clean, new customers only.", ends: "Ends 31 Dec", code: "WHA-SHINE20" },
      { id: "cl2", big: "15%", small: "off", tag: "Midweek", title: "15% off Tue and Wed cleans", terms: "Book a Tuesday or Wednesday slot in the app.", ends: "Ongoing", code: "WHA-MID15" },
    ],
    groups: [
      {
        title: "Cleans",
        items: [
          { id: "std", name: "Standard home clean", dur: "2 hrs", desc: "Kitchen, bathrooms, dusting, vacuum and mop.", price: 120 },
          { id: "deep", name: "Deep clean", dur: "4 hrs", desc: "Standard clean plus skirting, doors and built-up grime.", price: 240 },
          { id: "eol", name: "End-of-lease clean", dur: "5 hrs", desc: "Bond-back checklist for rentals.", price: 350, from: true },
        ],
      },
      {
        title: "Add-ons",
        items: [
          { id: "oven", name: "Oven clean", dur: "45 min", desc: "Inside oven, racks and door glass.", price: 60 },
          { id: "win", name: "Inside windows", dur: "1 hr", desc: "Glass, tracks and sills.", price: 50 },
        ],
      },
    ],
    sel: ["std", "oven"],
    team: [
      { init: "C", name: "Maria Lopez", role: "Cleaner · brings own equipment" },
    ],
    about: "Maria Lopez runs a local home cleaning business in Canberra. Eight years of experience, eco-friendly products, and covering Belconnen, Gungahlin and the inner north.",
    area: "Belconnen & Gungahlin, Canberra",
    times: ["8:00 am", "9:00 am", "11:30 am", "1:00 pm", "2:30 pm"],
  },
  barber: {
    name: "Fade Theory Barbers",
    img: "barberShop",
    focusY: 45,
    rating: "4.6",
    reviews: 213,
    meta: "Barber · Belconnen",
    mode: "venue",
    open: { now: true, next: "Closes 6:00 pm" },
    hours: ["Closed", "9:00 am – 6:00 pm", "9:00 am – 6:00 pm", "9:00 am – 8:00 pm", "9:00 am – 6:00 pm", "8:00 am – 4:00 pm", "10:00 am – 3:00 pm"],
    suburbs: [],
    travel: "",
    place: { title: "Fade Theory Barbers", sub: "24 Lathlain St, Belconnen ACT" },
    policy: "Free cancellation up to 4 hrs before",
    deals: [
      { id: "bb1", big: "20%", small: "off", tag: "First visit", title: "20% off your first cut", terms: "New customers only. Any haircut or skin fade.", ends: "Ends 31 Dec", left: "9 left", code: "WHA-FADE20" },
      { id: "bb2", big: "A$10", small: "off", tag: "Quiet hours", title: "A$10 off before 11 am", terms: "Mon to Thu, any service over A$40.", ends: "Ongoing", code: "WHA-EARLY10" },
      { id: "bb3", big: "5th", small: "free", tag: "Loyalty", title: "Your 5th cut is on us", terms: "Book 4 cuts through the app and the 5th is free.", ends: "Ongoing", code: "WHA-LOYAL5" },
    ],
    groups: [
      {
        title: "Haircuts",
        items: [
          { id: "cut", name: "Men’s haircut", dur: "30 min", desc: "Scissor or clipper cut, finished with a style.", price: 40 },
          { id: "fade", name: "Skin fade", dur: "45 min", desc: "Fade to the skin, blended and detailed.", price: 50 },
          { id: "kids", name: "Kids cut (under 12)", dur: "30 min", desc: "Any style, patient barbers.", price: 30 },
        ],
      },
      {
        title: "Beard & shave",
        items: [
          { id: "beard", name: "Beard trim & line-up", dur: "20 min", desc: "Shape, trim and sharp edges.", price: 25 },
          { id: "shave", name: "Hot towel shave", dur: "30 min", desc: "Traditional straight-razor shave.", price: 40 },
        ],
      },
      {
        title: "Packages",
        items: [
          { id: "combo", name: "Cut & beard", dur: "50 min", desc: "Haircut plus beard trim and line-up.", price: 60 },
        ],
      },
    ],
    sel: ["fade"],
    team: [
      { init: "MR", name: "Marco Rossi", role: "Senior barber" },
      { init: "JT", name: "Jay Tran", role: "Barber · fades specialist" },
      { init: "AK", name: "Ali Khan", role: "Barber · beards & shaves" },
    ],
    about: "Fade Theory Barbers is a barber shop in Belconnen taking appointments and walk-ins. Three experienced barbers specialising in skin fades, classic cuts and hot towel shaves.",
    area: "24 Lathlain St, Belconnen ACT",
    times: ["9:00 am", "9:30 am", "10:15 am", "11:00 am", "1:30 pm", "3:00 pm", "4:45 pm"],
  },
  massage: {
    name: "Kingston Remedial Massage",
    img: "massageStudio",
    focusY: 55,
    rating: "4.4",
    reviews: 186,
    meta: "Massage · Kingston",
    mode: "venue",
    open: { now: true, next: "Closes 7:00 pm" },
    hours: ["9:00 am – 7:00 pm", "9:00 am – 7:00 pm", "9:00 am – 7:00 pm", "9:00 am – 8:00 pm", "9:00 am – 7:00 pm", "9:00 am – 4:00 pm", "Closed"],
    suburbs: [],
    travel: "",
    place: { title: "Kingston Remedial Massage", sub: "Shop 4, 22 Giles St, Kingston ACT" },
    policy: "Set by the business",
    listed: true,
    website: "kingstonremedial.com.au",
    deals: [
      { id: "ms1", big: "15%", small: "off", tag: "App exclusive", title: "15% off a 60-min remedial massage", terms: "Show your code at the counter or use it on their website.", ends: "Ends 20 Dec", code: "WHA-KRM15" },
    ],
    groups: [
      {
        title: "Remedial massage",
        items: [
          { id: "r30", name: "Remedial massage", dur: "30 min", desc: "Targeted work on one or two problem areas.", price: 75 },
          { id: "r60", name: "Remedial massage", dur: "60 min", desc: "Full assessment and treatment. Health fund rebates available.", price: 110 },
          { id: "r90", name: "Remedial massage", dur: "90 min", desc: "Extended treatment for chronic tightness.", price: 150 },
        ],
      },
      {
        title: "Relaxation",
        items: [
          { id: "rel", name: "Relaxation massage", dur: "60 min", desc: "Gentle full-body massage with warm oils.", price: 95 },
          { id: "hot", name: "Hot stone massage", dur: "75 min", desc: "Heated basalt stones to melt tension.", price: 130 },
        ],
      },
    ],
    sel: [],
    team: [
      { init: "SL", name: "Sarah Lee", role: "Remedial therapist" },
      { init: "TN", name: "Tom Nguyen", role: "Sports & deep tissue" },
    ],
    about: "Remedial, deep tissue and relaxation massage by qualified therapists in Kingston. Health fund rebates available on the spot.",
    area: "Shop 4, 22 Giles St, Kingston ACT",
    times: [],
  },
  tennis: {
    name: "Ace Court Tennis",
    img: "tennis",
    focusY: 35,
    rating: "4.9",
    reviews: 57,
    meta: "Tennis coaching · Phillip",
    mode: "venue",
    open: { now: false, next: "Opens 7:00 am" },
    hours: ["7:00 am – 8:00 pm", "7:00 am – 8:00 pm", "7:00 am – 8:00 pm", "7:00 am – 8:00 pm", "7:00 am – 6:00 pm", "8:00 am – 5:00 pm", "Closed"],
    suburbs: [],
    travel: "",
    place: { title: "Woden Tennis Centre", sub: "9 Irving St, Phillip ACT" },
    policy: "Free cancellation up to 24 hrs before",
    deals: [
      { id: "tn1", big: "FREE", small: "Trial", tag: "First lesson", title: "Free 30-min trial lesson", terms: "Juniors and adults. Racquet provided.", ends: "Ends 31 Jan", left: "6 left", code: "WHA-ACETRY" },
      { id: "tn2", big: "10%", small: "off", tag: "Term pack", title: "10% off a 10-lesson term", terms: "Book the whole term in the app.", ends: "Ongoing", code: "WHA-TERM10" },
    ],
    groups: [
      {
        title: "Private lessons",
        items: [
          { id: "p30", name: "Private lesson · 30 min", dur: "30 min · 1 player", desc: "One-on-one coaching for any level.", price: 60 },
          { id: "p60", name: "Private lesson · 1 hr", dur: "1 hr · 1 player", desc: "Technique, match play and a personal plan.", price: 100 },
          { id: "sp", name: "Semi-private · 1 hr", dur: "1 hr · 2 players", desc: "Share a lesson with a friend or family member.", price: 130 },
        ],
      },
      {
        title: "Group classes",
        items: [
          { id: "gk", name: "Kids beginners (6–9)", dur: "1 hr · up to 8 players", desc: "Saturdays · fun, games and basic strokes.", price: 30, group: true, from: true },
          { id: "ga", name: "Adult beginners", dur: "1 hr · up to 8 players", desc: "Tuesdays · learn the basics with others.", price: 35, group: true, from: true },
          { id: "gc", name: "Cardio tennis", dur: "1 hr · up to 10 players", desc: "Thursdays · high-energy drills, all levels.", price: 30, group: true, from: true },
        ],
      },
    ],
    sel: ["p60"],
    team: [
      { init: "HC", name: "Daniel Reyes", role: "Head coach" },
      { init: "AC", name: "Daniel Reyes", role: "Assistant coach" },
    ],
    about: "Ace Court Tennis offers private lessons and group classes for kids and adults at Woden Tennis Centre. Tennis Australia accredited coach with 12 years of experience coaching juniors and adults.",
    area: "Woden Tennis Centre, Canberra",
    times: ["7:00 am", "8:00 am", "4:00 pm", "5:00 pm", "6:00 pm"],
  },

};

/** Business-specific copy used on Review, Pay and Confirmed. */
export const BOOKING_COPY: Record<ProviderKind, { policy: string; done: string; where?: { label: string; sub: string }; approval?: boolean }> = {
  ssa: { policy: 'Free cancellation up to 48 hours before. Later cancellations are charged 50%.', done: 'SSA PUJARI will be in touch before the day.' },
  photo: {
    policy: 'Free rescheduling up to 48 hours before. Cancellations within 48 hours are charged 50%.',
    done: 'Mia Chen will message you to plan the shoot.',
    where: { label: 'Your location', sub: 'Commonwealth Park, Canberra ACT' },
    approval: true,
  },
  clean: { policy: 'Free cancellation up to 24 hours before. Later cancellations are charged 50%.', done: 'Maria Lopez will message you before the visit.' },
  barber: { policy: 'Free cancellation up to 4 hours before. No-shows are charged in full.', done: 'See you at Fade Theory Barbers.' },
  massage: { policy: 'Set by the business.', done: '' },
  tennis: { policy: 'Free cancellation up to 24 hrs before. Rained-out lessons are rescheduled free.', done: 'See you on court.' },
};
export const CLASS_POLICY = 'Cancel 24 hrs ahead for a make-up class in the same term.';

/** Saved addresses offered on Review for businesses that come to you. */
export const SAVED_ADDRESSES = [
  { label: 'Home', line: '27 Bowman St, Macquarie ACT', icon: 'home' as const },
  { label: 'Other saved', line: '9 Ainslie Ave, Braddon ACT', icon: 'pin' as const },
];

const slug = (name: string) => `${name.toLowerCase().replace(/[^a-z0-9]+/g, '')}.com.au`;

/**
 * The business behind a catalog service. Services without their own profile borrow
 * the menu of the matching template, with their own name, rating and photo.
 */
export function providerFor(id?: string | string[]): { service: ServiceItem; kind: ProviderKind; p: Provider } {
  const service = serviceById(id) ?? services[0];
  const kind = service.provider;
  const base = PROVIDERS[kind];
  const own = base.name === service.title;
  const p: Provider = own
    ? base
    : {
        ...base,
        name: service.title,
        rating: service.rating,
        reviews: service.reviews,
        meta: `${service.type} · ${metaSuburb(service.meta)}`,
        img: service.img ?? base.img,
        focusY: service.focusY ?? base.focusY,
        listed: service.listed,
        website: service.listed ? slug(service.title) : undefined,
        place: base.mode === 'venue' ? { title: service.title, sub: `${metaSuburb(service.meta)} ACT` } : base.place,
      };
  return { service, kind, p };
}

export const menuItems = (p: Provider) => p.groups.flatMap((g) => g.items);
export const isAddOn = (p: Provider, id: string) => p.groups.some((g) => g.title === 'Add-ons' && g.items.some((x) => x.id === id));

/** "1 hr 30 min" → 90. */
export const durMins = (dur: string) => {
  const h = Number(/(\d+)\s*hr/.exec(dur)?.[1] ?? 0);
  const m = Number(/(\d+)\s*min/.exec(dur)?.[1] ?? 0);
  return h * 60 + m;
};
/** 165 → "2 hrs 45 min". */
export const fmtMins = (mins: number) => {
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return [h ? `${h} ${h === 1 ? 'hr' : 'hrs'}` : '', m ? `${m} min` : ''].filter(Boolean).join(' ') || '1 hr';
};

const toMins = (label: string) => {
  const m = /(\d+):(\d+)\s*(am|pm)/i.exec(label);
  if (!m) return 0;
  return ((Number(m[1]) % 12) + (m[3].toLowerCase() === 'pm' ? 12 : 0)) * 60 + Number(m[2]);
};
const fromMins = (t: number) => {
  const h = Math.floor(t / 60) % 24;
  return `${h % 12 || 12}:${String(t % 60).padStart(2, '0')} ${h >= 12 ? 'pm' : 'am'}`;
};
/** "9:00 am" + 120 → "9:00 – 11:00 am". */
export const timeRange = (start: string, mins: number) => {
  const a = fromMins(toMins(start));
  const b = fromMins(toMins(start) + mins);
  return `${a.slice(-2) === b.slice(-2) ? a.slice(0, -3) : a} – ${b}`;
};

/** Date `n` days after today. */
export const dayAfter = (n: number) => new Date(NOW.getFullYear(), NOW.getMonth(), NOW.getDate() + n);

/** Every business deal (for "From My deals" once claimed). */
export const allProviderDeals = () => Object.values(PROVIDERS).flatMap((p) => p.deals);
