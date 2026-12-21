// Privacy-light analytics hooks. Inert unless VITE_ANALYTICS_URL is set at
// build time — no external service is contacted by default, ever. When it is
// set, events are anonymous (a random per-device id, never the save id, name
// or email), coarse (event name + tiny props), and can be switched off in
// Settings. Point it at anything that accepts a JSON POST (Plausible-style
// proxy, PostHog capture endpoint, your own tiny collector…).

const URL_ = (import.meta.env.VITE_ANALYTICS_URL as string | undefined) || '';
const OPT_OUT_KEY = 'uklife.analyticsOptOut';
const ANON_KEY = 'uklife.anonId';

export const analyticsEnabled = () => !!URL_ && !analyticsOptedOut();
export function analyticsOptedOut(): boolean {
  try {
    return localStorage.getItem(OPT_OUT_KEY) === '1';
  } catch {
    return false;
  }
}
export function setAnalyticsOptOut(off: boolean) {
  try {
    if (off) localStorage.setItem(OPT_OUT_KEY, '1');
    else localStorage.removeItem(OPT_OUT_KEY);
  } catch {
    /* private mode: nothing to store, nothing sent either way without a URL */
  }
}

function anonId(): string {
  try {
    let id = localStorage.getItem(ANON_KEY);
    if (!id) {
      id = Math.random().toString(36).slice(2, 10) + Math.random().toString(36).slice(2, 10);
      localStorage.setItem(ANON_KEY, id);
    }
    return id;
  } catch {
    return 'anon';
  }
}

/** Fire-and-forget. Never throws, never blocks play, sends nothing by default. */
export function track(event: string, props: Record<string, string | number | boolean> = {}) {
  if (!analyticsEnabled()) return;
  try {
    const body = JSON.stringify({ event, ts: Date.now(), anon: anonId(), props });
    if (navigator.sendBeacon?.(URL_, new Blob([body], { type: 'application/json' }))) return;
    void fetch(URL_, { method: 'POST', body, headers: { 'content-type': 'application/json' }, keepalive: true }).catch(() => {});
  } catch {
    /* analytics must never break the game */
  }
}
