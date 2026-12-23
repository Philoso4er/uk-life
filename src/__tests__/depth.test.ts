import { describe, expect, it } from 'vitest';
import { newSave } from '../game/economy';
import { randomAvatar } from '../game/avatar';
import { ACTIVE_CITY } from '../game/cities';
import { interiorFor } from '../game/interiors';
import { buyBusiness, hireStaff, staffNames, tier3Of, businessDay, rebrandBusiness } from '../game/tier3';
import { careerPerk, shiftNeedFactor, JOB_SKILL } from '../game/economy';
import { FUNDS, buyFund, fundPrice, portfolioValue, sellFund } from '../game/investments';
import { CAREER_BY_ID } from '../game/careers';
import type { GameEvent } from '../game/economy';

describe('depth audit fixes', () => {
  it('your business staff stand in the venue under your sign', () => {
    const s = newSave('Dee', randomAvatar()); s.money = 20000;
    const out: GameEvent[] = [];
    expect(buyBusiness(s, 'cafe', ACTIVE_CITY, out)).toBeNull();
    const b = tier3Of(s).businesses[0]; hireStaff(s, b.id);
    const cafe = ACTIVE_CITY.buildings.find((x) => x.kind === 'cafe')!;
    const room = interiorFor(cafe, s, ACTIVE_CITY)!;
    expect(room.title).toBe(b.name);
    for (const n of staffNames(b)) expect(room.staff.some((st) => st.name === n)).toBe(true);
  });
  it('career perks scale and jobs train signature skills', () => {
    expect(shiftNeedFactor(1)).toBe(1); expect(shiftNeedFactor(5)).toBeCloseTo(0.76);
    expect(careerPerk(5)).toContain('24%'); expect(JOB_SKILL.teacher).toBe('brains');
    expect(CAREER_BY_ID.teacher.game).toBe('memory');
  });
  it('investments: deterministic prices, buy/sell, portfolio value', () => {
    const s = newSave('Dee', randomAvatar()); s.money = 1000;
    expect(fundPrice(FUNDS[0], '2026-12-23')).toBe(fundPrice(FUNDS[0], '2026-12-23'));
    expect(buyFund(s, 'ftseish', 100, '2026-12-23')).toBeNull();
    expect(s.money).toBe(900); expect(portfolioValue(s, '2026-12-23')).toBeGreaterThan(90);
    const proceeds = sellFund(s, 'ftseish', '2026-12-23');
    expect(typeof proceeds).toBe('number'); expect(s.investments?.ftseish).toBeUndefined();
    expect(buyFund(s, 'coinish', 5, '2026-12-23')).toContain('Minimum');
  });
  it('businesses get daily reviews and can rebrand', () => {
    const s = newSave('Dee', randomAvatar()); s.money = 20000;
    buyBusiness(s, 'stall', ACTIVE_CITY, []);
    const b = tier3Of(s).businesses[0]; const before = b.reputation; const name = b.name;
    const out: GameEvent[] = []; businessDay(s, out, () => 0.1);
    expect(out.length).toBe(1); expect(b.reputation).not.toBe(before);
    expect(rebrandBusiness(s, b.id)).toBeNull(); expect(b.name).not.toBe(name);
  });
});
