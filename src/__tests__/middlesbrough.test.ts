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

  it('has 38 venues, spawn at the station, Boro economy', () => {
    const venues = B.buildings.filter((b) => b.kind !== 'home');
    expect(venues.length).toBe(38);
    // Append-only expansion: original 64×48 slice plus Linthorpe Village &
    // Acklam-ish rows south of Albert Park. No pre-expansion coordinate
    // moved, so saved pos/posByCity values stay valid.
    expect(B.size).toEqual({ w: 64, h: 60 });
    expect(B.buildings.find((b) => b.id === 'boro-station')).toMatchObject({ x: 2, y: 5 });
    expect(B.buildings.find((b) => b.id === 'parmo-palace')).toMatchObject({ x: 2, y: 21 });
    expect(B.buildings.find((b) => b.id === 'southfield-house')).toMatchObject({ x: 2, y: 36 });
    expect(B.spots.find((x) => x.id === 'pond')).toMatchObject({ x: 11.5, y: 44.6 });
    expect(B.spots.find((x) => x.id === 'bandstand')).toMatchObject({ x: 51.5, y: 46.8 });
    for (const id of ['linthorpe-cafe', 'linthorpe-deli', 'linthorpe-books', 'linthorpe-arms', 'fade-linthorpe', 'terrace-linth1', 'terrace-linth2', 'kwik-linthorpe'])
      expect(B.buildings.find((b) => b.id === id)?.y, id).toBeGreaterThanOrEqual(48);
    expect(B.spots.map((x) => x.id)).toContain('busstop-linthorpe');
    expect(B.spots.map((x) => x.id)).toContain('linthorpe-green');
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
    for (const id of ['parmo-palace', 'uni-library', 'mima', 'su-terrace', 'boro-station', 'bus-station', 'linthorpe-arms', 'linthorpe-cafe', 'linthorpe-books'])
      expect(interiors[id], id).toBeTruthy();
    expect(interiors['su-terrace'].staff[0].name).toBe('Sarah');
    expect(interiors['linthorpe-arms'].staff[0].name).toBe('Marj');
    // every place has something to do, new district included (terraces ring doorbells)
    for (const p of B.places) expect(actionsFor(p.id, p.kind, B).length, p.id).toBeGreaterThan(0);
    expect(actionsFor('terrace-linth1', 'decor', B).map((a) => a.id)).toContain('bell-linth1');
    expect(actionsFor('terrace-linth2', 'decor', B).map((a) => a.id)).toContain('bell-linth2');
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
    expect(sanitizePlayer({ ...base, y: 58 })!.y).toBe(58); // appended Linthorpe rows are legal positions
    expect(sanitizePlayer({ ...base, y: B.size.h + 1 })).toBeNull();
  });
});
