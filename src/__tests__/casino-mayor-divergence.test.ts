// Roadmap piece C: casino floor (hard caps), mayor policies with real
// effects + campaigning, and per-city divergence (prices/events/NPC flavour).
import { describe, expect, it } from 'vitest';
import { migrate, newSave, weeklyBills, type GameEvent } from '../game/economy';
import { randomAvatar } from '../game/avatar';
import { ACTION_BY_ID, actionCost, actionsFor, completeAction, type ActionCtx } from '../game/actions';
import {
  CASINO_BREATHER_MS, RESPONSIBLE_COPY, casinoNet, casinoOf, gamblingBlock, isSelfExcluded,
  recordBet, selfExclude, slotsRtp, spinRoulette, spinSlots,
} from '../game/casino';
import {
  activePolicy, campaignBlock, campaignBoostFor, doCampaign, enactPolicy, policyEventMult,
  policyFare, setPlatform,
} from '../game/mayor';
import { ensureWeek, mayorPoll, resolveMayor, standForMayor, weekKeyOf } from '../game/retention';
import { EVENTS, eventWeight } from '../game/events';
import { CITIES, HARTLEPOOL, LONDON, PECKWELL } from '../game/cities';
import { addDays, london } from '../game/time';
import type { CityDef } from '../game/city';

const fresh = () => newSave('Test', randomAvatar());
const MON = '2026-07-13'; // a Monday
const ctx = (city: CityDef): ActionCtx => ({ raining: false, regulars: 3, t: london(Date.UTC(2026, 6, 15, 10, 0)), city });
/** Enact a policy so it is in force in the current real week. */
const enactNow = (s: ReturnType<typeof fresh>, policyId: string, cityId = 'peckwell') =>
  enactPolicy(s, policyId, cityId, addDays(weekKeyOf(london().dateKey), -7), 'Test Mayor');

describe('casino floor: paytables are honest', () => {
  it('slots RTP is a real house edge, not a money printer', () => {
    expect(slotsRtp()).toBeGreaterThan(0.7);
    expect(slotsRtp()).toBeLessThan(0.82);
    expect(RESPONSIBLE_COPY).toMatch(/76p/);
    expect(RESPONSIBLE_COPY).toMatch(/in-game money only/i);
    expect(RESPONSIBLE_COPY).toMatch(/BeGambleAware/);
  });
  it('slots: three sevens jackpots, a pair returns the stake', () => {
    const seq = (vals: number[]) => { let i = 0; return () => vals[i++ % vals.length]; };
    expect(spinSlots(seq([0.95, 0.95, 0.95]))).toMatchObject({ payout: 25, kind: 'jackpot' });
    expect(spinSlots(seq([0.01, 0.01, 0.5]))).toMatchObject({ payout: 1, kind: 'pair' });
    expect(spinSlots(seq([0.01, 0.4, 0.95])).payout).toBe(0);
  });
  it('roulette-lite is a real 37-pocket wheel with a green zero', () => {
    expect(spinRoulette('green', () => 0)).toMatchObject({ pocket: 0, colour: 'green', payout: 14 });
    expect(spinRoulette('red', () => 0).payout).toBe(0); // zero beats red AND black
    expect(spinRoulette('black', () => 0).payout).toBe(0);
    expect(spinRoulette('red', () => 1.5 / 37)).toMatchObject({ pocket: 1, colour: 'red', payout: 4 });
    expect(spinRoulette('black', () => 2.5 / 37)).toMatchObject({ pocket: 2, colour: 'black', payout: 4 });
  });
  it('slots/roulette live at both the arcade and the bookies', () => {
    for (const id of ['slots', 'roulette-red', 'roulette-black', 'roulette-green', 'casino-info', 'casino-lock']) {
      expect([ACTION_BY_ID[id].venue].flat()).toEqual(expect.arrayContaining(['arcade', 'bookies']));
    }
  });
});

describe('casino floor: hard daily caps across ALL gambling', () => {
  it('stake cap, plays cap and loss cap are hard stops', () => {
    const s = fresh();
    const t0 = Date.now();
    const day = london(t0).dateKey;
    expect(gamblingBlock(s, 15, t0, day)).toBeNull();
    // a single stake that could breach the £15 loss ceiling is refused too
    expect(gamblingBlock(s, 16, t0, day)).toMatch(/loss cap/);
    // win some back so only the stake cap binds, not the loss cap
    recordBet(s, 18, 18, t0, day);
    expect(gamblingBlock(s, 3, t0 + 3 * 60000, day)).toMatch(/stake cap/);
    expect(gamblingBlock(s, 2, t0 + 3 * 60000, day)).toBeNull();
    casinoOf(s, day).plays = 10;
    expect(gamblingBlock(s, 1, t0 + 3 * 60000, day)).toMatch(/house limit/);
  });
  it('three straight losses trigger a 30-minute breather; loss cap then refuses', () => {
    const s = fresh();
    const t0 = Date.now();
    const day = london(t0).dateKey;
    recordBet(s, 5, 0, t0, day);
    recordBet(s, 5, 0, t0 + 3 * 60000, day);
    const tail = recordBet(s, 5, 0, t0 + 6 * 60000, day);
    expect(tail).toMatch(/breather/);
    expect(casinoNet(s, day)).toBe(-15);
    expect(gamblingBlock(s, 1, t0 + 7 * 60000, day)).toMatch(/Breather/);
    // even after the breather, the £15 net-loss ceiling refuses any stake
    expect(gamblingBlock(s, 1, t0 + 6 * 60000 + CASINO_BREATHER_MS + 1000, day)).toMatch(/loss cap/);
  });
  it('cooldown between plays cannot be dodged by switching games', () => {
    const s = fresh();
    const t0 = Date.now();
    const day = london(t0).dateKey;
    recordBet(s, 1, 1, t0, day); // a slots pair, stake back
    expect(gamblingBlock(s, 2, t0 + 30000, day)).toMatch(/Breather|cooling off/);
    expect(gamblingBlock(s, 2, t0 + 121000, day)).toBeNull();
  });
  it('no betting while skint, in arrears, or self-excluded', () => {
    const s = fresh();
    s.money = 19;
    expect(gamblingBlock(s, 1)).toMatch(/Rent first/);
    s.money = 120;
    s.arrears = 1;
    expect(gamblingBlock(s, 1)).toMatch(/arrears/);
    s.arrears = 0;
    selfExclude(s);
    expect(isSelfExcluded(s)).toBe(true);
    expect(gamblingBlock(s, 1)).toMatch(/locked/);
  });
  it('scratchcards count towards the same cap, and winnings are not earnings', () => {
    const s = fresh();
    const earned = s.stats.earned;
    completeAction(s, ACTION_BY_ID.scratch, ctx(PECKWELL), []);
    expect(casinoOf(s).staked).toBe(2);
    expect(casinoOf(s).plays).toBe(1);
    expect(s.stats.earned).toBe(earned);
    completeAction(s, ACTION_BY_ID.slots, ctx(PECKWELL), []);
    expect(casinoOf(s).staked).toBe(3);
    expect(s.stats.earned).toBe(earned);
  });
  it('counters reset on a new day but self-exclusion persists', () => {
    const s = fresh();
    selfExclude(s);
    recordBet(s, 5, 0, Date.now(), '2026-07-13');
    const c = casinoOf(s, '2026-07-14');
    expect(c.staked).toBe(0);
    expect(c.selfExcludedUntil).toBeGreaterThan(Date.now());
  });
});

describe('mayor policies: real effects for the term', () => {
  it('the three NPC candidates pledge three different policies', () => {
    const s = fresh();
    ensureWeek(s, [], MON);
    const poll = mayorPoll(s, MON);
    expect(new Set(poll.map((c) => c.policy.id)).size).toBe(3);
    expect(mayorPoll(s, MON).map((c) => c.policy.id)).toEqual(poll.map((c) => c.policy.id)); // deterministic
  });
  it('winning enacts your platform for the following week, in that city only', () => {
    const s = fresh();
    ensureWeek(s, [], MON);
    standForMayor(s, true);
    setPlatform(s, 'rent-freeze');
    for (let i = 0; i < 20; i++) s.rel[`npc:X${i}`] = { pts: 80, last: 0, streak: 1, day: MON, cds: {} };
    s.streak.count = 10;
    const out: GameEvent[] = [];
    resolveMayor(s, out);
    expect(s.retention.mayor.lastWinner).toBe(s.name);
    expect(activePolicy(s, 'peckwell', '2026-07-21')?.policy.id).toBe('rent-freeze');
    expect(activePolicy(s, 'peckwell', '2026-07-27')).toBeNull(); // term over
    expect(activePolicy(s, 'london', '2026-07-21')).toBeNull(); // wrong city
    expect(out.some((e) => e.type === 'phone' && /Rent Freeze/.test(e.text))).toBe(true);
  });
  it('cheap-pints week moves real prices, including the city-priced pint', () => {
    const s = fresh();
    const pint = actionsFor('pub', 'pub', PECKWELL).find((a) => a.id === 'pint')!;
    expect(actionCost(s, pint, ctx(PECKWELL))).toBe(7.2);
    enactNow(s, 'cheap-pints');
    expect(actionCost(s, pint, ctx(PECKWELL))).toBe(6.12); // 7.20 x 0.85
    const sroll = ACTION_BY_ID.sroll;
    expect(actionCost(s, sroll, ctx(PECKWELL))).toBe(1.22); // 1.35 x 0.9 food
    // ...but only in the mayor's city
    expect(actionCost(s, sroll, ctx(HARTLEPOOL))).toBe(1.08); // Hartlepool food mod only
  });
  it('rent freeze and council-tax holiday move the Monday bill', () => {
    const s = fresh();
    s.home = 'flatshare';
    s.rent = 100;
    const base = weeklyBills(s)[0];
    enactNow(s, 'rent-freeze');
    expect(weeklyBills(s)[0].rentDue).toBe(90);
    expect(weeklyBills(s)[0].councilTax).toBe(base.councilTax);
    enactNow(s, 'bins-and-streets');
    expect(weeklyBills(s)[0].rentDue).toBe(100);
    expect(weeklyBills(s)[0].councilTax).toBeCloseTo(base.councilTax * 0.7, 2);
  });
  it('cheap-travel week halves the local fare and calms strike cards', () => {
    const s = fresh();
    expect(policyFare(s, 2.8)).toBe(2.8);
    enactNow(s, 'cheap-travel');
    expect(policyFare(s, 2.8)).toBe(1.4);
    expect(policyFare(s, 2.8, 'london')).toBe(2.8);
    expect(policyEventMult(s, 'strike')).toBe(0.4);
    const strike = EVENTS.find((e) => e.id === 'strike')!;
    expect(eventWeight(s, strike)).toBeLessThan(strike.weight!);
  });
});

describe('campaign actions bank real votes, with daily caps', () => {
  it('leafleting costs money, banks votes in the poll, and caps per day', () => {
    const s = fresh();
    ensureWeek(s, [], MON);
    expect(campaignBlock(s, 'leaflet', MON)).toMatch(/Stand yourself or vote/);
    standForMayor(s, true);
    const before = mayorPoll(s, MON).find((c) => c.you)!.votes;
    const moneyBefore = s.money;
    expect(doCampaign(s, 'leaflet', MON)).toMatch(/\+6 votes/);
    expect(s.money).toBe(moneyBefore - 5);
    expect(campaignBoostFor(s, 'you')).toBe(6);
    expect(mayorPoll(s, MON).find((c) => c.you)!.votes).toBe(before + 6);
    doCampaign(s, 'leaflet', MON); // 2/day allowed
    expect(campaignBlock(s, 'leaflet', MON)).toMatch(/Done that/);
    expect(campaignBlock(s, 'leaflet', '2026-07-14')).toBeNull(); // tomorrow again
  });
  it('hustings scale with Charm; campaigning for an NPC helps them', () => {
    const s = fresh();
    ensureWeek(s, [], MON);
    const target = mayorPoll(s, MON)[0];
    s.retention.mayor.vote = target.id;
    s.skills.charm = 4;
    const before = mayorPoll(s, MON).find((c) => c.id === target.id)!.votes;
    expect(doCampaign(s, 'hustings', MON)).toMatch(/\+9 votes/);
    expect(mayorPoll(s, MON).find((c) => c.id === target.id)!.votes).toBe(before + 9);
  });
  it('week rollover clears boosts and platform', () => {
    const s = fresh();
    ensureWeek(s, [], MON);
    standForMayor(s, true);
    doCampaign(s, 'doorstep', MON);
    expect(campaignBoostFor(s, 'you')).toBeGreaterThan(0);
    ensureWeek(s, [], '2026-07-20');
    expect(campaignBoostFor(s, 'you')).toBe(0);
    expect(s.retention.mayor.platform).toBe('');
  });
});

describe('per-city divergence: prices, events, NPC flavour', () => {
  it('every city diverges, and no two cities share a price profile or signature', () => {
    const profiles = new Set<string>();
    const signatures = new Set<string>();
    for (const city of CITIES) {
      const d = city.divergence;
      expect(d, city.id).toBeTruthy();
      profiles.add(JSON.stringify(d!.priceMods));
      signatures.add(d!.signature.label);
      expect(d!.npcLines.length).toBeGreaterThanOrEqual(3);
      expect(d!.casinoName.length).toBeGreaterThan(3);
    }
    expect(profiles.size).toBe(CITIES.length);
    expect(signatures.size).toBe(CITIES.length);
  });
  it('the same sausage roll costs different money in different cities', () => {
    const s = fresh();
    const sroll = ACTION_BY_ID.sroll;
    expect(actionCost(s, sroll, ctx(PECKWELL))).toBe(1.35); // baseline
    expect(actionCost(s, sroll, ctx(HARTLEPOOL))).toBe(1.08); // x0.8 food
    expect(actionCost(s, sroll, ctx(LONDON))).toBe(1.55); // x1.15 food
  });
  it('stakes and top-ups are never price-modded', () => {
    const s = fresh();
    expect(actionCost(s, ACTION_BY_ID.slots, ctx(LONDON))).toBe(1);
    expect(actionCost(s, ACTION_BY_ID['roulette-red'], ctx(LONDON))).toBe(2);
    expect(actionCost(s, ACTION_BY_ID.oystertop, ctx(LONDON))).toBe(10);
  });
  it('each city has a signature event that cannot fire elsewhere', () => {
    for (const city of CITIES) {
      const sig = EVENTS.filter((e) => e.cities?.includes(city.id));
      expect(sig.length, city.id).toBeGreaterThanOrEqual(1);
      const s = fresh();
      s.city = city.id;
      expect(eventWeight(s, sig[0])).toBeGreaterThan(0);
      const other = CITIES.find((c) => c.id !== city.id)!;
      s.city = other.id;
      expect(eventWeight(s, sig[0])).toBe(0);
    }
  });
  it('shared deck is biased per city (foxes in Peckwell, not Lagos)', () => {
    const fox = EVENTS.find((e) => e.id === 'fox')!;
    const s = fresh();
    s.city = 'peckwell';
    const peck = eventWeight(s, fox);
    s.city = 'lagos';
    expect(eventWeight(s, fox)).toBeLessThan(peck / 4);
  });
  it('old saves migrate with casino + mayor-policy defaults', () => {
    const raw = fresh() as unknown as Record<string, unknown>;
    delete raw.casino;
    const retention = raw.retention as { mayor: Record<string, unknown> };
    delete retention.mayor.platform;
    delete retention.mayor.campaignBoosts;
    delete retention.mayor.activePolicy;
    const m = migrate(raw)!;
    expect(m.casino?.staked).toBe(0);
    expect(m.retention.mayor.platform).toBe('');
    expect(m.retention.mayor.activePolicy).toBeNull();
    expect(activePolicy(m)).toBeNull();
  });
});
