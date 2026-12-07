import { useEffect, useState } from 'react';

const mmss = (s: number) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;

/** Seconds left until `until` (epoch ms), ticking every second, plus an "mm:ss" label. */
export function useCountdown(until?: number) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!until) return;
    const iv = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(iv);
  }, [until]);
  const left = until ? Math.max(0, Math.round((until - now) / 1000)) : 0;
  return { left, label: mmss(left), over: !!until && left === 0 };
}
