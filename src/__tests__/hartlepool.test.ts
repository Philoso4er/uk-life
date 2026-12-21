import { describe, expect, it } from 'vitest';
import { CITIES, CITY_OPTIONS, COMING_SOON_CITIES, HARTLEPOOL, MANCHESTER, MIDDLESBROUGH, PECKWELL, cityById } from '../game/cities';
import { doorFrontOf, venueOf } from '../game/city';
import { actionsFor } from '../game/actions';
import { allInteriors, gridOf, interiorsForCity, spawnOf } from '../game/interiors';
import { findPath, streetGrid } from '../game/pathfind';
import { goalsFor, newSave, switchCity, weeklyBills } from '../game/economy';
import { randomAvatar } from '../game/avatar';
import { personasFor } from '../game/npcs';
import { guideStepsFor } from '../game/guide';
import { rhythmFor, storyForWeek } from '../game/retention';
import { sanitizePlayer } from '../net/types';
import { districtFor, worldNode } from '../game/worldmap';

const H = HARTLEPOOL;

describe('Hartlepool city def', () => {
  it('is registered, playable, and no longer coming soon', () => {
    expect(CITIES).toContain(H);
    expect(cityById('hartlepool')).toBe(H);
    expect(CITY_OPTIONS.find((c) => c.id === 'hartlepool')?.available).toBe(true);
    expect(COMING_SOON_CITIES.find((c) => c.id === 'hartlepool')).toBeUndefined();
    expect(H.channel).toBe('uklife:hartlepool');
    for (const c of [PECKWELL, MIDDLESBROUGH, MANCHESTER]) expect(H.channel).not.toBe(c.channel);
    for (const id of ['sunderland', 'london'])
      expect(CITY_OPTIONS.find((c) => c.id === id)?.available).toBe(false);
    expect(worldNode('hartlepool').available).toBe(true);
    expect(districtFor('hartlepool', H.spawn)?.name).toContain('Church Street');
    expect(districtFor('hartlepool', { x: 10, y: 55 })?.name).toBe('Seaton Carew');
  });

  it('is 64x60 from day one, spawn at the station, cheapest pint yet', () => {
    const venues = H.buildings.filter((b) => b.kind !== 'home');
    expect(venues.length).toBeGreaterThanOrEqual(38);
    expect(venues.length).toBeLessThanOrEqual(42);
    expect(H.size).toEqual({ w: 64, h: 60 });
    expect(H.spawn).toEqual(doorFrontOf(H.buildings.find((b) => b.id === 'hartlepool-station')!));
    expect(H.economy.pint).toBe(3.2);
    expect(H.economy.pint).toBeLessThan(MIDDLESBROUGH.economy.pint);
    expect(H.economy.fare).toBe(1.5);
    expect(H.travelFare).toBe(1.5);
    expect(H.economy.rentScale).toBe(0.5);
    expect(H.economy.currencyLabel).toBe('bus pass');
    expect(H.strings.busRoute).toBe('1');
    expect(H.backdrop?.river?.label).toContain('NORTH SEA');
    for (const id of ['church-street', 'marina', 'fish-quay', 'monkey-statue', 'headland', 'pond', 'bandstand', 'seaton-beach'])
      expect(H.spots.map((s) => s.id)).toContain(id);
    for (const tier of ['flatshare', 'studio', 'onebed'] as const)
      expect(H.homes[tier].rent).toBeLessThan(MIDDLESBROUGH.homes[tier].rent);
    for (const job of ['barista', 'temp', 'bus'] as const)
      expect(H.jobs[job].pay).toBeLessThan(MIDDLESBROUGH.jobs[job].pay);
  });

  it('every door front is reachable from spawn', () => {
    for (const b of H.places) {
      const d = doorFrontOf(b);
      const path = findPath(H.spawn.x, H.spawn.y, d.x, d.y, 'plain', streetGrid(H), H);
      expect(path, `${b.id} door front reachable`).not.toBeNull();
    }
  });

  it('stations, homes, jobs, guide and bus stops point at real buildings', () => {
    const ids = new Set(H.places.map((b) => b.id));
    for (const st of H.stations) expect(ids.has(st.id), st.id).toBe(true);
    for (const h of Object.values(H.homes)) expect(ids.has(h.building), h.building).toBe(true);
    for (const j of Object.values(H.jobs)) expect(ids.has(j.building), j.building).toBe(true);
    for (const s of H.busStops!) expect(ids.has(s.id), s.id).toBe(true);
    expect(guideStepsFor(H).length).toBeGreaterThan(0);
    expect(H.jobs.rider.building).toBe('fish-quay-chippy');
    expect(H.jobs.bus.building).toBe('bus-depot-pool');
    expect(H.jobs.barista.building).toBe('pret-pool');
    expect(H.jobs.temp.building).toBe('synergy-pool');
    for (const id of ['crumbs-pool', 'kwik-pool', 'fleecems-pool', 'pret-pool', 'jobcentre-pool', 'fade-pool', 'spin-pool', 'second-chances-pool', 'puregrind-pool', 'pfc-pool', 'ladbroke-pool', 'synergy-pool', 'middleton-grange', 'monkey-museum', 'seaton-arcade', 'lemon-top-cafe'])
      expect(ids.has(id), id).toBe(true);
  });

  it('new venues chippy/arcade have actions and interiors, lemon top included', () => {
    const venues = new Set(H.places.map((b) => venueOf(b)));
    for (const v of ['chippy', 'arcade', 'uni', 'gallery', 'plaza', 'landmark'] as const)
      expect(venues.has(v), v).toBe(true);
    const chippy = actionsFor('fish-quay-chippy', undefined, H).map((a) => a.id);
    expect(chippy).toContain('fish-chips');
    expect(chippy).toContain('chips-scraps');
    expect(chippy).toContain('lemon-top');
    expect(chippy).not.toContain('parmo-full');
    expect(chippy).not.toContain('rice-three');
    const arcade = actionsFor('seaton-arcade', undefined, H).map((a) => a.id);
    expect(arcade).toContain('penny-falls');
    expect(arcade).toContain('grabber');
    expect(actionsFor('lemon-top-cafe', undefined, H).map((a) => a.id)).toContain('lemon-top');
    for (const p of H.places) expect(actionsFor(p.id, p.kind, H).length, p.id).toBeGreaterThan(0);
    const interiors = interiorsForCity(H);
    for (const id of ['fish-quay-chippy', 'seaton-arcade', 'marina-arms', 'hartlepool-station', 'bus-depot-pool', 'monkey-museum'])
      expect(interiors[id], id).toBeTruthy();
    expect(interiors['marina-arms'].staff[0].name).toBe('Pearl');
    for (const r of allInteriors(H)) {
      const g = gridOf(r);
      const sp = spawnOf(r);
      for (const u of r.uses) {
        const [x, y] = u.at;
        expect(g.solid(Math.floor(x), Math.floor(y)), `${r.id}:${u.id} stand point solid`).toBe(false);
        expect(findPath(sp.x, sp.y, x, y, 'plain', g), `${r.id}:${u.id} unreachable`).not.toBeNull();
      }
    }
    const labels = goalsFor(H).map((g) => g.label).join(' ');
    expect(labels).toContain('fish and chips');
    expect(labels).not.toContain('parmo');
    expect(labels).toContain('marina ducks');
  });

  it('NPCs live in Hartlepool too: cast, schedules, favours and invites resolve', () => {
    const cast = personasFor(H);
    expect(cast.length).toBe(12);
    expect(cast.map((p) => p.name)).toContain('Auntie Pearl');
    const ids = new Set(H.places.map((b) => b.id));
    for (const slots of Object.values(H.npcs!.schedule))
      for (const s of slots) expect(ids.has(s.place), s.place).toBe(true);
    for (const p of H.npcs!.invitePlaces) expect(ids.has(p), p).toBe(true);
    for (const p of cast) {
      expect(H.npcs!.schedule[p.name]?.length, p.name).toBeGreaterThan(0);
      expect(H.npcs!.favours?.[p.name], p.name).toBeTruthy();
      expect(H.npcs!.about?.[p.name]?.length, p.name).toBeGreaterThan(0);
      expect(H.npcs!.ladderWorth?.[p.name], p.name).toBeGreaterThan(0);
      expect(H.npcs!.gender[p.name], p.name).toBeTruthy();
    }
    expect(H.npcs!.welcome.from).toBe('Auntie Pearl');
    expect(H.npcs!.council).toBe('Hartlepool Council-ish');
    expect(rhythmFor(H).map((r) => r.label).join(' ')).toContain('Fish Friday');
    expect(H.stories?.map((s) => s.id)).toContain('monkey-festival');
    expect(storyForWeek('2026-12-21', H).title.length).toBeGreaterThan(0);
  });

  it('one character travels to Hartlepool; rent bills Hartlepool too', () => {
    const s = newSave('Tester', randomAvatar(), 'hartlepool');
    expect(s.city).toBe('hartlepool');
    s.home = 'flatshare';
    switchCity(s, PECKWELL);
    expect(weeklyBills(s).some((b) => b.city.id === 'hartlepool')).toBe(true);
    switchCity(s, H);
    expect(s.city).toBe('hartlepool');
    expect(s.home).toBe('flatshare');
    const s2 = newSave('Tester', randomAvatar(), 'manchester');
    switchCity(s2, H);
    expect(s2.pos).toEqual(H.spawn);
  });

  it('multiplayer sanitiser accepts Hartlepool players within bounds', () => {
    const base = { id: 'a.1', name: 'Al', avatar: {}, x: 6, y: 10, city: 'hartlepool' };
    expect(sanitizePlayer(base)!.city).toBe('hartlepool');
    expect(sanitizePlayer({ ...base, x: H.size.w + 1 })).toBeNull();
    expect(sanitizePlayer({ ...base, y: H.size.h + 1 })).toBeNull();
  });
});
