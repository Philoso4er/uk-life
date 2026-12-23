// First-session guide: walks a brand-new player through the first three goals, then gets out of the way.
import { venueOf, type CityDef } from './city';
import { london, type LondonTime } from './time';

/** Jobcentre Minus shutters: Mon-Fri 9-5. Outside that the kiosk route is
 *  the onboarding path, so the guide must say so instead of pointing a
 *  3am new player at a shut building and hoping. */
export const jobcentreShutAt = (t: LondonTime = london()) =>
  t.dayIdx > 4 || t.hh < 9 || t.hh >= 17;
import { ACTIVE_CITY, cityById } from './cities';
import { businessBuyPrice } from './tier3';
import type { GoalId, SaveState } from './types';

export interface GuideStep {
  goal: GoalId;
  title: string;
  text: (s: SaveState) => string;
  /** building to point the arrow at */
  place: (s: SaveState) => string | null;
}
export function guideStepsFor(city: CityDef = ACTIVE_CITY): GuideStep[] {
  const bakery = city.guide?.bakery ?? 'crumbs';
  const jobcentre = city.guide?.jobcentre ?? 'jobcentre';
  const pub = city.guide?.pub ?? 'pub';
  const pubName = city.guide?.pubName ?? 'The Leaky Brolly';
  return [
  {
    goal: 'sausage',
    title: 'Breakfast of champions',
    text: () => 'Crumbs & Co. (blue bakery) → counter → any bite counts.',
    place: () => bakery,
  },
  {
    goal: 'job',
    title: 'Get a job',
    text: () => jobcentreShutAt()
      ? 'Jobcentre’s shut — the kiosk outside works 24/7. Tap it, pick a job, clock in any hour. No waiting for morning.'
      : 'Jobcentre Minus → job board 📋. Shut? The kiosk outside works 24/7.',
    place: () => jobcentre,
  },
  {
    goal: 'shift',
    title: 'Clock in',
    text: (s) => (s.job ? `${city.jobs[s.job].employer} → start your first shift. Any hour works. Double-tap to jog.` : 'You’ll need a job first.'),
    place: (s) => (s.job ? city.jobs[s.job].building : jobcentre),
  },
  {
    goal: 'chat',
    title: 'Say something',
    text: () => `📱 Natter → post your first thought.`,
    place: () => null,
  },
  {
    goal: 'dm',
    title: 'Make a mate',
    text: () => 'Tap a local and chat, or use 📱 Messages.',
    place: () => null,
  },
  {
    goal: 'pint',
    title: 'First evening',
    text: () => `A pint at ${pubName} (£${city.economy.pint.toFixed(2)}). Skint? Skip it.`,
    place: () => pub,
  },
  {
    // The long game, signposted before the guide lets go: Empire used to be
    // phone-only with no pointer from the world. Skipping is fine — the
    // goal stays in 📱 Goals until you actually buy in.
    goal: 'empire',
    title: 'Build your empire 🏪',
    text: () => `📱 Empire: a market stall here is £${businessBuyPrice('stall', city)} (you started on £120). Shifts first, stall next. Skip anytime — it waits in 📱 Goals.`,
    place: () => city.buildings.find((b) => ['market', 'plaza', 'cornershop'].includes(venueOf(b)))?.id ?? pub,
  },
  ];
}
export const GUIDE_STEPS: GuideStep[] = guideStepsFor();

/** Index of the current step, or -1 if the guide isn't running (skipped, finished, or an older save). */
export function guideStep(s: SaveState, city: CityDef = cityById(s.city)): number {
  if (s.flags.guide !== 'on') return -1;
  return guideStepsFor(city).findIndex((g) => !s.goals[g.goal]);
}
/** True once, when the last step has just been completed. Marks the guide done. */
export function guideFinished(s: SaveState): boolean {
  if (s.flags.guide !== 'on' || guideStep(s) !== -1) return false;
  s.flags.guide = 'done';
  return true;
}
export function skipGuide(s: SaveState) {
  if (s.flags.guide === 'on') s.flags.guide = 'skipped';
}
