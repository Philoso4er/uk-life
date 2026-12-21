import { describe, expect, it } from 'vitest';
import { CITIES, CITY_OPTIONS, COMING_SOON_CITIES, MANCHESTER, MIDDLESBROUGH, PECKWELL, cityById } from '../game/cities';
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

const M = MANCHESTER;

describe('Manchester city def', () => {
  it('is registered, playable, and no longer coming soon', () => {
    expect(CITIES).toContain(M);
    expect(cityById('manchester')).toBe(M);
    expect(CITY_OPTIONS.find((c) => c.id === 'manchester')?.available).toBe(true);
    expect(COMING_SOON_CITIES.find((c) => c.id === 'manchester')).toBeUndefined();
    expect(M.channel).toBe('uklife:manchester');
    expect(M.channel).not.toBe(PECKWELL.channel);
    expect(M.channel).not.toBe(MIDDLESBROUGH.channel);
    // queued cities are announced, not playable
    for (const id of ['hartlepool', 'sunderland', 'london'])
      expect(CITY_OPTIONS.find((c) => c.id === id)?.available).toBe(false);
  });

  it('has ~40 venues, spawn at Piccadilly, Manchester economy between Boro and Peckwell', () => {
    const venues = M.buildings.filter((b) => b.kind !== 'home');
    expect(venues.length).toBeGreaterThanOrEqual(38);
    expect(venues.length).toBeLessThanOrEqual(42);
    // Append-only expansion: original 64×48 slice plus Didsbury & Chorlton
    // rows to the south. No pre-expansion coordinate moved, so saved
    // pos/posByCity values stay valid.
    expect(M.size).toEqual({ w: 64, h: 60 });
    expect(M.buildings.find((b) => b.id === 'piccadilly')).toMatchObject({ x: 34, y: 5 });
    expect(M.buildings.find((b) => b.id === 'curry-mile')).toMatchObject({ x: 34, y: 36 });
    for (const id of ['didsbury-books', 'burton-cafe', 'chorlton-deli', 'didsbury-arms'])
      expect(M.buildings.find((b) => b.id === id)?.y).toBeGreaterThanOrEqual(48);
    expect(M.spots.map((s) => s.id)).toContain('tramstop-didsbury');
    expect(M.spawn).toEqual(doorFrontOf(M.buildings.find((b) => b.id === 'piccadilly')!));
    expect(M.economy.pint).toBe(4.5);
    expect(M.economy.fare).toBe(2);
    expect(M.travelFare).toBe(2);
    expect(M.economy.rentScale).toBe(0.75);
    expect(M.economy.currencyLabel).toBe('tram pass');
    expect(M.strings.busRoute).toBe('142');
    expect(M.backdrop?.tower?.label).toContain('BEETHAM');
    expect(M.backdrop?.wheel?.label).toContain('WHEEL');
    expect(M.backdrop?.tram?.length).toBeGreaterThan(0);
    for (const id of ['piccadilly-gardens', 'stevenson-square', 'canal-street', 'tramstop-gardens', 'pond', 'bandstand'])
      expect(M.spots.map((s) => s.id)).toContain(id);
    // rents and pay sit between Middlesbrough and Peckwell
    for (const tier of ['flatshare', 'studio', 'onebed'] as const) {
      expect(M.homes[tier].rent).toBeGreaterThan(MIDDLESBROUGH.homes[tier].rent);
      expect(M.homes[tier].rent).toBeLessThan(PECKWELL.homes[tier].rent);
    }
    for (const job of ['barista', 'temp', 'bus'] as const) {
      expect(M.jobs[job].pay).toBeGreaterThan(MIDDLESBROUGH.jobs[job].pay);
      expect(M.jobs[job].pay).toBeLessThan(PECKWELL.jobs[job].pay);
    }
  });

  it('every door front is reachable from spawn', () => {
    for (const b of M.places) {
      const d = doorFrontOf(b);
      const path = findPath(M.spawn.x, M.spawn.y, d.x, d.y, 'plain', streetGrid(M), M);
      expect(path, `${b.id} door front reachable`).not.toBeNull();
    }
  });

  it('stations, homes, jobs, guide and bus/tram stops point at real buildings', () => {
    const ids = new Set(M.places.map((b) => b.id));
    for (const st of M.stations) expect(ids.has(st.id), st.id).toBe(true);
    for (const h of Object.values(M.homes)) expect(ids.has(h.building), h.building).toBe(true);
    for (const j of Object.values(M.jobs)) expect(ids.has(j.building), j.building).toBe(true);
    for (const s of M.busStops!) expect(ids.has(s.id), s.id).toBe(true);
    const guide = guideStepsFor(M);
    expect(guide.length).toBeGreaterThan(0);
    expect(M.homes.flatshare.rent).toBe(125);
    expect(M.jobs.rider.building).toBe('curry-mile');
    expect(M.jobs.bus.building).toBe('depot-manc');
    expect(M.jobs.barista.building).toBe('pret-manc');
    expect(M.jobs.temp.building).toBe('synergy-manc');
    // chain branches from Peckwell are present
    for (const id of ['crumbs-manc', 'kwik-manc', 'fleecems-manc', 'pret-manc', 'jobcentre-manc', 'fade-manc', 'spin-manc', 'second-chances-manc', 'puregrind-manc', 'pfc-manc', 'ladbroke-manc', 'synergy-manc'])
      expect(ids.has(id), id).toBe(true);
  });

  it('new venues kebab/gig/records/tramstop have actions and interiors, rice and three included', () => {
    const venues = new Set(M.places.map((b) => venueOf(b)));
    for (const v of ['kebab', 'gig', 'records', 'tramstop', 'uni', 'gallery', 'plaza', 'landmark'] as const)
      expect(venues.has(v), v).toBe(true);
    const kebab = actionsFor('curry-mile', undefined, M).map((a) => a.id);
    expect(kebab).toContain('rice-three');
    expect(kebab).toContain('kebab-wrap');
    expect(kebab).toContain('vimishto');
    expect(kebab).not.toContain('parmo-full');
    expect(actionsFor('gig-institute', undefined, M).map((a) => a.id)).toContain('gig-set');
    expect(actionsFor('nq-records', undefined, M).map((a) => a.id)).toContain('dig-crates');
    expect(actionsFor('tramstop-gardens', undefined, M).map((a) => a.id)).toContain('wait-tram');
    expect(actionsFor('manc-uni-library', undefined, M).length).toBeGreaterThan(0);
    expect(actionsFor('gallery-manc', undefined, M).length).toBeGreaterThan(0);
    // every place has something to do (terraces are menu-only doorbells elsewhere; here they resolve too)
    for (const p of M.places) expect(actionsFor(p.id, p.kind, M).length, p.id).toBeGreaterThan(0);
    const interiors = interiorsForCity(M);
    for (const id of ['curry-mile', 'gig-institute', 'nq-records', 'su-manc', 'piccadilly', 'depot-manc', 'village-ish'])
      expect(interiors[id], id).toBeTruthy();
    expect(interiors['su-manc'].staff[0].name).toBe('Kel');
    // every interior use spot is reachable from its door
    for (const r of allInteriors(M)) {
      const g = gridOf(r);
      const sp = spawnOf(r);
      for (const u of r.uses) {
        const [x, y] = u.at;
        expect(g.solid(Math.floor(x), Math.floor(y)), `${r.id}:${u.id} stand point solid`).toBe(false);
        expect(findPath(sp.x, sp.y, x, y, 'plain', g), `${r.id}:${u.id} unreachable`).not.toBeNull();
      }
    }
    // goals are Manchester-worded, no parmo goal
    const labels = goalsFor(M).map((g) => g.label).join(' ');
    expect(labels).toContain('rice and three');
    expect(labels).not.toContain('parmo');
    expect(labels).toContain('canal ducks');
  });

  it('NPCs live in Manchester too: cast, schedules, favours and invites resolve', () => {
    const cast = personasFor(M);
    expect(cast.length).toBe(12);
    expect(cast.map((p) => p.name)).toContain('Auntie Maz');
    const ids = new Set(M.places.map((b) => b.id));
    for (const slots of Object.values(M.npcs!.schedule))
      for (const s of slots) expect(ids.has(s.place), s.place).toBe(true);
    for (const p of M.npcs!.invitePlaces) expect(ids.has(p), p).toBe(true);
    for (const p of cast) {
      expect(M.npcs!.schedule[p.name]?.length, p.name).toBeGreaterThan(0);
      expect(M.npcs!.favours?.[p.name], p.name).toBeTruthy();
      expect(M.npcs!.about?.[p.name]?.length, p.name).toBeGreaterThan(0);
      expect(M.npcs!.ladderWorth?.[p.name], p.name).toBeGreaterThan(0);
      expect(M.npcs!.gender[p.name], p.name).toBeTruthy();
    }
    expect(M.npcs!.welcome.from).toBe('Auntie Maz');
    expect(M.npcs!.council).toBe('Manchester Council-ish');
    // retention is Manchester-flavoured
    expect(rhythmFor(M).map((r) => r.label).join(' ')).toContain('Gig night');
    expect(M.stories?.map((s) => s.id)).toContain('derby-day');
    expect(storyForWeek('2026-12-21', M).title.length).toBeGreaterThan(0);
  });

  it('one character travels Peckwell/Boro <-> Manchester; rent bills Manchester too', () => {
    const s = newSave('Tester', randomAvatar(), 'manchester');
    expect(s.city).toBe('manchester');
    expect(s.home).toBe('sofa');
    s.home = 'flatshare';
    switchCity(s, PECKWELL);
    expect(s.city).toBe('peckwell');
    expect(weeklyBills(s).some((b) => b.city.id === 'manchester')).toBe(true);
    switchCity(s, MIDDLESBROUGH);
    expect(s.city).toBe('middlesbrough');
    switchCity(s, M);
    expect(s.city).toBe('manchester');
    expect(s.home).toBe('flatshare');
    // and from Peckwell/Boro into Manchester with a fresh life there
    const s2 = newSave('Tester', randomAvatar(), 'peckwell');
    switchCity(s2, M);
    expect(s2.city).toBe('manchester');
    expect(s2.pos).toEqual(M.spawn);
  });

  it('multiplayer sanitiser accepts Manchester players within Manchester bounds', () => {
    const base = { id: 'a.1', name: 'Al', avatar: {}, x: 6, y: 10, city: 'manchester' };
    expect(sanitizePlayer(base)!.city).toBe('manchester');
    expect(sanitizePlayer({ ...base, x: M.size.w + 1 })).toBeNull();
    expect(sanitizePlayer({ ...base, y: M.size.h + 1 })).toBeNull();
  });
});
