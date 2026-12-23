import { describe, expect, it } from 'vitest';
import { randomAvatar } from '../game/avatar';
import { CAREERS } from '../game/careers';
import { CITIES, HARTLEPOOL, LONDON, PECKWELL } from '../game/cities';
import { billWeek, migrate, newSave, switchCity, weeklyBills, type GameEvent } from '../game/economy';
import { SHIFT_CARDS } from '../game/events';
import { interiorFor } from '../game/interiors';
import { netWorth } from '../game/retention';
import {
  businessBuyPrice, businessForecast, businessWeek, buyBusiness, buyFurniture, buyHome,
  fireStaff, hireStaff, homePrice, mortgageQuote, sellBusiness, sellHome, setPriceTier,
  showcaseDay, showcaseScore, staffNames,
} from '../game/tier3';
import { sanitizePlayer } from '../net/types';

const fresh = () => newSave('Tier3', randomAvatar());
const out: GameEvent[] = [];

describe('template careers 4 -> 16', () => {
  it('every city has sixteen jobs pointing at real buildings', () => {
    for (const city of CITIES) {
      const jobs = Object.values(city.jobs);
      expect(jobs, city.id).toHaveLength(16);
      const ids = new Set(city.buildings.map((b) => b.id));
      for (const j of jobs) {
        expect(ids.has(j.building), `${city.id} ${j.id} -> ${j.building}`).toBe(true);
        expect(j.titles).toHaveLength(5);
        expect(j.pay).toBeGreaterThanOrEqual(0); // rider is per-drop
      }
      for (const c of CAREERS) expect(city.jobs[c.id], `${city.id} ${c.id}`).toBeTruthy();
    }
  });

  it('career pay scales with the city (London > Hartlepool)', () => {
    expect(LONDON.jobs.nurse.pay).toBeGreaterThan(HARTLEPOOL.jobs.nurse.pay);
    expect(PECKWELL.jobs.dj.employer).toBeTruthy();
  });

  it('every job has mid-shift cards', () => {
    for (const city of [PECKWELL]) {
      for (const j of Object.values(city.jobs)) expect(SHIFT_CARDS[j.id].length, j.id).toBeGreaterThanOrEqual(2);
    }
  });

  it('a template career survives save migration and travel', () => {
    const s = fresh();
    s.job = 'mechanic';
    s.jobLevel = 3;
    const back = migrate(JSON.parse(JSON.stringify(s)))!;
    expect(back.job).toBe('mechanic');
    switchCity(back, HARTLEPOOL);
    expect(back.job).toBeNull(); // per-city job
    switchCity(back, PECKWELL);
    expect(back.job).toBe('mechanic');
  });
});

describe('player businesses', () => {
  it('buy, staff, price, weekly statement, sell', () => {
    const s = fresh();
    s.money = 20000;
    expect(buyBusiness(s, 'cafe', PECKWELL, out)).toBeNull();
    const b = s.tier3.businesses[0];
    expect(b.city).toBe('peckwell');
    expect(b.staff).toBe(1);
    expect(staffNames(b)).toHaveLength(1);
    // duplicate + cap rules
    expect(buyBusiness(s, 'cafe', PECKWELL, out)).toMatch(/already run/);
    expect(hireStaff(s, b.id)).toBeNull();
    expect(hireStaff(s, b.id)).toBeNull();
    expect(hireStaff(s, b.id)).toMatch(/Full rota/);
    expect(staffNames(b)).toHaveLength(3);
    expect(fireStaff(s, b.id)).toBeNull();
    expect(setPriceTier(s, b.id, 2)).toBeNull();
    const f = businessForecast(b);
    expect(f.gross).toBeGreaterThan(0);
    expect(f.wages).toBe(220);
    const before = s.money;
    const ev: GameEvent[] = [];
    businessWeek(s, ev, () => 0.5); // no wobble
    expect(b.weeks).toBe(1);
    expect(s.money).toBeCloseTo(before + b.lastNet, 2);
    expect(ev.some((e) => e.type === 'phone' && e.from === b.name)).toBe(true);
    // premium pricing erodes reputation
    expect(b.reputation).toBeLessThan(50);
    const moneyBeforeSell = s.money;
    expect(sellBusiness(s, b.id, out)).toBeNull();
    expect(s.tier3.businesses).toHaveLength(0);
    expect(s.money).toBeGreaterThan(moneyBeforeSell);
  });

  it('prices scale by city and unaffordable buys are refused', () => {
    expect(businessBuyPrice('pub', LONDON)).toBeGreaterThan(businessBuyPrice('pub', HARTLEPOOL));
    const s = fresh();
    s.money = 10;
    expect(buyBusiness(s, 'stall', PECKWELL, out)).toMatch(/declined/);
    expect(s.tier3.businesses).toHaveLength(0);
  });

  it('businesses count toward net worth', () => {
    const s = fresh();
    s.money = 20000;
    const before = netWorth(s);
    buyBusiness(s, 'stall', PECKWELL, out);
    // cash converted to a business worth a bit less than paid: worth drops, but not by the full price
    expect(netWorth(s)).toBeLessThan(before);
    expect(netWorth(s)).toBeGreaterThan(before - businessBuyPrice('stall', PECKWELL));
  });
});

describe('buy your own home', () => {
  it('prices scale by city; mortgage quote lands near rent', () => {
    expect(homePrice('studio', LONDON)).toBeGreaterThan(homePrice('studio', HARTLEPOOL));
    const q = mortgageQuote('studio', PECKWELL);
    expect(q.deposit).toBe(Math.round(q.price * 0.2));
    expect(q.weekly).toBeGreaterThan(200);
    expect(q.weekly).toBeLessThan(400);
  });

  it('mortgage purchase: no rent, mortgage + council tax billed, balance falls', () => {
    const s = fresh();
    s.money = 10000;
    expect(buyHome(s, 'studio', PECKWELL, true, out)).toBeNull();
    expect(s.ownsHome).toBe(true);
    expect(s.rent).toBe(0);
    const q = mortgageQuote('studio', PECKWELL);
    expect(s.mortgageBalance).toBe(q.balance);
    const bills = weeklyBills(s, [PECKWELL]);
    expect(bills).toHaveLength(1);
    expect(bills[0].rentDue).toBe(0);
    expect(bills[0].mortgageDue).toBe(q.weekly);
    const ev: GameEvent[] = [];
    billWeek(s, ev, [PECKWELL]);
    expect(s.mortgageBalance).toBe(q.balance - q.weekly);
    expect(s.home).toBe('studio');
  });

  it('outright purchase bills council tax only; selling clears it', () => {
    const s = fresh();
    s.money = 50000;
    expect(buyHome(s, 'onebed', PECKWELL, false, out)).toBeNull();
    const bills = weeklyBills(s, [PECKWELL]);
    expect(bills[0].rentDue).toBe(0);
    expect(bills[0].mortgageDue).toBe(0);
    expect(bills[0].total).toBe(PECKWELL.homes.onebed.councilTax);
    expect(sellHome(s, PECKWELL, out)).toBeNull();
    expect(s.home).toBe('sofa');
    expect(s.ownsHome).toBe(false);
  });

  it('three missed mortgage payments repossess; council-tax-only never does', () => {
    const s = fresh();
    s.money = 10000;
    buyHome(s, 'flatshare', PECKWELL, true, out);
    s.money = 0;
    for (let i = 0; i < 3; i++) billWeek(s, [], [PECKWELL]);
    expect(s.home).toBe('sofa');
    expect(s.ownsHome).toBe(false);

    const t = fresh();
    t.money = 50000;
    buyHome(t, 'flatshare', PECKWELL, false, out);
    t.money = 0;
    for (let i = 0; i < 4; i++) billWeek(t, [], [PECKWELL]);
    expect(t.home).toBe('flatshare'); // owned outright: arrears sting, no eviction
  });

  it('cannot buy again while owning (no double-charge / lost equity)', () => {
    const s = fresh();
    s.money = 50000;
    expect(buyHome(s, 'studio', PECKWELL, true, out)).toBeNull();
    const moneyAfter = s.money;
    const bal = s.mortgageBalance;
    expect(buyHome(s, 'studio', PECKWELL, true, out)).toMatch(/already own/);
    expect(buyHome(s, 'onebed', PECKWELL, false, out)).toMatch(/Sell it first/);
    expect(s.money).toBe(moneyAfter);
    expect(s.mortgageBalance).toBe(bal);
    expect(s.home).toBe('studio');
  });

  it('selling in negative equity needs the shortfall in cash', () => {
    const s = fresh();
    s.money = 10000;
    buyHome(s, 'studio', PECKWELL, true, out); // deposit paid, balance > 75% resale
    s.money = 0;
    expect(sellHome(s, PECKWELL, out)).toMatch(/Negative equity/);
    expect(s.ownsHome).toBe(true);
    s.money = 5000;
    expect(sellHome(s, PECKWELL, out)).toBeNull();
    expect(s.ownsHome).toBe(false);
    expect(s.money).toBeLessThan(5000); // shortfall paid
  });

  it('mortgage survives travel and migration', () => {
    const s = fresh();
    s.money = 10000;
    buyHome(s, 'studio', PECKWELL, true, out);
    const bal = s.mortgageBalance;
    switchCity(s, HARTLEPOOL);
    expect(s.mortgageBalance).toBe(0); // sofa there
    switchCity(s, PECKWELL);
    expect(s.mortgageBalance).toBe(bal);
    const back = migrate(JSON.parse(JSON.stringify(s)))!;
    expect(back.ownsHome).toBe(true);
    expect(back.mortgageBalance).toBe(bal);
  });
});

describe('home showcase', () => {
  it('furniture needs your own place, raises score, appears in the interior', () => {
    const s = fresh();
    s.money = 5000;
    expect(buyFurniture(s, 'plant', out)).toMatch(/Dave/);
    s.home = 'studio';
    s.rent = PECKWELL.homes.studio.rent;
    const before = showcaseScore(s);
    expect(buyFurniture(s, 'sofa2', out)).toBeNull();
    expect(buyFurniture(s, 'sofa2', out)).toMatch(/Already/);
    expect(showcaseScore(s)).toBeGreaterThan(before);
    const home = PECKWELL.buildings.find((b) => b.homeId === 'studio')!;
    const room = interiorFor(home, s, PECKWELL)!;
    expect(room.furn.some((f) => f.k === 'sofa' && f.c === '#31517d')).toBe(true);
  });

  it('open showcase gets drop-in visits and likes', () => {
    const s = fresh();
    s.home = 'onebed';
    s.ownsHome = true;
    s.tier3.showcase.open = true;
    s.tier3.showcase.furniture = ['sofa2', 'console', 'piano'];
    const ev: GameEvent[] = [];
    showcaseDay(s, ev, () => 0); // force a visit, no gift roll confusion
    expect(s.tier3.showcase.visits).toBeGreaterThan(0);
    expect(s.tier3.showcase.likes).toBeGreaterThan(0);
    expect(ev.some((e) => e.type === 'phone')).toBe(true);
    // closed showcase: nothing
    s.tier3.showcase.open = false;
    const visits = s.tier3.showcase.visits;
    showcaseDay(s, [], () => 0);
    expect(s.tier3.showcase.visits).toBe(visits);
  });

  it('presence homeScore is sanitised and bounded', () => {
    const base = { id: 'p1', name: 'Dee', x: 1, y: 1, facing: 'down', moving: false, city: 'peckwell' };
    expect(sanitizePlayer({ ...base, homeScore: 73 })?.homeScore).toBe(73);
    expect(sanitizePlayer({ ...base, homeScore: 9999 })?.homeScore).toBe(100);
    expect(sanitizePlayer(base)?.homeScore).toBeUndefined();
  });

  it('junk tier3 state is repaired on migrate', () => {
    const s = fresh() as unknown as Record<string, unknown>;
    s.tier3 = { businesses: [{ type: 'casino', city: 'peckwell' }, { type: 'cafe', city: 'nowhere' }, { type: 'pub', city: 'london', staff: 99, reputation: 500 }], showcase: { open: 'yes', furniture: ['plant', 'plant', 42], visits: -3 } };
    const back = migrate(s)!;
    expect(back.tier3.businesses).toHaveLength(1);
    expect(back.tier3.businesses[0].staff).toBe(3);
    expect(back.tier3.businesses[0].reputation).toBe(100);
    expect(back.tier3.showcase.open).toBe(false);
    expect(back.tier3.showcase.furniture).toEqual(['plant']);
    expect(back.tier3.showcase.visits).toBe(0);
  });
});
