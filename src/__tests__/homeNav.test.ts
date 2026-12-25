import { describe, expect, it } from 'vitest';
import { randomAvatar } from '../game/avatar';
import { CITIES } from '../game/cities';
import { migrate, newSave } from '../game/economy';
import { allHomes, currentHome, edgeArrow, homeDirection, homeDistance, homeWhereText, otherCityHomes } from '../game/homeNav';
import { FLOORS, LIGHTING, THEMES, applyTheme, arrangementFeedback, defaultLayout } from '../game/room';
import { FURNITURE, homeComfort, sellFurniture, showcaseScore } from '../game/tier3';

const fresh = () => newSave('Homer', randomAvatar());

describe('find-my-home', () => {
  it('labels owned, rented and sofa correctly', () => {
    const s = fresh();
    s.home = 'sofa'; s.ownsHome = false;
    expect(currentHome(s).label).toMatch(/^YOUR SOFA · /);
    expect(currentHome(s).status).toBe('Sofa (free)');
    s.home = 'studio'; s.ownsHome = false;
    expect(currentHome(s).label).toMatch(/^YOUR RENTED HOME · /);
    s.ownsHome = true;
    expect(currentHome(s).label).toMatch(/^YOUR HOME · /);
    expect(currentHome(s).status).toBe('Owned');
  });

  it('resolves a home building + door in all 7 cities', () => {
    expect(CITIES.length).toBe(7);
    for (const city of CITIES) {
      const s = fresh();
      s.city = city.id;
      s.home = 'studio'; s.ownsHome = true;
      const h = currentHome(s);
      expect(h.building, city.id).toBeTruthy();
      expect(h.door.x).toBeGreaterThanOrEqual(0);
      expect(h.door.y).toBeGreaterThanOrEqual(0);
      expect(h.label).toContain(h.buildingName);
    }
  });

  it('lists other-city rented/owned homes, not visited sofas', () => {
    const s = fresh();
    s.city = 'peckwell'; s.home = 'studio'; s.ownsHome = true;
    const other = CITIES.find((c) => c.id !== 'peckwell')!;
    const base = JSON.parse(JSON.stringify(s.cityLife[other.id] ?? {}));
    s.cityLife[other.id] = { ...base, home: 'onebed', ownsHome: false };
    const third = CITIES.find((c) => c.id !== 'peckwell' && c.id !== other.id)!;
    s.cityLife[third.id] = { ...JSON.parse(JSON.stringify(s.cityLife[third.id] ?? {})), home: 'sofa', ownsHome: false };
    expect(allHomes(s).length).toBe(2);
    const away = otherCityHomes(s);
    expect(away.length).toBe(1);
    expect(away[0].city.id).toBe(other.id);
    expect(away[0].here).toBe(false);
    expect(away[0].label).toMatch(/^YOUR RENTED HOME · /);
  });

  it('distance, direction, where-text and edge arrow', () => {
    const s = fresh();
    s.home = 'studio'; s.ownsHome = true;
    const h = currentHome(s);
    expect(homeDistance(h.door, h)).toBe(0);
    expect(homeDirection(h.door, h)).toBe('right here');
    expect(homeDirection({ x: h.door.x - 10, y: h.door.y + 10 }, h)).toBe('north-east');
    expect(homeWhereText(s, h.door)).toContain('at the door');
    expect(homeWhereText(s, { x: 0, y: 0 })).toContain('🏠');
    expect(edgeArrow({ x: 100, y: 100 }, 400, 800)).toBeNull();
    const e = edgeArrow({ x: -500, y: 400 }, 400, 800)!;
    expect(e.x).toBeGreaterThanOrEqual(44);
    expect(e.y).toBeGreaterThanOrEqual(140);
    expect(e.y).toBeLessThanOrEqual(800 - 44 - 72);
  });
});

describe('decoration overhaul', () => {
  it('catalogue: 24 unique pieces across categories and price tiers', () => {
    expect(FURNITURE.length).toBe(24);
    expect(new Set(FURNITURE.map((f) => f.id)).size).toBe(24);
    expect(new Set(FURNITURE.map((f) => f.cat)).size).toBeGreaterThanOrEqual(5);
    expect(Math.min(...FURNITURE.map((f) => f.price))).toBeLessThanOrEqual(25);
    expect(Math.max(...FURNITURE.map((f) => f.price))).toBeGreaterThanOrEqual(500);
    for (const id of ['plant', 'rug2', 'books', 'art', 'sofa2', 'console', 'desk2', 'piano']) {
      expect(FURNITURE.some((f) => f.id === id), id).toBe(true);
    }
  });

  it('themes, floors and lighting apply and survive migrate; junk repaired', () => {
    const s = fresh();
    s.home = 'studio';
    expect(THEMES.length).toBeGreaterThanOrEqual(6);
    expect(FLOORS.length).toBeGreaterThanOrEqual(6);
    expect(LIGHTING.length).toBeGreaterThanOrEqual(4);
    const th = applyTheme(s, THEMES[2].id)!;
    expect(s.tier3.showcase.theme).toBe(th.id);
    expect(s.tier3.showcase.wall).toBe(th.wall);
    expect(s.tier3.showcase.floor).toBe(th.floor);
    expect(s.tier3.showcase.lighting).toBe(th.lighting);
    const back = migrate(JSON.parse(JSON.stringify(s)))!;
    expect(back.tier3.showcase.theme).toBe(th.id);
    expect(back.tier3.showcase.floor).toBe(th.floor);
    const junk = fresh() as unknown as Record<string, unknown>;
    junk.tier3 = { businesses: [], showcase: { open: false, furniture: [], visits: 0, likes: 0, wall: 1, floor: {}, theme: 9, lighting: [] } };
    const repaired = migrate(junk)!;
    expect(repaired.tier3.showcase.floor).toBeUndefined();
    expect(repaired.tier3.showcase.theme).toBeUndefined();
    expect(repaired.tier3.showcase.lighting).toBeUndefined();
  });

  it('comfort and showcase score are capped (not pay-to-win)', () => {
    const s = fresh();
    s.home = 'onebed'; s.ownsHome = true;
    s.tier3.showcase.furniture = FURNITURE.map((f) => f.id);
    applyTheme(s, THEMES[3].id);
    const c = homeComfort(s);
    expect(c.mood).toBeLessThanOrEqual(12);
    expect(c.sleepEnergy).toBeLessThanOrEqual(15);
    expect(c.labels.length).toBeGreaterThan(0);
    expect(showcaseScore(s)).toBeLessThanOrEqual(100);
    const layout = defaultLayout(s.tier3.showcase.furniture);
    expect(Object.keys(layout).length).toBeLessThanOrEqual(16);
    expect(arrangementFeedback(layout, s.tier3.showcase.furniture).length).toBeGreaterThan(0);
    expect(arrangementFeedback({}, []).join(' ')).toMatch(/empty|storage|buy/i);
  });

  it('refund pays full price back and clears the layout spot', () => {
    const s = fresh();
    s.home = 'studio';
    s.money = 100;
    s.tier3.showcase.furniture = ['poster'];
    s.tier3.showcase.layout = { poster: { x: 0, y: 0 } };
    expect(sellFurniture(s, 'poster')).toBeNull();
    expect(s.money).toBe(120);
    expect(s.tier3.showcase.furniture).toEqual([]);
    expect(s.tier3.showcase.layout).toEqual({});
    expect(sellFurniture(s, 'poster')).toMatch(/not own/);
  });
});

import { lowestNeed, wantsFears } from '../game/wants';
describe('wants & fears', () => {
  it('points at food, sleep, job and arrears correctly', () => {
    const s = fresh();
    s.hunger = 10; expect(wantsFears(s).want.go).toBe('food');
    s.hunger = 90; s.energy = 10; expect(wantsFears(s).want.go).toBe('home');
    s.energy = 90; s.job = null; expect(wantsFears(s).want.go).toBe('work');
    s.arrears = 1; expect(wantsFears(s).fear.label).toMatch(/arrears/);
    s.arrears = 0; s.money = 5; expect(wantsFears(s).fear.label).toMatch(/skint/);
    expect(lowestNeed(s).value).toBeLessThanOrEqual(90);
  });
});
