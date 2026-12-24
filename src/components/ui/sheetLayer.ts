/**
 * Which sheets are on their way out. On iOS a Modal can't be presented while another one is
 * still on screen (UIKit refuses it and nothing shows), so a sheet that opens as another
 * closes waits here until the closing one is gone. Anything else that presents over the app,
 * like the share sheet or Stripe's, can wait the same way with `afterSheetsClose`.
 */
let leaving = 0;
const waiting = new Set<() => void>();

export const sheetLayer = {
  /** A sheet started closing. */
  begin() {
    leaving += 1;
  },
  /** A sheet that started closing is gone (or opened again). */
  end() {
    leaving = Math.max(0, leaving - 1);
    if (leaving) return;
    const due = [...waiting];
    waiting.clear();
    due.forEach((fn) => fn());
  },
};

/**
 * Runs `fn` once no sheet is closing. It waits a tick first, so a sheet closed in the same
 * update has registered. Returns a function that cancels it.
 */
export function afterSheetsClose(fn: () => void): () => void {
  let cancelled = false;
  const run = () => {
    if (!cancelled) fn();
  };
  const tick = setTimeout(() => {
    if (cancelled) return;
    if (leaving) waiting.add(run);
    else run();
  }, 0);
  return () => {
    cancelled = true;
    clearTimeout(tick);
    waiting.delete(run);
  };
}
