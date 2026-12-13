import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import type { Href } from 'expo-router';
import { nameParts, useAuth } from '@/store/AuthStore';
import type { ActivityEntry } from '@/data/activity';
import { DEFAULT_FILTERS, type ExploreFilters, type ExploreTab, type SavedPlace } from '@/data/feed';
import type { TicketPricing } from '@/api/services/events';

/** Which side of the app the signed-in user is acting as. */
export type AccountKey = 'personal' | 'barber' | 'massage' | 'new';

/** A service booking being built across Provider › Pro › Time › Review › Pay. */
export type BookingDraft = {
  /** Business id the booking is with. */
  businessId: string;
  /** The service being booked (one per booking). */
  serviceId: string;
  /** Chosen team member; omitted means "Any professional". */
  pro?: { id: string; init: string; name: string };
  /** Business-local date, YYYY-MM-DD. */
  date?: string;
  /** Start time as the slot list gives it (UTC ISO). */
  slot?: string;
  /** Hold on the slot, and the team member it was held with. */
  lockId?: string;
  heldPro?: string | null;
  /** Epoch ms the slot is released. */
  holdUntil?: number;
  /** Id of a booking being moved to a new time instead of a new booking. */
  moving?: string;
};

/** Buyer details typed in when checking out without an account. */
export type GuestDetails = { first: string; last: string; email: string; confirm: string; phone: string };

/** A ticket order being built across Tickets › Checkout › Payment. */
export type TicketOrder = {
  /** Event slug (route key). */
  eventId: string;
  qty: Record<string, number>;
  /** Event database id (pricing, holds and purchase use it). */
  dbId?: string;
  /** Epoch ms the held tickets are released. */
  holdUntil?: number;
  /** Server pricing for the held cart: totals and the Stripe PaymentIntent. */
  pricing?: TicketPricing;
  /** Promo code applied to the pricing. */
  promo?: string;
  /** Points spent on the pricing. */
  usePoints?: boolean;
  /** Buyer details when checking out without an account. */
  guest?: GuestDetails;
  /** Guest asked to create an account after checkout. */
  saveDetails?: boolean;
  /** Follow the organiser after paying. */
  follow?: boolean;
};

/** What the Confirmed screen shows after a payment or registration. */
export type Confirmation = {
  heading: string;
  message: string;
  day: string;
  mon: string;
  title: string;
  meta: string;
  line: string;
  amount: string;
  ctaLabel: string;
  ctaHref: Href;
  /** Points on the way (0 hides the card). */
  earn: number;
  /** Points spent on this order. */
  used?: number;
  /** When the points land. */
  ptsNote: string;
};

/** A business created in Add a business, before it is verified. */
export type NewBiz = { name: string; mode: 'venue' | 'mobile'; where: string; cats: string[] };

/** Go-live checklist in Business setup (basic info is always done). */
export type SetupKey = 'contact' | 'photos' | 'payout' | 'id';
export type BizSetupState = { done: Partial<Record<SetupKey, boolean>>; review: boolean };

/** Bookings paused from the business home or settings. */
export type PauseKind = 'today' | 'tomorrow' | 'custom' | 'indef';
export type BizPause = { kind: PauseKind; from: string; to: string };

/** Id sets kept per session. */
export type FlagKey = 'claimed' | 'usedCodes' | 'reminders' | 'following' | 'waitlist';

/** The signed-in person in the shape the screens use (empty strings when signed out). */
export type User = { first: string; last: string; email: string; phone: string; /** Initials for avatars. */ initials: string };

type State = {
  account: AccountKey;
  saved: Record<string, boolean>;
  /** Saved businesses, newest first by insertion. */
  places: Record<string, SavedPlace>;
  /** Recent Ask WHA questions, newest first. */
  asks: string[];
  points: number;
  /** Bookings and orders made this session ("Just booked" in Activity). */
  booked: ActivityEntry[];
  /** Deal ids claimed, promo codes used, pre-sale reminders, followed organisers, waitlists. */
  claimed: Record<string, boolean>;
  usedCodes: Record<string, boolean>;
  reminders: Record<string, boolean>;
  following: Record<string, boolean>;
  waitlist: Record<string, boolean>;
  /** Item id › calendar it was added to. */
  calendars: Record<string, string>;
  confirmation?: Confirmation;
  city: string;
  /** Device position when `city` is "Near me". */
  coords?: { lat: number; lng: number };
  exploreTab: ExploreTab;
  filters: ExploreFilters;
  booking: BookingDraft;
  order: TicketOrder;
  /** Business onboarding mode used by BizHome: takes bookings, listing only, or brand new. */
  bizMode: 'takes' | 'listed' | 'new';
  /** Business created in Add a business (setup in progress). */
  newBiz?: NewBiz;
  setup: BizSetupState;
  /** Set while new bookings are paused. */
  paused?: BizPause;
  /** Replies the business posted to reviews, by review id. */
  bizReplies: Record<string, string>;
};

const initial: State = {
  account: 'personal',
  saved: {},
  places: {},
  asks: [],
  points: 1240,
  booked: [],
  claimed: {},
  usedCodes: {},
  reminders: {},
  following: {},
  waitlist: {},
  calendars: {},
  city: 'Canberra',
  exploreTab: 'all',
  filters: DEFAULT_FILTERS,
  booking: { businessId: '', serviceId: '' },
  order: { eventId: 'a', qty: {} },
  bizMode: 'takes',
  setup: { done: {}, review: false },
  bizReplies: {},
};

type Store = State & {
  user: User;
  signedIn: boolean;
  set: (patch: Partial<State>) => void;
  /** Set one item's saved state; a business keeps its `place` card while saved. */
  setSaved: (id: string, on: boolean, place?: SavedPlace) => void;
  /** Put a question at the top of the recent asks. */
  rememberAsk: (q: string) => void;
  setBooking: (patch: Partial<BookingDraft>) => void;
  /** Starts a booking (or moves `moving` to a new time) for one service. */
  startBooking: (businessId: string, serviceId: string, moving?: string) => void;
  setOrder: (order: TicketOrder) => void;
  /** Set or clear one id in a flag set. */
  flag: (key: FlagKey, id: string, on: boolean) => void;
  /** Remember (or forget, with null) the calendar an item was added to. */
  setCalendar: (id: string, name: string | null) => void;
  /** Record a finished payment: spend points, burn the promo code, show Confirmed. */
  complete: (c: Confirmation, opts?: { code?: string; entry?: ActivityEntry }) => void;
};

const RECENT_ASKS = 3;

const Ctx = createContext<Store | null>(null);

export function AppStoreProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<State>(initial);
  const auth = useAuth();
  const user = useMemo<User>(() => {
    const { first, last } = nameParts(auth.user);
    const initials = `${first[0] ?? ''}${last[0] ?? ''}`.toUpperCase() || (auth.user?.email[0] ?? '').toUpperCase();
    return { first, last, email: auth.user?.email ?? '', phone: auth.user?.phone_number ?? '', initials };
  }, [auth.user]);
  const signedIn = auth.status === 'signedIn';

  const set = useCallback((patch: Partial<State>) => setState((s) => ({ ...s, ...patch })), []);
  const setSaved = useCallback(
    (id: string, on: boolean, place?: SavedPlace) =>
      setState((s) => {
        const places = { ...s.places };
        if (on && place) places[id] = place;
        if (!on) delete places[id];
        return { ...s, saved: { ...s.saved, [id]: on }, places };
      }),
    [],
  );
  const rememberAsk = useCallback(
    (q: string) => setState((s) => ({ ...s, asks: [q, ...s.asks.filter((x) => x.toLowerCase() !== q.toLowerCase())].slice(0, RECENT_ASKS) })),
    [],
  );
  const setBooking = useCallback((patch: Partial<BookingDraft>) => setState((s) => ({ ...s, booking: { ...s.booking, ...patch } })), []);
  const startBooking = useCallback((businessId: string, serviceId: string, moving?: string) => setState((s) => ({ ...s, booking: { businessId, serviceId, moving } })), []);
  const setOrder = useCallback((order: TicketOrder) => setState((s) => ({ ...s, order })), []);
  const flag = useCallback((key: FlagKey, id: string, on: boolean) => setState((s) => ({ ...s, [key]: { ...s[key], [id]: on } })), []);
  const setCalendar = useCallback(
    (id: string, name: string | null) =>
      setState((s) => {
        const calendars = { ...s.calendars };
        if (name) calendars[id] = name;
        else delete calendars[id];
        return { ...s, calendars };
      }),
    [],
  );
  const complete = useCallback(
    (c: Confirmation, opts: { code?: string; entry?: ActivityEntry } = {}) =>
      setState((s) => ({
        ...s,
        confirmation: c,
        points: s.points - (c.used ?? 0),
        usedCodes: opts.code ? { ...s.usedCodes, [opts.code]: true } : s.usedCodes,
        booked: opts.entry ? [opts.entry, ...s.booked.filter((b) => b.id !== opts.entry?.id)] : s.booked,
        order: { ...s.order, holdUntil: undefined },
        booking: { ...s.booking, holdUntil: undefined },
      })),
    [],
  );

  const value = useMemo<Store>(
    () => ({ ...state, user, signedIn, set, setSaved, rememberAsk, setBooking, startBooking, setOrder, flag, setCalendar, complete }),
    [state, user, signedIn, set, setSaved, rememberAsk, setBooking, startBooking, setOrder, flag, setCalendar, complete],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useApp() {
  const v = useContext(Ctx);
  if (!v) throw new Error('useApp must be used inside AppStoreProvider');
  return v;
}

