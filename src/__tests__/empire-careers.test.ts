// Depth audit roadmap #1 (empire signposting + stall economics) and #3
// (careers 10 -> 16). Economics assertions are the point: hiring used to
// lose money on a stall in every city (flat £110 wage vs city-scaled
// takings); now wages scale with the city and a stall hand is part-time.
import { describe, expect, it } from 'vitest';
import { randomAvatar } from '../game/avatar';
import { ACTIONS, completeAction, isHidden, type ActionCtx } from '../game/actions';
import { CAREERS, CAREER_BY_ID } from '../game/careers';
import { CITIES, HARTLEPOOL, LONDON, PECKWELL } from '../game/cities';
import { JOB_SKILL, goalsFor, migrate, newSave, type GameEvent } from '../game/economy';
import { SHIFT_CARDS } from '../game/events';
import { guideStepsFor } from '../game/guide';
import { interiorFor } from '../game/interiors';
import { london } from '../game/time';
import {
  BUSINESSES, businessBuyPrice, businessForecast, buyBusiness, empireLadderCopy,
  staffWage, tier3Of,
} from '../game/tier3';
import type { BusinessState } from '../game/types';

const fresh = () => newSave('Empire', randomAvatar());
const ctx = (city = PECKWELL): ActionCtx => ({ raining: false, regulars: 2, t: london(Date.UTC(2026, 6, 15, 10, 0)), city });
const biz = (type: BusinessState['type'], cityId: string, staff: number): BusinessState => ({
  id: 'test', type, city: cityId, name: 'Test Co', priceTier: 1, staff,
  reputation: 50, opened: '2026-12-23', lastNet: 0, weeks: 0,
});

describe('stall economics (roadmap #1)', () => {
  it('staff wages scale with the city; a stall hand is part-time', () => {
    expect(staffWage('cafe', PECKWELL)).toBe(110);
    expect(staffWage('cafe', LONDON)).toBeGreaterThan(staffWage('cafe', PECKWELL));
    expect(staffWage('cafe', HARTLEPOOL)).toBeLessThan(staffWage('cafe', PECKWELL));
    expect(staffWage('stall', PECKWELL)).toBe(55);
    expect(staffWage('stall', HARTLEPOOL)).toBe(43);
    expect(staffWage('stall', LONDON)).toBe(60);
  });

  it('the first stall hire pays for itself in every city (it never did before)', () => {
    for (const city of CITIES) {
      const solo = businessForecast(biz('stall', city.id, 0)).net;
      const one = businessForecast(biz('stall', city.id, 1)).net;
      const two = businessForecast(biz('stall', city.id, 2)).net;
      expect(one, `${city.id} hire 1`).toBeGreaterThan(solo);
      expect(two, `${city.id} hire 2`).toBeGreaterThan(one);
      // diminishing returns: each hire adds less than the one before
      expect(two - one, `${city.id} diminishing`).toBeLessThan(one - solo);
      expect(solo, `${city.id} solo stall still trades in profit`).toBeGreaterThan(0);
    }
  });

  it('no business type is a money pit at standard prices with one staff', () => {
    for (const city of CITIES)
      for (const def of BUSINESSES)
        expect(businessForecast(biz(def.type, city.id, 1)).net, `${city.id} ${def.type}`).toBeGreaterThan(0);
  });

  it('ladder copy prices the stall against the £120 start, cheapest first', () => {
    const copy = empireLadderCopy(PECKWELL);
    expect(copy).toContain('£120');
    expect(copy.indexOf('Market stall')).toBeLessThan(copy.indexOf('Pub lease'));
    expect(copy).toContain(`£${businessBuyPrice('stall', PECKWELL)}`);
    expect(businessBuyPrice('stall', HARTLEPOOL)).toBeLessThan(businessBuyPrice('stall', LONDON));
  });
});

describe('empire signposting (roadmap #1)', () => {
  it('guide ends pointing at Empire, priced for the city, arrow at a real place', () => {
    for (const city of CITIES) {
      const steps = guideStepsFor(city);
      const last = steps[steps.length - 1];
      expect(last.goal, city.id).toBe('empire');
      const s = fresh();
      expect(last.text(s)).toMatch(/Empire/);
      expect(last.text(s)).toContain(`£${businessBuyPrice('stall', city)}`);
      expect(city.places.some((b) => b.id === last.place(s)), `${city.id} arrow`).toBe(true);
    }
  });

  it('the empire goal exists everywhere and buying a business completes it', () => {
    for (const city of CITIES) expect(goalsFor(city).some((g) => g.id === 'empire'), city.id).toBe(true);
    const s = fresh();
    s.money = 20000;
    const out: GameEvent[] = [];
    expect(buyBusiness(s, 'stall', PECKWELL, out)).toBeNull();
    expect(s.goals.empire).toBe(true);
    expect(out.some((e) => e.type === 'goal' && e.id === 'empire')).toBe(true);
  });

  it('“for sale” hint shows the next rung in-world, then hides when maxed', () => {
    const a = ACTIONS.find((x) => x.id === 'forsale')!;
    const s = fresh();
    expect(isHidden(s, a, ctx())).toBe(false);
    const o = completeAction(s, a, ctx(), []);
    expect(o.text).toMatch(/Market stall/);
    expect(o.text).toContain(`£${businessBuyPrice('stall', PECKWELL)}`);
    expect(o.text).toMatch(/£120/);
    s.money = 50000;
    buyBusiness(s, 'stall', PECKWELL, []);
    const o2 = completeAction(s, a, ctx(), []);
    expect(o2.text).toMatch(/Café lease/); // next rung up the ladder
    buyBusiness(s, 'cafe', PECKWELL, []);
    buyBusiness(s, 'shop', PECKWELL, []);
    expect(tier3Of(s).businesses).toHaveLength(3);
    expect(isHidden(s, a, ctx())).toBe(true);
  });
});

describe('careers 10 -> 16 (roadmap #3)', () => {
  const NEW = ['paramedic', 'postie', 'chef', 'sparky', 'estate', 'streamer'] as const;

  it('all sixteen careers exist in every city with a clock-in spot inside', () => {
    for (const city of CITIES) {
      expect(Object.keys(city.jobs), city.id).toHaveLength(16);
      for (const id of NEW) {
        const job = city.jobs[id];
        expect(job, `${city.id} ${id}`).toBeTruthy();
        expect(job.titles, `${city.id} ${id} ladder`).toHaveLength(5);
        expect(job.pay, `${city.id} ${id} pay`).toBeGreaterThan(20);
        const building = city.buildings.find((b) => b.id === job.building)!;
        expect(building, `${city.id} ${id} building`).toBeTruthy();
        const s = fresh();
        s.city = city.id;
        s.job = id;
        const room = interiorFor(building, s, city);
        expect(room, `${city.id} ${id} interior`).toBeTruthy();
        expect(room!.uses.some((u) => u.special === 'shift'), `${city.id} ${id} clock-in`).toBe(true);
      }
    }
  });

  it('each new career has a signature skill, dilemma cards and a shell', () => {
    for (const id of NEW) {
      expect(JOB_SKILL[id], `${id} skill`).toBeTruthy();
      expect(SHIFT_CARDS[id].length, `${id} dilemmas`).toBeGreaterThanOrEqual(2);
      expect(CAREER_BY_ID[id].emoji).toBeTruthy();
    }
    // the two new shells are actually assigned
    expect(CAREER_BY_ID.streamer.game).toBe('rhythm');
    expect(CAREER_BY_ID.estate.game).toBe('haggle');
    // no shell is overloaded: 12 template careers across 6 shells
    const shells = CAREERS.map((c) => c.game);
    for (const shell of new Set(shells))
      expect(shells.filter((x) => x === shell).length, shell).toBeLessThanOrEqual(4);
    expect(new Set(shells).size).toBe(6);
  });

  it('new-career pay scales with the city and unlocks are staggered', () => {
    for (const id of NEW) expect(LONDON.jobs[id].pay, id).toBeGreaterThan(HARTLEPOOL.jobs[id].pay);
    const unlocks = NEW.map((id) => CAREER_BY_ID[id].unlockShifts);
    expect(Math.min(...unlocks)).toBeLessThanOrEqual(3); // something new early
    expect(Math.max(...unlocks)).toBeGreaterThanOrEqual(7); // something to aim at
  });

  it('a new career survives save migration', () => {
    const s = fresh();
    s.job = 'streamer';
    s.jobLevel = 4;
    const back = migrate(JSON.parse(JSON.stringify(s)))!;
    expect(back.job).toBe('streamer');
    expect(back.jobLevel).toBe(4);
  });
});
