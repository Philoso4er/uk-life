// Shareable starting-roll card ("My Boro life") — the day-one hook Lagos
// Life gets from its birth lottery, in UK Life's own voice. The roll is
// deterministic from the save id, so the same life always shows the same
// card, and it only ever describes the real start (£120, a sofa, no job)
// plus flavour: a trait, a curse and a lucky charm. Nothing here changes
// gameplay — it is a screenshot waiting to happen.
import type { CityDef } from './city';
import type { SaveState } from './types';

const TRAITS = [
  'Queue whisperer — always picks the fast till',
  'Meal-deal economist',
  'Can parallel park first try (allegedly)',
  'Knows every bus route by heart',
  'Charity-shop sniper',
  'Group-chat admin energy',
  'Rain radar in human form',
  'Last-train sprinter',
  'Chip-shop loyalist',
  'DIY YouTube graduate',
  'Pub-quiz ringer',
  'Sofa-surfing diplomat',
] as const;

const CURSES = [
  'Every umbrella you buy lasts one (1) journey',
  'The self-checkout always calls for assistance',
  'Your train is the one held at a red signal',
  'Seagulls have your number',
  'The landlord texts at 7am. Always.',
  'You will step in the puddle. The deep one.',
  'Bin day moves whenever you learn it',
  'Your card declines at exactly £30.01',
  'Someone always takes your seat on the bus',
  'The kettle takes forever when guests arrive',
] as const;

const CHARMS = [
  'A lucky Greggs-ish napkin',
  '£2 coin from 1998, kept for emergencies',
  'A bus pass that never quite expires',
  'Mum’s “text me when you’re home”',
  'A house key that opens nothing (yet)',
  'One (1) emergency sausage roll',
  'A coat with a secret pocket',
  'The good mug. Nobody else touches it.',
] as const;

const TITLES: Record<string, string> = {
  middlesbrough: 'My Boro life',
  peckwell: 'My Peckwell life',
  manchester: 'My Manchester life',
  hartlepool: 'My Hartlepool life',
  sunderland: 'My Sunderland life',
  london: 'My London life',
  lagos: 'My Lagos life',
};

/** Small stable string hash (FNV-1a) — same save, same roll, forever. */
export function rollSeed(id: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < id.length; i++) {
    h ^= id.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

const pick = <T,>(list: readonly T[], seed: number, salt: number): T =>
  list[(seed >>> salt) % list.length];

export interface LifeCard {
  title: string;
  name: string;
  cityName: string;
  /** the honest starting hand, as dealt to every new life */
  hand: string[];
  trait: string;
  curse: string;
  charm: string;
  /** 1–100 "starting luck" — pure flavour, shown as a score to argue about */
  luck: number;
}

export function lifeCardFor(s: SaveState, city: CityDef): LifeCard {
  const seed = rollSeed(s.id);
  const sofa = city.homes.sofa;
  return {
    title: TITLES[city.id] ?? `My ${city.shortName} life`,
    name: s.name,
    cityName: city.name,
    hand: [
      `£120 in the bank`,
      `${sofa.landlord}’s sofa (rent: £0, dignity: negotiable)`,
      `No job. Yet.`,
      `Pint locally: £${city.economy.pint.toFixed(2)}`,
    ],
    trait: pick(TRAITS, seed, 0),
    curse: pick(CURSES, seed, 8),
    charm: pick(CHARMS, seed, 16),
    luck: 1 + ((seed >>> 24) % 100),
  };
}

/** Plain-text version for clipboard / share sheets without file support. */
export function lifeCardText(card: LifeCard, url = 'https://uklife.vercel.app'): string {
  return [
    `🎲 ${card.title} — ${card.name}`,
    `Starting hand: ${card.hand.join(' · ')}`,
    `✨ Trait: ${card.trait}`,
    `🌧️ Curse: ${card.curse}`,
    `🍀 Lucky charm: ${card.charm}`,
    `Starting luck: ${card.luck}/100`,
    `Roll your own: ${url}`,
  ].join('\n');
}
