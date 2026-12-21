import { describe, expect, it } from 'vitest';
import { CITIES, CITY_OPTIONS, COMING_SOON_CITIES, MIDDLESBROUGH, PECKWELL, cityById } from '../game/cities';
import { doorFrontOf } from '../game/city';
import { actionsFor } from '../game/actions';
import { interiorsForCity } from '../game/interiors';
import { findPath, streetGrid } from '../game/pathfind';
import { newSave, switchCity, weeklyBills } from '../game/economy';
import { randomAvatar } from '../game/avatar';
import { personasFor } from '../game/npcs';
import { guideStepsFor } from '../game/guide';
import { sanitizePlayer } from '../net/types';

const B = MIDDLESBROUGH;

describe('Middlesbrough city def', () => {
  it('is registered, playable, and no longer coming soon', () => {
    expect(CITIES).toContain(B);
    expect(cityById('middlesbrough')).toBe(B);
    expect(CITY_OPTIONS.find((c) => c.id === 'middlesbrough')?.available).toBe(true);
    expect(COMING_SOON_CITIES.find((c) => c.id === 'middlesbrough')).toBeUndefined();
    expect(B.channel).toBe('uklife:middlesbrough');
    expect(B.channel).not.toBe(PECKWELL.channel);
  });

  it('has 30 venues, spawn at the station, Boro economy', () => {
    const venues = B.buildings.filter((b) => b.kind !== 'home');
    expect(venues.length).toBe(30);
    expect(B.spawn).toEqual(doorFrontOf(B.buildings.find((b) => b.id === 'boro-station')!));
    expect(B.economy.pint).toBe(3.5);
    expect(B.economy.currencyLabel).toBe('bus pass');
    expect(B.strings.busRoute).toBe('36');
    expect(B.backdrop?.bridge?.label).toContain('TRANSPORTER');
    expect(B.spots.map((s) => s.id)).toContain('captain-cook');
  });

  it('every door front is reachable from spawn', () => {
    for (const b of B.places) {
      const d = doorFrontOf(b);
      const path = findPath(B.spawn.x, B.spawn.y, d.x, d.y, 'plain', streetGrid(B), B);
      expect(path, `${b.id} door front reachable`).not.toBeNull();
    }
  });

  it('stations, homes, jobs, guide and bus stops point at real buildings', () => {
    const ids = new Set(B.places.map((b) => b.id));
    for (const st of B.stations) expect(ids.has(st.id), st.id).toBe(true);
    for (const h of Object.values(B.homes)) expect(ids.has(h.building), h.building).toBe(true);
    for (const j of Object.values(B.jobs)) expect(ids.has(j.building), j.building).toBe(true);
    for (const s of B.busStops!) expect(ids.has(s.id), s.id).toBe(true);
    const guide = guideStepsFor(B);
    expect(guide.length).toBeGreaterThan(0);
    expect(B.homes.flatshare.rent).toBe(95);
    expect(B.jobs.barista.pay).toBeLessThan(PECKWELL.jobs.barista.pay);
    expect(B.jobs.rider.building).toBe('parmo-palace');
    expect(B.jobs.bus.building).toBe('bus-station');
  });

  it('new kinds uni/gallery/takeaway have actions and interiors, parmo included', () => {
    const kinds = new Set(B.buildings.map((b) => b.kind));
    expect(kinds.has('uni')).toBe(true);
    expect(kinds.has('gallery')).toBe(true);
    expect(kinds.has('takeaway')).toBe(true);
    const parmo = actionsFor('parmo-palace', undefined, B).map((a) => a.id);
    expect(parmo).toContain('parmo-full');
    expect(parmo).toContain('parmo-half');
    expect(actionsFor('uni-library', undefined, B).length).toBeGreaterThan(0);
    expect(actionsFor('mima', undefined, B).length).toBeGreaterThan(0);
    const interiors = interiorsForCity(B);
    for (const id of ['parmo-palace', 'uni-library', 'mima', 'su-terrace', 'boro-station', 'bus-station'])
      expect(interiors[id], id).toBeTruthy();
    expect(interiors['su-terrace'].staff[0].name).toBe('Sarah');
  });

  it('NPCs live in Boro too: cast, schedules and invites resolve', () => {
    const cast = personasFor(B);
    expect(cast.length).toBe(12);
    expect(cast.map((p) => p.name)).toContain('Auntie Bev (Boro)');
    const ids = new Set(B.places.map((b) => b.id));
    for (const slots of Object.values(B.npcs!.schedule))
      for (const s of slots) expect(ids.has(s.place), s.place).toBe(true);
    for (const p of B.npcs!.invitePlaces) expect(ids.has(p), p).toBe(true);
    expect(B.npcs!.welcome.from).toBe('Auntie Bev (Boro)');
  });

  it('one character travels Peckwell <-> Boro; rent bills Boro too', () => {
    const s = newSave('Tester', randomAvatar(), 'middlesbrough');
    expect(s.city).toBe('middlesbrough');
    expect(s.home).toBe('sofa');
    s.home = 'flatshare';
    switchCity(s, PECKWELL);
    expect(s.city).toBe('peckwell');
    const bills = weeklyBills(s);
    expect(bills.some((b) => b.city.id === 'middlesbrough')).toBe(true);
    switchCity(s, B);
    expect(s.city).toBe('middlesbrough');
    expect(s.home).toBe('flatshare');
  });

  it('multiplayer sanitiser accepts Boro players within Boro bounds', () => {
    const base = { id: 'a.1', name: 'Al', avatar: {}, x: 6, y: 10, city: 'middlesbrough' };
    expect(sanitizePlayer(base)!.city).toBe('middlesbrough');
    expect(sanitizePlayer({ ...base, x: B.size.w + 1 })).toBeNull();
  });
});
