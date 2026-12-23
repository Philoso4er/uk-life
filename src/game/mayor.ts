// Mayor policies + campaigning (roadmap: elections depth). Every candidate
// stands on one policy; the winner's policy is IN FORCE for the following
// week in that city — it moves real prices (action costs by category, the
// Monday bill, the local fare) and biases which event cards turn up.
// Campaign actions bank extra votes for whoever you're backing (usually
// you), with daily caps so a sash can't be bought in an afternoon.
//
// This module is deliberately dependency-light (types + time + analytics)
// so economy/actions/events can all read policy effects without cycles.
// Candidate selection and resolving the vote stay in retention.ts.
import type { PriceCategory } from './city';
import type { SaveState } from './types';
import { addDays, london } from './time';
import { track } from './analytics';

const r2 = (n: number) => Math.round(n * 100) / 100;
/** Deterministic 0..1 from a string (same trick as retention.ts). */
const seed = (s: string) => {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return (h >>> 0) / 4294967296;
};
/** Monday date key of the week containing a London date key. */
export const weekKeyOfDate = (dateKey: string) => {
  const dow = new Date(dateKey + 'T12:00:00Z').getUTCDay();
  return addDays(dateKey, -((dow + 6) % 7));
};

export interface MayorPolicy {
  id: string;
  emoji: string;
  label: string;
  /** one-line manifesto, shown on the ballot */
  pledge: string;
  /** what it actually does while in force, shown when active */
  effect: string;
  /** action-cost multipliers by category while in force */
  priceMods: Partial<Record<PriceCategory, number>>;
  /** shared/signature event id -> weight multiplier while in force */
  eventMods: Record<string, number>;
  /** Monday bill multipliers (rent freeze / council-tax holiday) */
  rentMult?: number;
  councilTaxMult?: number;
  /** local travel fare multiplier */
  fareMult?: number;
}

export const MAYOR_POLICIES: MayorPolicy[] = [
  {
    id: 'cheap-pints', emoji: '🍺', label: 'Cheaper Nights Out',
    pledge: 'Hospitality rates relief: food and drink down, quiz nights up.',
    effect: 'Food −10%, drink −15% in this city this week. Party/stag cards turn up more.',
    priceMods: { food: 0.9, drink: 0.85 },
    eventMods: { party: 2, stag: 1.8, birthday: 1.5 },
  },
  {
    id: 'market-days', emoji: '🧺', label: 'Market Days',
    pledge: 'Stall rents slashed, essentials cheaper, traders looked after.',
    effect: 'Food −10%, essentials −15% in this city this week. Parcel/market cards turn up more.',
    priceMods: { food: 0.9, essentials: 0.85 },
    eventMods: { parcel: 1.8, birthday: 1.4 },
  },
  {
    id: 'rent-freeze', emoji: '🏠', label: 'Rent Freeze',
    pledge: 'No rent rises on my watch, and 10% off this week’s bill.',
    effect: 'Rent billed at 90% this Monday in this city. Landlord cards turn up less.',
    priceMods: {},
    eventMods: { inspection: 0.4, boiler: 0.6 },
    rentMult: 0.9,
  },
  {
    id: 'bins-and-streets', emoji: '🗑️', label: 'Bins & Clean Streets',
    pledge: 'Bin day you can set your watch by. Council tax holiday, too.',
    effect: 'Council tax billed at 70% this Monday in this city. Bin/fox cards turn up less.',
    priceMods: { essentials: 0.95 },
    eventMods: { bins: 0.3, fox: 0.5 },
    councilTaxMult: 0.7,
  },
  {
    id: 'cheap-travel', emoji: '🚇', label: 'Cheap Travel Week',
    pledge: 'Half-price local fares. Go somewhere. Anywhere. Cheaply.',
    effect: 'Local travel fare halved in this city this week. Strike cards turn up less.',
    priceMods: {},
    eventMods: { strike: 0.4 },
    fareMult: 0.5,
  },
  {
    id: 'night-economy', emoji: '🌙', label: 'Night Economy',
    pledge: 'Later licences, cheaper leisure, the town stays up.',
    effect: 'Leisure −20%, drink −10% in this city this week. Party/gig cards turn up more.',
    priceMods: { leisure: 0.8, drink: 0.9 },
    eventMods: { party: 2.2, stag: 1.6 },
  },
];
export const POLICY_BY_ID: Record<string, MayorPolicy> = Object.fromEntries(MAYOR_POLICIES.map((p) => [p.id, p]));

/**
 * The policy an NPC candidate stands on: deterministic from term+city+name,
 * and nudged so the three names on one ballot don't all pledge the same
 * thing (slot = position on the ballot).
 */
export function policyForCandidate(term: string, cityId: string, _name: string, slot = 0): MayorPolicy {
  // one rotation per ballot, offset by slot: the three NPCs always pledge
  // three different policies, and the set rotates week to week
  const start = Math.floor(seed(`${term}|policy|${cityId}`) * MAYOR_POLICIES.length);
  return MAYOR_POLICIES[(start + slot) % MAYOR_POLICIES.length];
}
/** The policy you're standing on (your pick, or a sensible default). */
export function platformOf(s: SaveState): MayorPolicy {
  return POLICY_BY_ID[s.retention.mayor.platform] ?? MAYOR_POLICIES[0];
}
export function setPlatform(s: SaveState, policyId: string) {
  if (!POLICY_BY_ID[policyId]) return;
  s.retention.mayor.platform = policyId;
  track('mayor_platform', { policy: policyId });
}

// ------------------------------------------------------------------ in force
export interface ActivePolicy {
  policy: MayorPolicy;
  city: string;
  /** Monday week key it applies to */
  term: string;
  mayor: string;
}
/**
 * The policy in force for `cityId` in the current week, or null. A policy
 * only ever applies to the city whose mayor won it, and only for its term
 * week — travel elsewhere or wait a week and prices are back to normal.
 */
export function activePolicy(s: SaveState, cityId: string = s.city, dateKey: string = london().dateKey): ActivePolicy | null {
  const a = s.retention?.mayor?.activePolicy;
  if (!a || a.city !== cityId || a.term !== weekKeyOfDate(dateKey)) return null;
  const policy = POLICY_BY_ID[a.id];
  return policy ? { policy, city: a.city, term: a.term, mayor: a.mayor } : null;
}
/** Put the winner's policy in force for the week after the term they won. */
export function enactPolicy(s: SaveState, policyId: string, cityId: string, wonTerm: string, mayorName: string) {
  if (!POLICY_BY_ID[policyId]) return;
  s.retention.mayor.activePolicy = { id: policyId, city: cityId, term: addDays(wonTerm, 7), mayor: mayorName };
}

/** Action-cost multiplier from the active policy (1 = no policy effect). */
export const policyPriceMult = (s: SaveState, cat: PriceCategory, cityId: string = s.city) =>
  activePolicy(s, cityId)?.policy.priceMods[cat] ?? 1;
/** Event-deck weight multiplier from the active policy. */
export const policyEventMult = (s: SaveState, eventId: string, cityId: string = s.city) =>
  activePolicy(s, cityId)?.policy.eventMods[eventId] ?? 1;
/** Monday rent multiplier for a city's bill (rent freeze). */
export const policyRentMult = (s: SaveState, cityId: string) => activePolicy(s, cityId)?.policy.rentMult ?? 1;
/** Monday council-tax multiplier for a city's bill (bins & streets). */
export const policyCouncilTaxMult = (s: SaveState, cityId: string) => activePolicy(s, cityId)?.policy.councilTaxMult ?? 1;
/** Local fare under the active policy (cheap travel week), rounded to pence. */
export const policyFare = (s: SaveState, fare: number, cityId: string = s.city) =>
  r2(fare * (activePolicy(s, cityId)?.policy.fareMult ?? 1));

// ------------------------------------------------------------------ campaigning
export interface CampaignAction {
  id: string;
  emoji: string;
  label: string;
  note: string;
  /** in-game money cost (0 = free, just your time) */
  cost: number;
  /** base votes banked; hustings scale with Charm */
  votes: number;
  /** times per day */
  perDay: number;
  charmScaled?: boolean;
}
export const CAMPAIGN_ACTIONS: CampaignAction[] = [
  { id: 'leaflet', emoji: '🗞️', label: 'Leaflet the high street', note: '£5 of printing. Every letterbox, one doormat at a time.', cost: 5, votes: 6, perDay: 2 },
  { id: 'hustings', emoji: '🎤', label: 'Pub hustings', note: 'Free. Answer questions about bins. Charm helps.', cost: 0, votes: 5, perDay: 1, charmScaled: true },
  { id: 'posters', emoji: '🪧', label: 'Poster run', note: '£12. Your face, every lamppost, legally-ish.', cost: 12, votes: 14, perDay: 1 },
  { id: 'doorstep', emoji: '🚪', label: 'Knock on doors', note: 'Free. Tea will be offered. Bins will be discussed.', cost: 0, votes: 4, perDay: 2 },
];
export const CAMPAIGN_BY_ID: Record<string, CampaignAction> = Object.fromEntries(CAMPAIGN_ACTIONS.map((a) => [a.id, a]));

/** Who your campaigning helps: you if standing, else whoever you voted for. */
export const campaignTarget = (s: SaveState): string => (s.retention.mayor.standing ? 'you' : s.retention.mayor.vote);
export const campaignBoostFor = (s: SaveState, candidateId: string) =>
  Math.max(0, Math.floor(Number(s.retention.mayor.campaignBoosts?.[candidateId]) || 0));

function doneToday(s: SaveState, actionId: string, dateKey: string): number {
  const raw = s.retention.mayor.campaignDone?.[actionId] ?? '';
  const [day, n] = raw.split(':');
  return day === dateKey ? Math.max(0, Math.floor(Number(n) || 0)) : 0;
}
/** Why this campaign action can't run right now (or null if it can). */
export function campaignBlock(s: SaveState, actionId: string, dateKey: string = london().dateKey): string | null {
  const a = CAMPAIGN_BY_ID[actionId];
  if (!a) return 'No such campaign action.';
  if (!campaignTarget(s)) return 'Stand yourself or vote for someone first — campaigning needs a candidate.';
  if (doneToday(s, actionId, dateKey) >= a.perDay) return `Done that ${a.perDay}× today. Even candidates need sleep.`;
  if (a.cost > s.money) return 'Card declined. Campaigns run on money and biscuits; you have neither.';
  return null;
}
/**
 * Do a campaign action: pay, bank votes for your candidate, return the
 * result line. Caller checks campaignBlock first (this re-checks and
 * returns the block reason as the line if it can't run).
 */
export function doCampaign(s: SaveState, actionId: string, dateKey: string = london().dateKey): string {
  const why = campaignBlock(s, actionId, dateKey);
  if (why) return why;
  const a = CAMPAIGN_BY_ID[actionId];
  const target = campaignTarget(s);
  s.money = r2(s.money - a.cost);
  const votes = a.votes + (a.charmScaled ? Math.round(s.skills.charm) : 0);
  const m = s.retention.mayor;
  m.campaignBoosts = { ...(m.campaignBoosts ?? {}), [target]: campaignBoostFor(s, target) + votes };
  m.campaignDone = { ...(m.campaignDone ?? {}), [actionId]: `${dateKey}:${doneToday(s, actionId, dateKey) + 1}` };
  s.stats.actions++;
  track('mayor_campaign', { action: actionId, self: target === 'you' });
  const who = target === 'you' ? 'your campaign' : `${target}’s campaign`;
  return `${a.emoji} ${a.label}: +${votes} votes banked for ${who}${a.cost ? ` (−£${a.cost})` : ''}. The sash gets closer.`;
}

/** Fresh ballot, fresh campaign: called on week rollover. */
export function resetCampaign(s: SaveState) {
  s.retention.mayor.campaignBoosts = {};
  s.retention.mayor.campaignDone = {};
  s.retention.mayor.platform = '';
}