// The first-10-minutes nudge: one short job → cash → rent checklist instead
// of the full goal list, needs, badges and guide all shouting at once.
// Progress-based (not clock-based) so a slow reader is never "behind".
import type { CityDef } from './city';
import { jobcentreShutAt } from './guide';
import { london, type LondonTime } from './time';
import type { SaveState } from './types';

export interface FirstTenStep {
  id: 'job' | 'cash' | 'rent';
  label: string;
  done: boolean;
}

export interface FirstTen {
  steps: FirstTenStep[];
  /** the single next thing to do, in plain words */
  next: string;
  /** true once all three are done — the nudge retires itself */
  complete: boolean;
}

export function firstTen(s: SaveState, city: CityDef, t: LondonTime = london()): FirstTen {
  const hasJob = !!s.job || !!s.goals.job;
  const hasCash = s.shifts > 0 || !!s.goals.shift || s.stats.earned > 0;
  const sortedRent = s.home !== 'sofa' || s.ownsHome || !!s.goals.rent;
  const steps: FirstTenStep[] = [
    { id: 'job', label: 'Get a job', done: hasJob },
    { id: 'cash', label: 'Earn cash', done: hasCash },
    { id: 'rent', label: 'Sort rent', done: sortedRent },
  ];
  const flatshare = city.homes.flatshare;
  const next = !hasJob
    ? jobcentreShutAt(t)
      ? 'Jobcentre’s shut — use the kiosk outside (24/7), pick any job, clock in tonight.'
      : 'Jobcentre Minus → tap the job board. Any job counts.'
    : !hasCash
      ? `Clock in at ${s.job ? city.jobs[s.job].employer : 'work'} — first shift, first pay.`
      : !sortedRent
        ? `Fleecems Lettings: a flatshare is £${flatshare.rent}/wk (deposit £${flatshare.rent * 2}). Sofa's free till then.`
        : 'Job, cash, rent — sorted. The rest is yours.';
  return { steps, next, complete: steps.every((x) => x.done) };
}

/**
 * Calm first minute: while the guide is on its first two steps (or hasn't
 * started), the HUD shows money + three needs only. Everything else
 * (social/hygiene/warmth bars, moodlet chips, online pill) fades in once
 * the player has a job — one thing at a time.
 */
export function calmFirstMinute(s: SaveState): boolean {
  return s.flags.guide === 'on' && !s.job && !s.goals.job;
}
