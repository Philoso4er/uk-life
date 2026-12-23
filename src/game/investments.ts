// Playable investing (depth audit): three parody funds with deterministic
// daily prices, so every player sees the same market and prices can't be
// rerolled by reloading. Game money only; values can go down as well as up.
import type { SaveState } from './types';

export interface Fund { id: string; emoji: string; name: string; blurb: string; base: number; vol: number; drift: number }
export const FUNDS: Fund[] = [
  { id: 'ftseish', emoji: '🇬🇧', name: 'FTSE-ish 100', blurb: 'Banks, oil, and a supermarket. Boring on purpose.', base: 100, vol: 0.03, drift: 0.001 },
  { id: 'techish', emoji: '💻', name: 'Tech-ish Growth', blurb: 'Apps that lose money beautifully. Volatile.', base: 64, vol: 0.09, drift: 0.003 },
  { id: 'coinish', emoji: '🪙', name: 'Coin-ish', blurb: 'A coin. Ish. Nobody can explain it. It moves anyway.', base: 210, vol: 0.18, drift: 0.002 },
];
export const FUND_BY_ID: Record<string, Fund> = Object.fromEntries(FUNDS.map((f) => [f.id, f]));

const seed = (s: string) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return ((h >>> 0) % 10000) / 10000; };
const dayNum = (key: string) => Math.floor(Date.parse(key + 'T12:00:00Z') / 86400000);

/** Deterministic price for a London date key (YYYY-MM-DD): seeded random walk from a fixed epoch. */
export function fundPrice(fund: Fund, dateKey: string): number {
  const days = Math.max(0, dayNum(dateKey) - dayNum('2026-01-01'));
  let p = fund.base;
  for (let d = 0; d < days; d++) p *= 1 + fund.drift + (seed(`${fund.id}|${d}`) - 0.5) * 2 * fund.vol;
  return Math.max(1, Math.round(p * 100) / 100);
}
export const fundChange = (fund: Fund, dateKey: string) => {
  const prev = new Date(Date.parse(dateKey + 'T12:00:00Z') - 86400000).toISOString().slice(0, 10);
  const a = fundPrice(fund, prev), b = fundPrice(fund, dateKey);
  return a ? (b - a) / a : 0;
};

export type Holdings = Record<string, { units: number; cost: number }>;
export const holdingsOf = (s: SaveState): Holdings => (s.investments ??= {});
export const portfolioValue = (s: SaveState, dateKey: string) =>
  Math.round(Object.entries(s.investments ?? {}).reduce((a, [id, h]) => a + (FUND_BY_ID[id] ? h.units * fundPrice(FUND_BY_ID[id], dateKey) : 0), 0) * 100) / 100;

const r2 = (n: number) => Math.round(n * 100) / 100;
/** Buy £amount worth (fractional units). Returns error or null. */
export function buyFund(s: SaveState, id: string, amount: number, dateKey: string): string | null {
  const f = FUND_BY_ID[id]; if (!f) return 'No such fund.';
  if (!(amount >= 10)) return 'Minimum £10. This is investing, not a scratchcard.';
  if (s.money < amount) return 'Card declined. Invest what you have, not what you wish you had.';
  const price = fundPrice(f, dateKey);
  const h = holdingsOf(s)[id] ??= { units: 0, cost: 0 };
  h.units = Math.round((h.units + amount / price) * 10000) / 10000;
  h.cost = r2(h.cost + amount);
  s.money = r2(s.money - amount);
  return null;
}
/** Sell everything in a fund. Returns proceeds or error string. */
export function sellFund(s: SaveState, id: string, dateKey: string): number | string {
  const f = FUND_BY_ID[id]; const h = s.investments?.[id];
  if (!f || !h?.units) return 'Nothing to sell.';
  const proceeds = r2(h.units * fundPrice(f, dateKey));
  s.money = r2(s.money + proceeds);
  delete holdingsOf(s)[id];
  return proceeds;
}
