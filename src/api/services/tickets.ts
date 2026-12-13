import { api } from '../client';
import type { ApiEvent } from './events';

type RawPurchase = {
  _id: string;
  event: ApiEvent;
  items: { optionId: string; optionName: string; quantity: number; unitPrice: number; uniqueKeys: string[] }[];
  verifiedKeys?: string[];
  status: 'pending' | 'verified' | 'refunded';
  invoiceNumber: string;
  ticketTotal: number;
  serviceFee: number;
  surcharge: number;
  totalAmount: number;
  promoCode?: string;
  points_used?: number;
  refund_amount?: number;
  createdAt: string;
};
type RawRegistration = { _id: string; event: ApiEvent; uniqueKey: string; status: 'pending' | 'verified' | 'cancelled'; createdAt: string };

/** One entry pass: its QR code and the ticket type it admits. */
export type Pass = { code: string; name: string; price: number; used: boolean };

/** A paid order or a free registration, with its passes. */
export type MyTicket = {
  id: string;
  kind: 'paid' | 'registration';
  event: ApiEvent;
  passes: Pass[];
  /** `refunded` for paid orders, `cancelled` for registrations. */
  status: 'active' | 'refunded' | 'cancelled';
  invoice: string | null;
  ticketTotal: number;
  serviceFee: number;
  surcharge: number;
  total: number;
  promoCode: string | null;
  pointsUsed: number;
  createdAt: string;
};

function fromPurchase(p: RawPurchase): MyTicket {
  const used = new Set(p.verifiedKeys ?? []);
  return {
    id: p._id,
    kind: 'paid',
    event: p.event,
    passes: p.items.flatMap((it) => it.uniqueKeys.map((code) => ({ code, name: it.optionName, price: it.unitPrice, used: used.has(code) }))),
    status: p.status === 'refunded' ? 'refunded' : 'active',
    invoice: p.invoiceNumber,
    ticketTotal: p.ticketTotal,
    serviceFee: p.serviceFee,
    surcharge: p.surcharge,
    total: p.totalAmount,
    promoCode: p.promoCode ?? null,
    pointsUsed: p.points_used ?? 0,
    createdAt: p.createdAt,
  };
}

function fromRegistration(r: RawRegistration): MyTicket {
  return {
    id: r._id,
    kind: 'registration',
    event: r.event,
    passes: [{ code: r.uniqueKey, name: 'Free registration', price: 0, used: r.status === 'verified' }],
    status: r.status === 'cancelled' ? 'cancelled' : 'active',
    invoice: null,
    ticketTotal: 0,
    serviceFee: 0,
    surcharge: 0,
    total: 0,
    promoCode: null,
    pointsUsed: 0,
    createdAt: r.createdAt,
  };
}

export const ticketsApi = {
  /** Your ticket orders and registrations, newest first (deal redemptions are left out). */
  mine: async (): Promise<MyTicket[]> => {
    const { data } = await api.get<{ data: (RawPurchase | RawRegistration | { deal: unknown })[] }>('/api/tickets', undefined, { auth: 'required' });
    return data
      .map((t) => ('items' in t ? fromPurchase(t) : 'uniqueKey' in t && t.event ? fromRegistration(t) : null))
      .filter((t): t is MyTicket => !!t)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  },
};
