// First-session guide: walks a brand-new player through the first three goals, then gets out of the way.
import { venueOf, type CityDef } from './city';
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
    text: () => 'Tap Crumbs & Co. (the blue bakery) to walk in, then tap the counter for a sausage roll.',
    place: () => bakery,
  },
  {
    goal: 'job',
    title: 'Get a job',
    text: () => 'Head into Jobcentre Minus and tap the job board 📋. Shut (nights/weekends)? The kiosk outside works 24/7 — no dead ends here.',
    place: () => jobcentre,
  },
  {
    goal: 'shift',
    title: 'Clock in',
    text: (s) => (s.job ? `Go to ${city.jobs[s.job].employer} and start your first shift (staff room / desk inside). Shifts run at any hour — yes, even 11pm. Double-tap to jog.` : 'You’ll need a job first.'),
    place: (s) => (s.job ? city.jobs[s.job].building : jobcentre),
  },
  {
    goal: 'chat',
    title: 'Say something',
    text: () => `Open 📱 Natter and post your first thought. ${city.shortName} is listening (and judging, gently).`,
    place: () => null,
  },
  {
    goal: 'dm',
    title: 'Make a mate',
    text: () => 'Tap a local on the street and chat, or slide into Messages 📱. First friend > first rent payment.',
    place: () => null,
  },
  {
    goal: 'pint',
    title: 'First evening',
    text: () => `End day one properly: a pint at ${pubName} (£${city.economy.pint.toFixed(2)} — local prices). Skint? Skip — the guide forgives.`,
    place: () => pub,
  },
  {
    // The long game, signposted before the guide lets go: Empire used to be
    // phone-only with no pointer from the world. Skipping is fine — the
    // goal stays in 📱 Goals until you actually buy in.
    goal: 'empire',
    title: 'Build your empire 🏪',
    text: () => `Long game: own the place. Open 📱 Empire — a market stall in ${city.shortName} is £${businessBuyPrice('stall', city)} and you started with £120, so shifts first, stall next, café/pub after. “For sale” signs at the market, café and pub show the ladder in-world. Skip the guide whenever; this goal waits in 📱 Goals.`,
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
