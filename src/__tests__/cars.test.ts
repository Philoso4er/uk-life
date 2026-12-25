import { describe, expect, it } from 'vitest';
import { ACTIONS, actionsFor, blockReason, completeAction, type ActionCtx } from '../game/actions';
import { migrate, newSave, weeklyHooks, type GameEvent } from '../game/economy';
import { randomAvatar } from '../game/avatar';
import { london } from '../game/time';
import { CARS, buyCar, carBillsDue, carBuyCost, carOf, carRepairCost, carResale, carRoadworthy, carSpeedMult, carStatus, carWeek, driveFare, driveTrip, payCarBills, repairCar, sellCar, toggleCarParked, carParked, travelFare } from '../game/cars';
import { netWorth } from '../game/retention';

const fresh = (money = 50000) => {
  const s = newSave('Test', randomAvatar());
  s.money = money;
  return s;
};
const ctx = (): ActionCtx => ({ raining: false, regulars: 3, t: london() });
const act = (id: string) => ACTIONS.find((a) => a.id === id)!;

describe('car catalogue', () => {
  it('runs £800 banger to luxury, faster and pricier to run as tiers rise', () => {
    expect(CARS[0].price).toBe(800);
    for (let i = 1; i < CARS.length; i++) {
      expect(CARS[i].price).toBeGreaterThan(CARS[i - 1].price);
      expect(CARS[i].speed).toBeGreaterThan(CARS[i - 1].speed);
      expect(CARS[i].upkeep).toBeGreaterThan(CARS[i - 1].upkeep);
      expect(CARS[i].clout).toBeGreaterThan(CARS[i - 1].clout);
    }
    // every tier beats walking/jogging and undercuts the £24.50 advance single
    for (const c of CARS) {
      expect(c.speed).toBeGreaterThan(1.55);
      expect(c.petrol).toBeLessThan(24.5);
    }
  });
});

describe('buying, trading in, selling', () => {
  it('buys the banger, gossips, and switches perks on', () => {
    const s = fresh(1000);
    const out: GameEvent[] = [];
    expect(buyCar(s, 'banger', out)).toBeNull();
    expect(s.money).toBe(200);
    expect(carOf(s)?.def.id).toBe('banger');
    expect(carRoadworthy(s)).toBe(true);
    expect(carSpeedMult(s)).toBe(1.6);
    expect(out.some((e) => e.type === 'gossip' && e.key === 'car')).toBe(true);
    expect(buyCar(s, 'banger', [])).toMatch(/already your car/);
  });
  it('park / get out toggle switches outdoor speed off and back on', () => {
    const s = fresh(1000);
    buyCar(s, 'banger', []);
    expect(carParked(s)).toBe(false);
    expect(toggleCarParked(s)).toMatch(/Parked/);
    expect(carParked(s)).toBe(true);
    expect(carSpeedMult(s)).toBe(1);
    expect(toggleCarParked(s)).toMatch(/Back in/);
    expect(carSpeedMult(s)).toBe(1.6);
  });
  it('declines when skint and for unknown listings', () => {
    const s = fresh(100);
    expect(buyCar(s, 'banger', [])).toMatch(/declined/);
    expect(buyCar(s, 'spaceship', [])).toMatch(/vanished/);
    expect(carOf(s)).toBeNull();
  });
  it('trade-in deducts resale; downgrading pays cash back', () => {
    const s = fresh();
    buyCar(s, 'hatch', []);
    const resale = carResale(s);
    expect(carBuyCost(s, 'suv')).toBe(6500 - resale);
    const before = s.money;
    const out: GameEvent[] = [];
    expect(buyCar(s, 'suv', out)).toBeNull();
    expect(s.money).toBe(before - (6500 - resale));
    expect(carOf(s)?.def.id).toBe('suv');
    // downgrade to the banger: money comes back
    const back = -carBuyCost(s, 'banger');
    expect(back).toBeGreaterThan(0);
    const m = s.money;
    buyCar(s, 'banger', []);
    expect(s.money).toBe(m + back);
  });
  it('luxury purchase gossips fancy; selling credits resale and gossips gone', () => {
    const s = fresh();
    const out: GameEvent[] = [];
    buyCar(s, 'luxury', out);
    expect(out.some((e) => e.type === 'gossip' && e.key === 'car_fancy')).toBe(true);
    expect(carStatus(s)).toMatch(/supercar/);
    const resale = carResale(s);
    const before = s.money;
    expect(sellCar(s, out)).toBeNull();
    expect(s.money).toBe(before + resale);
    expect(carOf(s)).toBeNull();
    expect(carSpeedMult(s)).toBe(1);
    expect(out.some((e) => e.type === 'gossip' && e.key === 'car_gone')).toBe(true);
    expect(sellCar(s, [])).toMatch(/don’t have a car/);
  });
});

describe('Monday bills, condition, clampers', () => {
  it('upkeep leaves the account and condition wears', () => {
    const s = fresh(1000);
    buyCar(s, 'banger', []);
    const cond = carOf(s)!.car.condition;
    carWeek(s, []);
    expect(s.money).toBe(200 - 18);
    expect(carOf(s)!.car.condition).toBe(cond - 6);
    expect(carOf(s)!.car.unpaid).toBe(0);
  });
  it('missed bills take it off the road; settling restores perks', () => {
    const s = fresh(5000);
    buyCar(s, 'hatch', []);
    s.money = 5;
    const out: GameEvent[] = [];
    carWeek(s, out);
    expect(carOf(s)!.car.unpaid).toBe(1);
    expect(carRoadworthy(s)).toBe(false);
    expect(carSpeedMult(s)).toBe(1);
    expect(driveFare(s, 'peckwell', 'london')).toBeNull();
    expect(out.some((e) => e.type === 'phone')).toBe(true);
    expect(payCarBills(s, [])).toMatch(/owe/);
    s.money = 500;
    expect(carBillsDue(s)).toBe(26);
    expect(payCarBills(s, [])).toBeNull();
    expect(carRoadworthy(s)).toBe(true);
  });
  it('three missed weeks and the clampers take it', () => {
    const s = fresh(1000);
    buyCar(s, 'banger', []);
    s.money = 0;
    const out: GameEvent[] = [];
    carWeek(s, out);
    carWeek(s, out);
    expect(carOf(s)).not.toBeNull();
    carWeek(s, out);
    expect(carOf(s)).toBeNull();
    expect(out.some((e) => e.type === 'gossip' && e.key === 'car_gone')).toBe(true);
  });
  it('the weekly hook is registered (Monday bills include the car)', () => {
    const s = fresh(1000);
    buyCar(s, 'banger', []);
    const before = s.money;
    weeklyHooks.forEach((fn) => fn(s, []));
    expect(before - s.money).toBeGreaterThanOrEqual(18);
  });
  it('broken-down car has no perks until repaired', () => {
    const s = fresh();
    buyCar(s, 'banger', []);
    carOf(s)!.car.condition = 0;
    expect(carRoadworthy(s)).toBe(false);
    expect(carStatus(s)).toMatch(/broken-down/);
    expect(carRepairCost(s)).toBe(Math.round(800 * 0.35));
    expect(repairCar(s, [])).toBeNull();
    expect(carOf(s)!.car.condition).toBe(100);
    expect(repairCar(s, [])).toMatch(/running sweet/);
  });
});

describe('travel perks', () => {
  it('driving UK trips costs petrol, Lagos is still the flight', () => {
    const s = fresh();
    expect(travelFare(s, 'peckwell', 'london')).toBe(24.5);
    buyCar(s, 'hatch', []);
    expect(driveFare(s, 'peckwell', 'london')).toBe(12);
    expect(travelFare(s, 'peckwell', 'manchester')).toBe(12);
    expect(driveFare(s, 'peckwell', 'lagos')).toBeNull();
    expect(travelFare(s, 'peckwell', 'lagos')).toBe(149);
    expect(travelFare(s, 'lagos', 'london')).toBe(149);
  });
  it('intercity drives wear the car, bangers most', () => {
    const s = fresh();
    buyCar(s, 'banger', []);
    const cond = carOf(s)!.car.condition;
    driveTrip(s);
    expect(carOf(s)!.car.condition).toBe(cond - 6);
    carOf(s)!.car.condition = 5;
    expect(driveTrip(s)).toMatch(/gave up the ghost/);
    expect(carRoadworthy(s)).toBe(false);
  });
  it('car counts toward net worth at resale value', () => {
    const s = fresh();
    const before = netWorth(s);
    buyCar(s, 'exec', []);
    // spent 15000 cash, gained the resale value back on the ladder
    expect(netWorth(s)).toBe(before - 15000 + carResale(s));
  });
});

describe('persistence', () => {
  it('survives a save/migrate round-trip; old saves without a car still load', () => {
    const s = fresh();
    buyCar(s, 'suv', []);
    const loaded = migrate(JSON.parse(JSON.stringify(s)))!;
    expect(carOf(loaded)?.def.id).toBe('suv');
    expect(carOf(loaded)?.car.condition).toBe(90);
    const old = fresh();
    delete old.car;
    expect(carOf(migrate(JSON.parse(JSON.stringify(old)))!)).toBeNull();
  });
  it('junk car shapes are repaired, unknown ids dropped', () => {
    const s = fresh();
    s.car = { id: 'hatch', condition: 999, unpaid: -3, boughtAt: NaN };
    expect(carOf(s)?.car.condition).toBe(100);
    expect(carOf(s)?.car.unpaid).toBe(0);
    s.car = { id: 'delorean', condition: 50, unpaid: 0, boughtAt: 0 };
    expect(carOf(s)).toBeNull();
    expect(s.car).toBeNull();
  });
});

describe('bus-garage door menu', () => {
  it('buy/repair/sell actions exist at the depot in the action list', () => {
    const s = fresh(1000);
    const garage = actionsFor('garage', 'busgarage').map((a) => a.id);
    expect(garage).toContain('carbrowse');
    expect(garage).toContain('carbuy_banger');
    expect(garage).toContain('carbuy_luxury');
    expect(act('carsell').hidden!(s, ctx())).toBe(true);
    expect(blockReason(s, act('carbuy_luxury'), ctx())).toMatch(/declined/);
    const out: GameEvent[] = [];
    const res = completeAction(s, act('carbuy_banger'), ctx(), out);
    expect(res.text).toMatch(/banger is yours/);
    expect(s.money).toBe(200);
    expect(carOf(s)?.def.id).toBe('banger');
    expect(act('carbuy_banger').hidden!(s, ctx())).toBe(true);
    expect(act('carsell').hidden!(s, ctx())).toBe(false);
    // pose for Natter at home
    const pose = completeAction(s, act('carpose'), ctx(), out);
    expect(pose.text).toMatch(/washed the banger/i);
    // sell it back at the garage
    const resale = carResale(s);
    completeAction(s, act('carsell'), ctx(), out);
    expect(carOf(s)).toBeNull();
    expect(s.money).toBe(200 + resale);
  });
  it('repair and bills actions charge via costFn', () => {
    const s = fresh();
    buyCar(s, 'hatch', []);
    carOf(s)!.car.condition = 40;
    const cost = carRepairCost(s);
    const before = s.money;
    completeAction(s, act('carrepair'), ctx(), []);
    expect(s.money).toBe(before - cost);
    expect(carOf(s)!.car.condition).toBe(100);
    carOf(s)!.car.unpaid = 2;
    const due = carBillsDue(s);
    const m = s.money;
    completeAction(s, act('carbills'), ctx(), []);
    expect(s.money).toBe(m - due);
    expect(carOf(s)!.car.unpaid).toBe(0);
  });
});
