// PWA: installable app + opt-in local notifications. There is no push server
// (that needs VAPID keys + a backend), so notifications are local: they fire
// while the app is open/installed and checked on a timer + on launch. Honest
// scope, no silent tracking: permission is only ever asked from Settings.
import { track } from './analytics';

interface BeforeInstallPromptEvent extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

let deferred: BeforeInstallPromptEvent | null = null;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((fn) => fn());

export const pwa = {
  subscribe(fn: () => void) {
    listeners.add(fn);
    return () => {
      listeners.delete(fn);
    };
  },
  canInstall: () => !!deferred,
  isInstalled: () =>
    typeof matchMedia !== 'undefined' && (matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true),
  async promptInstall(): Promise<boolean> {
    if (!deferred) return false;
    const ev = deferred;
    deferred = null;
    emit();
    await ev.prompt();
    const choice = await ev.userChoice.catch(() => ({ outcome: 'dismissed' as const }));
    if (choice.outcome === 'accepted') track('pwa_installed');
    return choice.outcome === 'accepted';
  },
};

export function initPwa() {
  if (typeof window === 'undefined') return;
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferred = e as BeforeInstallPromptEvent;
    emit();
  });
  window.addEventListener('appinstalled', () => {
    deferred = null;
    emit();
  });
  if ('serviceWorker' in navigator && import.meta.env.PROD) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('/sw.js').catch(() => {
        /* offline support is a bonus, never a blocker */
      });
    });
  }
}

// ------------------------------------------------------------------ notifications (local, opt-in)
const NOTIFY_KEY = 'uklife.notifyOptIn';
const NOTIFIED_KEY = 'uklife.notified';

export const notifyOptedIn = () => {
  try {
    return localStorage.getItem(NOTIFY_KEY) === '1';
  } catch {
    return false;
  }
};
export const notifySupported = () => typeof Notification !== 'undefined';
export async function setNotifyOptIn(on: boolean): Promise<boolean> {
  if (on && notifySupported() && Notification.permission === 'default') {
    const perm = await Notification.requestPermission().catch(() => 'denied' as NotificationPermission);
    if (perm !== 'granted') return false;
  }
  try {
    if (on) localStorage.setItem(NOTIFY_KEY, '1');
    else localStorage.removeItem(NOTIFY_KEY);
  } catch {
    /* ignore */
  }
  return true;
}

async function show(title: string, body: string, tag: string) {
  try {
    const reg = await navigator.serviceWorker?.getRegistration().catch(() => undefined);
    if (reg) await reg.showNotification(title, { body, tag, icon: '/icons/icon-192.png' });
    else new Notification(title, { body, tag, icon: '/icons/icon-192.png' });
  } catch {
    /* permission revoked mid-flight etc. — stay quiet */
  }
}

/**
 * Appointment reminders, deduped per day in localStorage. Called on launch
 * and once a minute while playing. Only fires if the player opted in.
 */
export function checkReminders(t: { dayIdx: number; hh: number; dateKey: string }, opts: { rentDue: boolean; dailyLeft: number }) {
  if (!notifyOptedIn() || !notifySupported() || Notification.permission !== 'granted') return;
  let done: Record<string, string> = {};
  try {
    done = JSON.parse(localStorage.getItem(NOTIFIED_KEY) ?? '{}') as Record<string, string>;
  } catch {
    done = {};
  }
  const fire = (key: string, title: string, body: string) => {
    if (done[key] === t.dateKey) return;
    done[key] = t.dateKey;
    void show(title, body, `uklife-${key}`);
  };
  if (t.dayIdx === 6 && t.hh >= 17 && opts.rentDue) fire('rent', '🏠 Rent day tomorrow', 'Monday 09:00. Nigel is watching. Check your balance in the Bank app.');
  if (t.dayIdx === 1 && t.hh >= 17 && t.hh < 21) fire('quiz', '🧠 Pub quiz tonight', 'The Big Quiz at The Leaky Brolly, £50 prize. Big Tel needs a geographer.');
  if (t.dayIdx === 4 && t.hh >= 9) fire('payday', '💷 Payday', 'Friday bonus lands if you worked this week. Check Today in your phone.');
  if (t.hh >= 19 && opts.dailyLeft > 0) fire('daily', '🎯 Daily 3 unfinished', `${opts.dailyLeft} of today’s tasks left. They reset at midnight.`);
  try {
    localStorage.setItem(NOTIFIED_KEY, JSON.stringify(done));
  } catch {
    /* ignore */
  }
}
