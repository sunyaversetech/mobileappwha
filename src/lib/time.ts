const DAY = 86_400_000;

const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();

/** Whether an ISO time falls on today's date (device time). */
export const isToday = (iso: string, now = new Date()) => startOfDay(new Date(iso)) === startOfDay(now);

/** "Just now", "5 min ago", "3 hours ago", "Yesterday", "4 days ago", then "12 Nov". */
export function timeAgo(iso: string, now = new Date()) {
  const t = new Date(iso);
  const mins = Math.round((now.getTime() - t.getTime()) / 60_000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins} min ago`;
  const hours = Math.round(mins / 60);
  if (isToday(iso, now)) return hours === 1 ? '1 hour ago' : `${hours} hours ago`;
  const days = Math.round((startOfDay(now) - startOfDay(t)) / DAY);
  if (days === 1) return 'Yesterday';
  if (days < 7) return `${days} days ago`;
  return t.toLocaleDateString('en-AU', { day: 'numeric', month: 'short', ...(t.getFullYear() !== now.getFullYear() ? { year: 'numeric' } : {}) });
}
