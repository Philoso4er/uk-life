import { describe, expect, it } from 'vitest';
import { CITIES, CITY_OPTIONS, COMING_SOON_CITIES, HARTLEPOOL, MANCHESTER, SUNDERLAND, MIDDLESBROUGH, PECKWELL, cityById } from '../game/cities';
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

const H = SUNDERLAND;

describe('Sunderland city def', () => {
  it('is registered, playable, and no longer coming soon', () => {
    expect(CITIES).toContain(H);
    expect(cityById('sunderland')).toBe(H);
    expect(CITY_OPTIONS.find((c) => c.id === 'sunderland')?.available).toBe(true);
    expect(COMING_SOON_CITIES.find((c) => c.id === 'sunderland')).toBeUndefined();
    expect(H.channel).toBe('uklife:sunderland');
    for (const c of [PECKWELL, MIDDLESBROUGH, MANCHESTER, HARTLEPOOL]) expect(H.channel).not.toBe(c.channel);
    for (const id of ['london'])
      expect(CITY_OPTIONS.find((c) => c.id === id)?.available).toBe(false);
    expect(worldNode('sunderland').available).toBe(true);
    expect(districtFor('sunderland', H.spawn)?.name).toContain('Fawcett Street');
    expect(districtFor('sunderland', { x: 10, y: 55 })?.name).toBe('Roker & Seaburn');
  });

  it('is 64x60 from day one, spawn at the station, Wearside pint', () => {
    const venues = H.buildings.filter((b) => b.kind !== 'home');
    expect(venues.length).toBeGreaterThanOrEqual(38);
    expect(venues.length).toBeLessThanOrEqual(42);
    expect(H.size).toEqual({ w: 64, h: 60 });
    expect(H.spawn).toEqual(doorFrontOf(H.buildings.find((b) => b.id === 'sunderland-station')!));
    expect(H.economy.pint).toBe(3.4);
    expect(H.economy.pint).toBeLessThan(MIDDLESBROUGH.economy.pint);
    expect(H.economy.pint).toBeGreaterThan(HARTLEPOOL.economy.pint);
    expect(H.economy.fare).toBe(1.6);
    expect(H.travelFare).toBe(1.6);
    expect(H.economy.rentScale).toBe(0.55);
    expect(H.economy.currencyLabel).toBe('bus pass');
    expect(H.strings.busRoute).toBe('E1');
    expect(H.backdrop?.river?.label).toContain('RIVER WEAR');
    for (const id of ['keel-square', 'fawcett-street', 'wearmouth-bridge', 'stadium-view', 'roker-pier', 'pond', 'bandstand', 'roker-beach'])
      expect(H.spots.map((s) => s.id)).toContain(id);
    for (const tier of ['flatshare', 'studio', 'onebed'] as const)
      expect(H.homes[tier].rent).toBeGreaterThan(HARTLEPOOL.homes[tier].rent);
    for (const job of ['barista', 'temp', 'bus'] as const)
      expect(H.jobs[job].pay).toBeGreaterThan(HARTLEPOOL.jobs[job].pay);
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
    expect(H.jobs.rider.building).toBe('wear-chippy');
    expect(H.jobs.bus.building).toBe('bus-depot-sun');
    expect(H.jobs.barista.building).toBe('pret-sun');
    expect(H.jobs.temp.building).toBe('synergy-sun');
    for (const id of ['crumbs-sun', 'kwik-sun', 'fleecems-sun', 'pret-sun', 'jobcentre-sun', 'fade-sun', 'spin-sun', 'second-chances-sun', 'puregrind-sun', 'pfc-sun', 'ladbroke-sun', 'synergy-sun', 'bridges-ish', 'empire-ish', 'market-sun', 'roker-arcade', 'seaburn-cafe'])
      expect(ids.has(id), id).toBe(true);
  });

  it('venues chippy/arcade/market/gig have actions and interiors, saveloy dip included', () => {
    const venues = new Set(H.places.map((b) => venueOf(b)));
    for (const v of ['chippy', 'arcade', 'market', 'gig', 'uni', 'gallery', 'plaza', 'landmark'] as const)
      expect(venues.has(v), v).toBe(true);
    const chippy = actionsFor('wear-chippy', undefined, H).map((a) => a.id);
    expect(chippy).toContain('fish-chips');
    expect(chippy).toContain('chips-scraps');
    expect(chippy).toContain('saveloy-dip');
    expect(chippy).not.toContain('lemon-top');
    expect(chippy).not.toContain('parmo-full');
    expect(chippy).not.toContain('rice-three');
    const arcade = actionsFor('roker-arcade', undefined, H).map((a) => a.id);
    expect(arcade).toContain('penny-falls');
    expect(arcade).toContain('grabber');
    expect(actionsFor('seaburn-cafe', undefined, H).map((a) => a.id)).toContain('pink-slice');
    expect(actionsFor('market-sun', undefined, H).map((a) => a.id)).toContain('market-stottie');
    expect(actionsFor('empire-ish', undefined, H).map((a) => a.id)).toContain('gig-set');
    for (const p of H.places) expect(actionsFor(p.id, p.kind, H).length, p.id).toBeGreaterThan(0);
    const interiors = interiorsForCity(H);
    for (const id of ['wear-chippy', 'roker-arcade', 'keel-arms', 'sunderland-station', 'bus-depot-sun', 'market-sun', 'empire-ish'])
      expect(interiors[id], id).toBeTruthy();
    expect(interiors['keel-arms'].staff[0].name).toBe('Jean');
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
    expect(labels).toContain('Mowbray Park-ish ducks');
  });

  it('NPCs live in Sunderland too: cast, schedules, favours and invites resolve', () => {
    const cast = personasFor(H);
    expect(cast.length).toBe(12);
    expect(cast.map((p) => p.name)).toContain('Auntie Jean');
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
    expect(H.npcs!.welcome.from).toBe('Auntie Jean');
    expect(H.npcs!.council).toBe('Sunderland Council-ish');
    expect(rhythmFor(H).map((r) => r.label).join(' ')).toContain('Fish Friday');
    expect(H.stories?.map((s) => s.id)).toContain('panto-week');
    expect(storyForWeek('2026-12-21', H).title.length).toBeGreaterThan(0);
  });

  it('one character travels to Sunderland; rent bills Sunderland too', () => {
    const s = newSave('Tester', randomAvatar(), 'sunderland');
    expect(s.city).toBe('sunderland');
    s.home = 'flatshare';
    switchCity(s, PECKWELL);
    expect(weeklyBills(s).some((b) => b.city.id === 'sunderland')).toBe(true);
    switchCity(s, H);
    expect(s.city).toBe('sunderland');
    expect(s.home).toBe('flatshare');
    const s2 = newSave('Tester', randomAvatar(), 'manchester');
    switchCity(s2, H);
    expect(s2.pos).toEqual(H.spawn);
  });

  it('multiplayer sanitiser accepts Sunderland players within bounds', () => {
    const base = { id: 'a.1', name: 'Al', avatar: {}, x: 6, y: 10, city: 'sunderland' };
    expect(sanitizePlayer(base)!.city).toBe('sunderland');
    expect(sanitizePlayer({ ...base, x: H.size.w + 1 })).toBeNull();
    expect(sanitizePlayer({ ...base, y: H.size.h + 1 })).toBeNull();
  });
});
