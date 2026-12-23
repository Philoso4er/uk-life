// The casino floor: slots + roulette-lite at the arcade/bookies, in-game
// money ONLY (no real-money purchase can stake, win or cash out — top-ups
// buy in-game cash for the whole game, and winnings never leave it).
//
// Responsible-play design is the system, not a footnote:
//  - ONE hard daily stake cap across ALL gambling (slots, roulette,
//    scratchcards, horses, accumulator): £20 staked, 10 plays, and a hard
//    £15 net-loss ceiling — a bet that could breach it is refused outright.
//  - A real-time cooldown between plays, and a 30-minute breather after
//    three straight losses or a £10 net loss on the day.
//  - No play at all while skint (< £20), in rent arrears, or self-excluded;
//    a one-tap 7-day self-exclusion lock sits next to the machines.
//  - Paytables are honest about the house edge (slots RTP ≈ 76%, roulette
//    is a real 37-pocket wheel) and the copy says so.
// Scratchcards/accas stay the UK flavour; this is the floor they sit on.
import type { SaveState } from './types';
import { london, now } from './time';
import { track } from './analytics';

const r2 = (n: number) => Math.round(n * 100) / 100;

export const CASINO_DAILY_STAKE_CAP = 20;
export const CASINO_DAILY_LOSS_CAP = 15;
export const CASINO_DAILY_PLAYS_CAP = 10;
export const CASINO_COOLDOWN_MS = 2 * 60000; // between any two gambling plays
export const CASINO_BREATHER_MS = 30 * 60000; // after a losing run / heavy day
export const CASINO_BREATHER_LOSS = 10; // net loss that triggers the breather
export const CASINO_MIN_BALANCE = 20; // rent first, love
export const SELF_EXCLUDE_MS = 7 * 86400000;

export const RESPONSIBLE_COPY =
  'In-game money only — nothing here can be bought, sold or cashed out. The house edge is real: ' +
  'slots pay back about 76p in the £1 over time, and roulette has a green zero for a reason. ' +
  'Hard caps: £20 staked, 10 plays and £15 net loss per day, across every bet in the game. ' +
  'When the fun stops, stop. If gambling ever stops being a game in real life: BeGambleAware.org, ' +
  'GamStop for self-exclusion, National Gambling Helpline 0808 8020 133 (free, 24/7).';

export type CasinoState = NonNullable<SaveState['casino']>;
const freshCasino = (day: string): CasinoState => ({
  day, staked: 0, returned: 0, plays: 0, lossStreak: 0, cooldownUntil: 0, selfExcludedUntil: 0,
});

/** Today's counters (reset on a new London day; cooldowns/exclusion persist). */
export function casinoOf(s: SaveState, dateKey: string = london().dateKey): CasinoState {
  if (!s.casino || typeof s.casino !== 'object') s.casino = freshCasino(dateKey);
  const c = s.casino;
  for (const k of ['staked', 'returned', 'plays', 'lossStreak', 'cooldownUntil', 'selfExcludedUntil'] as const) {
    if (!Number.isFinite(c[k]) || c[k] < 0) c[k] = 0;
  }
  if (c.day !== dateKey) {
    const { cooldownUntil, selfExcludedUntil } = c;
    s.casino = { ...freshCasino(dateKey), cooldownUntil, selfExcludedUntil };
  }
  return s.casino;
}
export const casinoNet = (s: SaveState, dateKey?: string) => {
  const c = casinoOf(s, dateKey);
  return r2(c.returned - c.staked);
};
export const casinoStakeLeft = (s: SaveState, dateKey?: string) =>
  Math.max(0, r2(CASINO_DAILY_STAKE_CAP - casinoOf(s, dateKey).staked));

const minsLeft = (until: number, t: number) => Math.max(1, Math.ceil((until - t) / 60000));

/**
 * Why a stake of `stake` can't be placed right now (null = it can). This is
 * the single gate for every gambling action in the game, so the caps can't
 * be dodged by switching from slots to scratchcards.
 */
export function gamblingBlock(s: SaveState, stake: number, t: number = now(), dateKey: string = london(t).dateKey): string | null {
  const c = casinoOf(s, dateKey);
  if (c.selfExcludedUntil > t) return `You locked the machines for a week. ${Math.ceil((c.selfExcludedUntil - t) / 86400000)} day(s) left — good call, stick to it.`;
  if (s.arrears > 0) return 'The cashier: “You’re in rent arrears, love. Not a chance.” Fair.';
  if (s.money < CASINO_MIN_BALANCE) return 'The cashier: “Rent first, love.” You know she’s right.';
  if (c.cooldownUntil > t) return `Breather time — the machines are cooling off for ${minsLeft(c.cooldownUntil, t)} more min. Tea? Walk? Both?`;
  if (c.plays >= CASINO_DAILY_PLAYS_CAP) return `${CASINO_DAILY_PLAYS_CAP} bets today is the house limit. The floor is closed to you until tomorrow.`;
  if (c.staked + stake > CASINO_DAILY_STAKE_CAP) return `Daily stake cap: £${CASINO_DAILY_STAKE_CAP} across all betting, and you’ve staked £${c.staked} of it. That’s the lot for today.`;
  const net = r2(c.returned - c.staked);
  if (net - stake < -CASINO_DAILY_LOSS_CAP) return `That stake could take you past the hard £${CASINO_DAILY_LOSS_CAP} daily loss cap (you’re ${net < 0 ? `£${Math.abs(net)} down` : net > 0 ? `£${net} up` : 'even'} today). The machine says no, and it means it.`;
  return null;
}

/**
 * Record a settled bet: counters, cooldown, and the breather if the day is
 * going badly. Returns a suffix line to append to the result when a
 * breather kicks in ('' otherwise).
 */
export function recordBet(s: SaveState, stake: number, returned: number, t: number = now(), dateKey: string = london(t).dateKey): string {
  const c = casinoOf(s, dateKey);
  c.staked = r2(c.staked + stake);
  c.returned = r2(c.returned + returned);
  c.plays += 1;
  c.lossStreak = returned > stake ? 0 : returned === stake ? c.lossStreak : c.lossStreak + 1;
  const net = r2(c.returned - c.staked);
  const breather = c.lossStreak >= 3 || net <= -CASINO_BREATHER_LOSS;
  c.cooldownUntil = t + (breather ? CASINO_BREATHER_MS : CASINO_COOLDOWN_MS);
  if (breather) {
    c.lossStreak = 0;
    track('casino_breather', { net: Math.round(net) });
    return ` That’s enough for a bit — the floor’s put you on a 30-minute breather (you’re ${net < 0 ? `£${Math.abs(net)} down` : 'even'} today, caps reset tomorrow). When the fun stops, stop.`;
  }
  return '';
}

/** Lock yourself out of every bet in the game for 7 days. One tap, no undo. */
export function selfExclude(s: SaveState, t: number = now()): string {
  const c = casinoOf(s, london(t).dateKey);
  c.selfExcludedUntil = t + SELF_EXCLUDE_MS;
  track('casino_self_exclude', {});
  return 'Done. Every machine, scratchcard and bet in the game is locked to you for 7 days. No undo button — that’s the point. Tea’s on the house.';
}
export const isSelfExcluded = (s: SaveState, t: number = now()) => casinoOf(s, london(t).dateKey).selfExcludedUntil > t;

// ------------------------------------------------------------------ slots
export interface SlotSymbol { id: string; emoji: string; weight: number; /** total return for three of a kind on a £1 spin */ three: number }
export const SLOT_SYMBOLS: SlotSymbol[] = [
  { id: 'cherry', emoji: '🍒', weight: 30, three: 3 },
  { id: 'lemon', emoji: '🍋', weight: 25, three: 4 },
  { id: 'bell', emoji: '🔔', weight: 20, three: 6 },
  { id: 'star', emoji: '⭐', weight: 15, three: 10 },
  { id: 'seven', emoji: '7️⃣', weight: 10, three: 25 },
];
/** Any pair returns the stake. Everything else returns nothing. */
export const SLOT_PAIR_RETURN = 1;
export const SLOTS_STAKE = 1;

const pickSymbol = (rng: () => number): SlotSymbol => {
  const total = SLOT_SYMBOLS.reduce((a, x) => a + x.weight, 0);
  let r = rng() * total;
  for (const sym of SLOT_SYMBOLS) {
    r -= sym.weight;
    if (r < 0) return sym;
  }
  return SLOT_SYMBOLS[SLOT_SYMBOLS.length - 1];
};
export interface SlotResult { reels: SlotSymbol[]; payout: number; kind: 'jackpot' | 'three' | 'pair' | 'none' }
export function spinSlots(rng: () => number = Math.random): SlotResult {
  const reels = [pickSymbol(rng), pickSymbol(rng), pickSymbol(rng)];
  const [a, b, c] = reels;
  if (a.id === b.id && b.id === c.id) return { reels, payout: a.three, kind: a.id === 'seven' ? 'jackpot' : 'three' };
  if (a.id === b.id || b.id === c.id || a.id === c.id) return { reels, payout: SLOT_PAIR_RETURN, kind: 'pair' };
  return { reels, payout: 0, kind: 'none' };
}
/** Exact expected return per £1 spin, by enumeration (for tests + honesty). */
export function slotsRtp(): number {
  const total = SLOT_SYMBOLS.reduce((a, x) => a + x.weight, 0);
  let ev = 0;
  for (const a of SLOT_SYMBOLS) for (const b of SLOT_SYMBOLS) for (const c of SLOT_SYMBOLS) {
    const p = (a.weight / total) * (b.weight / total) * (c.weight / total);
    const pay = a.id === b.id && b.id === c.id ? a.three : a.id === b.id || b.id === c.id || a.id === c.id ? SLOT_PAIR_RETURN : 0;
    ev += p * pay;
  }
  return ev;
}

// ------------------------------------------------------------------ roulette-lite
export const ROULETTE_RED = new Set([1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36]);
export const ROULETTE_COLOUR_STAKE = 2; // pays £4 total (18/37)
export const ROULETTE_GREEN_STAKE = 1; // pays £14 total (1/37) — the mug's bet, labelled as such
export type RouletteBet = 'red' | 'black' | 'green';
export interface RouletteResult { pocket: number; colour: RouletteBet; payout: number }
export function spinRoulette(bet: RouletteBet, rng: () => number = Math.random): RouletteResult {
  const pocket = Math.floor(rng() * 37); // 0..36, a real wheel
  const colour: RouletteBet = pocket === 0 ? 'green' : ROULETTE_RED.has(pocket) ? 'red' : 'black';
  const payout = colour !== bet ? 0 : bet === 'green' ? 14 : ROULETTE_COLOUR_STAKE * 2;
  return { pocket, colour, payout };
}
