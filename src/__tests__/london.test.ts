import { describe, expect, it } from 'vitest';
import { CITIES, CITY_OPTIONS, COMING_SOON_CITIES, HARTLEPOOL, LONDON, MANCHESTER, SUNDERLAND, MIDDLESBROUGH, PECKWELL, cityById } from '../game/cities';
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

const H = LONDON;

describe('London city def', () => {
  it('is registered, playable, and no longer coming soon; Peckwell stays separate', () => {
    expect(CITIES).toContain(H);
    expect(cityById('london')).toBe(H);
    expect(cityById('peckwell')).toBe(PECKWELL);
    expect(H).not.toBe(PECKWELL);
    expect(CITY_OPTIONS.find((c) => c.id === 'london')?.available).toBe(true);
    expect(COMING_SOON_CITIES.find((c) => c.id === 'london')).toBeUndefined();
    expect(H.channel).toBe('uklife:london');
    for (const c of [PECKWELL, MIDDLESBROUGH, MANCHESTER, HARTLEPOOL, SUNDERLAND]) expect(H.channel).not.toBe(c.channel);
    expect(worldNode('london').available).toBe(true);
    expect(districtFor('london', H.spawn)?.name).toContain('Thames');
    expect(districtFor('london', { x: 10, y: 55 })?.name).toBe('The Rye');
  });

  it('is 64x60, spawn at the tube/Overground-ish station, London pint and Oyster', () => {
    const venues = H.buildings.filter((b) => b.kind !== 'home');
    expect(venues.length).toBeGreaterThanOrEqual(38);
    expect(venues.length).toBeLessThanOrEqual(42);
    expect(H.size).toEqual({ w: 64, h: 60 });
    expect(H.spawn).toEqual(doorFrontOf(H.buildings.find((b) => b.id === 'peckham-station')!));
    expect(H.economy.pint).toBe(7.2);
    expect(H.economy.pint).toBe(PECKWELL.economy.pint);
    expect(H.economy.fare).toBe(2.8);
    expect(H.travelFare).toBe(2.8);
    expect(H.economy.currencyLabel).toBe('Oyster');
    expect(H.strings.busRoute).toBe('12');
    expect(H.backdrop?.river?.label).toContain('THAMES');
    expect(H.backdrop?.tower?.label).toContain('SHARD');
    for (const id of ['rye-lane', 'brixton-arch', 'shard-view', 'thames-view', 'pond', 'bandstand', 'peckham-rye'])
      expect(H.spots.map((s) => s.id)).toContain(id);
    for (const tier of ['flatshare', 'studio', 'onebed'] as const)
      expect(H.homes[tier].rent).toBeGreaterThan(PECKWELL.homes[tier].rent);
    for (const job of ['barista', 'temp', 'bus'] as const)
      expect(H.jobs[job].pay).toBeGreaterThan(PECKWELL.jobs[job].pay);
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
    expect(H.jobs.rider.building).toBe('morleez');
    expect(H.jobs.bus.building).toBe('bus-garage-ldn');
    expect(H.jobs.barista.building).toBe('pret-ldn');
    expect(H.jobs.temp.building).toBe('synergy-ldn');
    for (const id of ['crumbs-ldn', 'kwik-ldn', 'fleecems-ldn', 'pret-ldn', 'jobcentre-ldn', 'fade-ldn', 'spin-ldn', 'second-chances-ldn', 'puregrind-ldn', 'pfc-ldn', 'ladbroke-ldn', 'synergy-ldn', 'rye-arcade', 'bussey-ish', 'brixton-market', 'morleez', 'jerk-cafe', 'barber-rye'])
      expect(ids.has(id), id).toBe(true);
  });

  it('chicken shop, market, barbers and gig have actions and interiors, jollof included', () => {
    const venues = new Set(H.places.map((b) => venueOf(b)));
    for (const v of ['chicken', 'market', 'barber', 'gig', 'uni', 'gallery', 'plaza', 'landmark', 'records'] as const)
      expect(venues.has(v), v).toBe(true);
    const chicken = actionsFor('morleez', undefined, H).map((a) => a.id);
    expect(chicken).toContain('wings');
    expect(chicken).toContain('boxmeal');
    const market = actionsFor('brixton-market', undefined, H).map((a) => a.id);
    expect(market).toContain('market-plantain');
    expect(market).not.toContain('market-stottie');
    expect(actionsFor('jerk-cafe', undefined, H).map((a) => a.id)).toContain('jollof');
    expect(actionsFor('fade-ldn', undefined, H).map((a) => a.id)).toContain('trim');
    expect(actionsFor('bussey-ish', undefined, H).map((a) => a.id)).toContain('gig-set');
    for (const p of H.places) expect(actionsFor(p.id, p.kind, H).length, p.id).toBeGreaterThan(0);
    const interiors = interiorsForCity(H);
    for (const id of ['morleez', 'brixton-market', 'rye-arms', 'peckham-station', 'bus-garage-ldn', 'bussey-ish', 'fade-ldn'])
      expect(interiors[id], id).toBeTruthy();
    expect(interiors['rye-arms'].staff[0].name).toBe('Grace');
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
    expect(labels).not.toContain('parmo');
    expect(labels).toContain('Peckham Rye-ish pond ducks');
  });

  it('NPCs live in London too: cast, schedules, favours and invites resolve', () => {
    const cast = personasFor(H);
    expect(cast.length).toBe(12);
    expect(cast.map((p) => p.name)).toContain('Auntie Grace');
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
    expect(H.npcs!.welcome.from).toBe('Auntie Grace');
    expect(H.npcs!.council).toBe('Southwark-ish Council');
    expect(rhythmFor(H).map((r) => r.label).join(' ')).toContain('Chicken Friday');
    expect(H.stories?.map((s) => s.id)).toContain('tube-strike-ldn');
    expect(storyForWeek('2026-12-21', H).title.length).toBeGreaterThan(0);
  });

  it('one character travels to London; rent bills London too', () => {
    const s = newSave('Tester', randomAvatar(), 'london');
    expect(s.city).toBe('london');
    s.home = 'flatshare';
    switchCity(s, PECKWELL);
    expect(weeklyBills(s).some((b) => b.city.id === 'london')).toBe(true);
    switchCity(s, H);
    expect(s.city).toBe('london');
    expect(s.home).toBe('flatshare');
    const s2 = newSave('Tester', randomAvatar(), 'manchester');
    switchCity(s2, H);
    expect(s2.pos).toEqual(H.spawn);
  });

  it('multiplayer sanitiser accepts London players within bounds', () => {
    const base = { id: 'a.1', name: 'Al', avatar: {}, x: 6, y: 10, city: 'london' };
    expect(sanitizePlayer(base)!.city).toBe('london');
    expect(sanitizePlayer({ ...base, x: H.size.w + 1 })).toBeNull();
    expect(sanitizePlayer({ ...base, y: H.size.h + 1 })).toBeNull();
  });
});
