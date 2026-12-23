// Toast timing/eviction rules, kept pure so they're testable.
//
// A real-money top-up flashed "pending … didn't match …" and vanished
// before it could be read: every toast lived a flat 3.8s however long it
// was, and the two-toast cap evicted the oldest — so a payment message
// could be pushed out by a moodlet. Now: duration scales with length,
// important (payment) toasts get a readable floor and are never evicted
// by routine ones, and any toast can be tapped away once read.

export interface ToastLike {
  id: number;
  text: string;
  important?: boolean;
}

/** How long a toast stays up. ~55ms per character past a short line,
 *  important messages at least 9s, nothing over 14s. */
export function toastDurationMs(text: string, opts: { important?: boolean; tappable?: boolean } = {}): number {
  const base = opts.tappable ? 5200 : 3800;
  const byLength = 2400 + text.length * 55;
  const floor = opts.important ? 9000 : base;
  return Math.min(14000, Math.max(floor, byLength));
}

/** Two at a time — a stack of three covered the action button. */
export const MAX_TOASTS = 2;

/**
 * Add a toast, evicting to stay within the cap. Routine toasts evict the
 * oldest routine toast; if everything on screen is important, a routine
 * toast is dropped rather than pushing a payment message off. An
 * important toast evicts the oldest routine one, else the oldest toast.
 */
export function pushToast<T extends ToastLike>(existing: T[], next: T): T[] {
  if (existing.length < MAX_TOASTS) return [...existing, next];
  const oldestRoutine = existing.findIndex((t) => !t.important);
  if (oldestRoutine >= 0) return [...existing.filter((_, i) => i !== oldestRoutine), next];
  if (!next.important) return existing; // screen is all payment messages; routine waits its turn (never)
  return [...existing.slice(1), next];
}
