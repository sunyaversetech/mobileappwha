import type { BookingPass } from '@/data/bookings';
import { dayOffset, fmtDay } from '@/data/catalog';
import { longDay } from '@/data/events';
import {
  BOOKING_COPY,
  CLASS_POLICY,
  CLASS_SESSIONS,
  dayAfter,
  durMins,
  fmtMins,
  isAddOn,
  menuItems,
  providerFor,
  SAVED_ADDRESSES,
  TERM_CLASSES,
  TERM_SAVING,
  timeRange,
} from '@/data/providers';
import type { BookingDraft } from '@/store/AppStore';

/** Everything the booking steps show, worked out from the draft in the store. */
export function bookingInfo(b: BookingDraft) {
  const { service, kind, p } = providerFor(b.serviceId);
  const chosen = menuItems(p).filter((x) => b.services.includes(x.id));
  const group = chosen.some((x) => x.group);
  const cls = group ? chosen[0] : undefined;
  const mins = group ? 60 : chosen.reduce((a, x) => a + durMins(x.dur), 0) || 60;
  const qty = b.qty ?? 1;
  const term = !!b.term;
  const termPrice = cls ? cls.price * TERM_CLASSES - TERM_SAVING : 0;
  const total = cls ? (term ? termPrice : cls.price) * qty : chosen.reduce((a, x) => a + x.price, 0);
  const solo = p.team.length === 1;
  const team = group ? p.team.map((m) => ({ ...m, role: `${m.role} · runs this class` })) : p.team;
  const proName = solo ? p.team[0].name : (b.pro?.name ?? 'Any professional');
  const date = dayAfter(b.day ?? 1);
  const range = b.time ? timeRange(b.time, mins) : '';
  const copy = BOOKING_COPY[kind];
  const mobile = p.mode === 'mobile';
  const home = mobile && !copy.where;
  const where = home ? { label: 'At your home', sub: b.address ?? SAVED_ADDRESSES[0].line } : (copy.where ?? { label: p.place.title, sub: p.place.sub });
  const nSvc = chosen.length;

  return {
    service,
    kind,
    p,
    chosen,
    group,
    cls,
    sessions: CLASS_SESSIONS[date.getDay()] ?? [],
    mins,
    len: fmtMins(mins),
    qty,
    term,
    termPrice,
    total,
    solo,
    team,
    proName,
    date,
    /** "Thursday, 3 December" */
    when: longDay(date),
    /** "Thu 3 Dec" */
    shortDate: fmtDay(date),
    range,
    home,
    where,
    policy: group ? CLASS_POLICY : copy.policy,
    approval: !!copy.approval,
    /** Pay-at-the-venue option (businesses you visit). */
    venuePay: p.mode === 'venue',
    doneNote: copy.done,
    nSvc,
    svcLabel: `${nSvc} ${nSvc === 1 ? 'service' : 'services'}`,
    playersLabel: `${qty} ${qty === 1 ? 'player' : 'players'}`,
    lines: group && cls
      ? [{ id: cls.id, name: `${cls.name} · ${term ? `full term (${TERM_CLASSES} classes)` : 'single class'}`, sub: `${qty} ${qty === 1 ? 'player' : 'players'}`, price: total, addOn: false }]
      : chosen.map((x) => ({ id: x.id, name: x.name, sub: x.dur, price: x.price, addOn: isAddOn(p, x.id) })),
  };
}

export type BookingInfo = ReturnType<typeof bookingInfo>;

/** "A$1,400" */
export const aud = (n: number) => `A$${n.toLocaleString('en-AU')}`;

/** The Booking pass for a booking just made in this session (/booking/new). */
export function passFromDraft(b: BookingInfo, notes?: string): BookingPass {
  const days = dayOffset(b.date);
  return {
    ref: 'WHA-20555',
    headline: b.group ? (b.cls?.name ?? '') : b.chosen.map((x) => x.name).join(' + '),
    dateLong: b.when,
    timeRange: b.range,
    duration: b.group ? '1 hr · group class' : b.len,
    serviceId: b.service.id,
    services: b.chosen.map((x) => x.id),
    pro: b.proName,
    proNote: b.group ? 'Runs this class' : b.solo ? 'Your professional' : b.proName === 'Any professional' ? 'Assigned before the day' : 'Your professional',
    where: b.where,
    itemsTitle: b.group ? 'Class' : 'Services',
    items: b.lines.map((l) => ({ name: l.name, sub: l.addOn ? `Add-on · ${l.sub}` : l.sub, price: l.price })),
    total: b.total,
    paidOn: 'paid today',
    notes: notes || 'No notes added.',
    policy: b.policy,
    when: days <= 0 ? 'Today' : days === 1 ? 'Tomorrow' : `In ${days} days`,
    group: b.group,
  };
}
