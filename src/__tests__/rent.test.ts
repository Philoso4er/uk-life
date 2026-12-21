import { describe, expect, it } from 'vitest';
import { billWeek, defaultCityLife, migrate, newSave, processBills, switchCity, weeklyBills, type GameEvent } from '../game/economy';
import { PECKWELL } from '../game/cities';
import type { CityDef } from '../game/city';
import type { CityLifeState, HomeId, SaveState } from '../game/types';
import { randomAvatar } from '../game/avatar';
import { rentKey } from '../game/time';

// Synthetic second city (Boro def is stage 4): Peckwell shape, Boro prices.
const BORO: CityDef = {
  ...PECKWELL,
  id: 'middlesbrough',
  name: 'Middlesbrough',
  shortName: 'Middlesbrough',
  channel: 'uklife:middlesbrough',
  homes: {
    ...PECKWELL.homes,
    flatshare: { ...PECKWELL.homes.flatshare, name: 'Southfield house-share', rent: 95, councilTax: 15, landlord: 'Josh (Fleecems Boro)' },
    studio: { ...PECKWELL.homes.studio, name: 'Parkside-ish halls', rent: 130, councilTax: 18, landlord: 'Halls office' },
  },
};
const CITIES = [PECKWELL, BORO];
const MON_0859 = Date.UTC(2026, 6, 13, 7, 59);
const MON_0900 = Date.UTC(2026, 6, 13, 8, 0);

function lifeIn(s: SaveState, def: CityDef, home: HomeId, rent: number, extra: Partial<CityLifeState> = {}) {
  s.cityLife[def.id] = { ...defaultCityLife(def), home, rent, ...extra };
  s.homeByCity[def.id] = home;
  if (s.city === def.id) {
    s.home = home;
    s.rent = rent;
    s.ownsHome = extra.ownsHome ?? false;
    s.arrears = extra.arrears ?? 0;
  }
}
const phone = (out: GameEvent[]) => out.filter((e) => e.type === 'phone');

describe('rent day bills every city', () => {
  it('bills Peckwell and Boro homes on the same Monday, wherever you are', () => {
    const s = newSave('Two Homes', randomAvatar()); // currently in Peckwell
    lifeIn(s, PECKWELL, 'flatshare', 165); // + £21 council tax
    lifeIn(s, BORO, 'studio', 130); // + £18 council tax
    s.money = 1000;
    const out: GameEvent[] = [];
    billWeek(s, out, CITIES);
    expect(s.money).toBe(1000 - 186 - 148);
    expect(s.stats.rentPaid).toBe(165 + 130);
    const msgs = phone(out);
    expect(msgs).toHaveLength(2); // one landlord message per city
    expect(JSON.stringify(msgs)).toContain('Peckwell');
    expect(JSON.stringify(msgs)).toContain('Middlesbrough');
    expect(s.cityLife.peckwell.arrears).toBe(0);
    expect(s.cityLife.middlesbrough.arrears).toBe(0);
    expect(s.goals.rentday).toBe(true);
  });

  it('current city is paid first; the other city arrears and evicts on its own', () => {
    const s = newSave('Away', randomAvatar());
    lifeIn(s, PECKWELL, 'flatshare', 165, { arrears: 1 });
    switchCity(s, BORO); // standing in Boro on rent day
    lifeIn(s, BORO, 'studio', 130);
    s.money = 148; // exactly Boro's bill, nothing left for Peckwell
    const out: GameEvent[] = [];
    billWeek(s, out, CITIES);
    expect(s.money).toBe(0);
    expect(s.cityLife.middlesbrough.home).toBe('studio'); // paid, untouched
    expect(s.cityLife.peckwell.home).toBe('sofa'); // second miss: evicted there only
    expect(s.cityLife.peckwell.rent).toBe(0);
    expect(s.homeByCity.peckwell).toBe('sofa');
    expect(s.home).toBe('studio'); // mirrors still describe Boro
    expect(phone(out)).toHaveLength(2);
  });

  it('a sofa in one city is not billed and sends no Dave message when another city bills', () => {
    const s = newSave('Sofa Here', randomAvatar());
    lifeIn(s, BORO, 'flatshare', 95);
    s.money = 500;
    const out: GameEvent[] = [];
    billWeek(s, out, CITIES);
    expect(s.money).toBe(500 - 110);
    expect(phone(out)).toHaveLength(1);
    expect(JSON.stringify(out)).not.toContain('Dave');
  });

  it('all sofas still gets the one Dave message and no bill', () => {
    const s = newSave('Sofas', randomAvatar());
    lifeIn(s, BORO, 'sofa', 0);
    s.money = 500;
    const out: GameEvent[] = [];
    billWeek(s, out, CITIES);
    expect(s.money).toBe(500);
    expect(phone(out)).toHaveLength(1);
  });

  it('processBills bills all cities once per Monday, not twice', () => {
    const s = newSave('Once', randomAvatar());
    s.lastBillKey = rentKey(MON_0859);
    lifeIn(s, PECKWELL, 'flatshare', 165);
    lifeIn(s, BORO, 'flatshare', 95);
    s.money = 1000;
    processBills(s, [], MON_0900, CITIES);
    const after = s.money;
    expect(after).toBe(1000 - 186 - 110);
    processBills(s, [], MON_0900 + 3600_000, CITIES);
    expect(s.money).toBe(after);
  });
});

describe('owned homes pay no rent', () => {
  it('owned city pays council tax only; rented city still pays full rent', () => {
    const s = newSave('Owner', randomAvatar());
    lifeIn(s, PECKWELL, 'studio', 295, { ownsHome: true, arrears: 1 }); // council tax £29 only
    lifeIn(s, BORO, 'flatshare', 95); // £95 + £15
    s.money = 1000;
    const out: GameEvent[] = [];
    billWeek(s, out, CITIES);
    expect(s.money).toBe(1000 - 29 - 110);
    expect(s.stats.rentPaid).toBe(95); // only the rented city's rent counts
    expect(s.cityLife.peckwell.arrears).toBe(0);
    const msgs = phone(out);
    expect(msgs).toHaveLength(2);
    const council = msgs.find((m) => m.type === 'phone' && m.from === 'Peckwell Council');
    expect(council).toBeTruthy();
    expect(JSON.stringify(council)).toContain('(owned)');
    expect(JSON.stringify(council)).toContain('No rent due');
  });

  it('missing council tax on an owned home never evicts you', () => {
    const s = newSave('Skint Owner', randomAvatar());
    lifeIn(s, PECKWELL, 'studio', 295, { ownsHome: true });
    s.money = 0;
    billWeek(s, [], CITIES);
    expect(s.cityLife.peckwell.arrears).toBe(1);
    const out: GameEvent[] = [];
    billWeek(s, out, CITIES);
    expect(s.cityLife.peckwell.arrears).toBe(2);
    expect(s.cityLife.peckwell.home).toBe('studio'); // still yours
    expect(s.cityLife.peckwell.ownsHome).toBe(true);
    expect(s.home).toBe('studio');
    expect(JSON.stringify(out)).not.toContain('evicted');
  });

  it('buy-to-let flats are investments, not your home: rent still due where you live', () => {
    const s = newSave('Landlord', randomAvatar());
    lifeIn(s, PECKWELL, 'flatshare', 165);
    s.owned.btl = 2;
    s.money = 1000;
    billWeek(s, [], CITIES);
    expect(s.money).toBe(1000 - 186);
  });

  it('weeklyBills lists owned rent as £0 and current city first', () => {
    const s = newSave('List', randomAvatar());
    lifeIn(s, PECKWELL, 'studio', 295, { ownsHome: true });
    lifeIn(s, BORO, 'flatshare', 95);
    const bills = weeklyBills(s, CITIES);
    expect(bills.map((b) => b.city.id)).toEqual(['peckwell', 'middlesbrough']);
    expect(bills[0]).toMatchObject({ rentDue: 0, councilTax: 29, total: 29 });
    expect(bills[1]).toMatchObject({ rentDue: 95, councilTax: 15, total: 110 });
  });

  it('ownsHome survives travel and migration; a sofa can never be owned', () => {
    const s = newSave('Traveller', randomAvatar());
    lifeIn(s, PECKWELL, 'studio', 295, { ownsHome: true });
    switchCity(s, BORO);
    expect(s.ownsHome).toBe(false);
    switchCity(s, PECKWELL);
    expect(s.ownsHome).toBe(true);
    const m = migrate(JSON.parse(JSON.stringify(s)))!;
    expect(m.ownsHome).toBe(true);
    expect(m.cityLife.peckwell.ownsHome).toBe(true);
    const wonky = migrate({ ...newSave('W', randomAvatar()), ownsHome: true })!;
    expect(wonky.ownsHome).toBe(false); // sofa + ownsHome is repaired away
    expect(wonky.cityLife.peckwell.ownsHome).toBe(false);
  });
});
