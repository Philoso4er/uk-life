import { describe, expect, it } from 'vitest';
import { CITIES, CITY_OPTIONS, COMING_SOON_CITIES, LAGOS, LONDON, PECKWELL, cityById } from '../game/cities';
import { doorFrontOf, venueOf } from '../game/city';
import { actionsFor } from '../game/actions';
import { allInteriors, gridOf, interiorsForCity, spawnOf } from '../game/interiors';
import { findPath, streetGrid } from '../game/pathfind';
import { FLIGHT_FARE, INTERCITY_FARE, goalsFor, intercityFare, isFlight, newSave, switchCity, weeklyBills } from '../game/economy';
import { randomAvatar } from '../game/avatar';
import { personasFor } from '../game/npcs';
import { guideStepsFor } from '../game/guide';
import { rhythmFor, storyForWeek } from '../game/retention';
import { sanitizePlayer } from '../net/types';
import { FLIGHT_LINKS, districtFor, journeyLabel, journeyMins, worldNode } from '../game/worldmap';

const H = LAGOS;

describe('Lagos city def (global expansion)', () => {
  it('is registered, playable, and on the world view; UK cities stay UK', () => {
    expect(CITIES).toContain(H);
    expect(cityById('lagos')).toBe(H);
    expect(CITY_OPTIONS.find((c) => c.id === 'lagos')?.available).toBe(true);
    expect(COMING_SOON_CITIES.find((c) => c.id === 'lagos')).toBeUndefined();
    expect(H.channel).toBe('uklife:lagos');
    for (const c of CITIES.filter((c) => c.id !== 'lagos')) expect(H.channel).not.toBe(c.channel);
    expect(worldNode('lagos').available).toBe(true);
    expect(worldNode('lagos').scope).toBe('world');
    expect(worldNode('lagos').world.y).toBeGreaterThan(worldNode('london').world.y);
    for (const c of CITIES.filter((c) => c.id !== 'lagos')) expect(worldNode(c.id).scope).toBe('uk');
    expect(FLIGHT_LINKS).toContainEqual(['london', 'lagos']);
    expect(districtFor('lagos', H.spawn)?.name).toContain('Lagoon');
    expect(districtFor('lagos', { x: 10, y: 55 })?.name).toBe('Ikeja-ish');
  });

  it('is 64x60, spawn at Oshodi-ish, danfo fare and Cowry card, £ game money', () => {
    const venues = H.buildings.filter((b) => b.kind !== 'home');
    expect(venues.length).toBeGreaterThanOrEqual(38);
    expect(venues.length).toBeLessThanOrEqual(42);
    expect(H.size).toEqual({ w: 64, h: 60 });
    expect(H.spawn).toEqual(doorFrontOf(H.buildings.find((b) => b.id === 'oshodi-station')!));
    expect(H.economy.pint).toBe(2.6);
    expect(H.economy.pint).toBeLessThan(LONDON.economy.pint);
    expect(H.economy.fare).toBe(1.2);
    expect(H.travelFare).toBe(1.2);
    expect(H.economy.currencyLabel).toBe('Cowry card');
    expect(H.strings.busRoute).toBe('Danfo');
    expect(H.backdrop?.river?.label).toContain('LAGOON');
    expect(H.backdrop?.bridge?.label).toContain('THIRD MAINLAND');
    for (const id of ['admiralty-ish', 'oshodi-ish', 'third-mainland-view', 'lagoon-view', 'pond', 'bandstand', 'ikeja-park'])
      expect(H.spots.map((s) => s.id)).toContain(id);
    // Lekki-ish rents sit between Peckwell and London; pay likewise.
    for (const tier of ['flatshare', 'studio', 'onebed'] as const) {
      expect(H.homes[tier].rent).toBeLessThan(LONDON.homes[tier].rent);
    }
    expect(H.jobs.bus.title).toBe('Danfo Driver');
    expect(H.jobs.rider.title).toBe('Dispatch Rider');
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
    expect(Object.keys(H.jobs)).toHaveLength(10);
    for (const s of H.busStops!) expect(ids.has(s.id), s.id).toBe(true);
    expect(guideStepsFor(H).length).toBeGreaterThan(0);
    expect(H.jobs.rider.building).toBe('chickeez');
    expect(H.jobs.bus.building).toBe('danfo-depot');
    expect(H.jobs.barista.building).toBe('pret-lag');
    expect(H.jobs.temp.building).toBe('synergy-lag');
    for (const id of ['crumbs-lag', 'kwik-lag', 'fleecems-lag', 'pret-lag', 'jobcentre-lag', 'fade-lag', 'spin-lag', 'second-chances-lag', 'puregrind-lag', 'pfc-lag', 'ladbroke-lag', 'synergy-lag', 'computer-village-ish', 'freedom-gig', 'balogun-market', 'chickeez', 'mama-put', 'barber-ikeja'])
      expect(ids.has(id), id).toBe(true);
  });

  it('suya, jollof, market, barbers and gig have actions and interiors', () => {
    const venues = new Set(H.places.map((b) => venueOf(b)));
    for (const v of ['chicken', 'market', 'barber', 'gig', 'uni', 'gallery', 'plaza', 'landmark', 'records'] as const)
      expect(venues.has(v), v).toBe(true);
    const mama = actionsFor('mama-put', undefined, H).map((a) => a.id);
    expect(mama).toContain('suya');
    expect(mama).toContain('jollof');
    const market = actionsFor('balogun-market', undefined, H).map((a) => a.id);
    expect(market).toContain('market-plantain');
    expect(market).not.toContain('market-stottie');
    expect(actionsFor('chickeez', undefined, H).map((a) => a.id)).toContain('wings');
    expect(actionsFor('fade-lag', undefined, H).map((a) => a.id)).toContain('trim');
    expect(actionsFor('freedom-gig', undefined, H).map((a) => a.id)).toContain('gig-set');
    for (const p of H.places) expect(actionsFor(p.id, p.kind, H).length, p.id).toBeGreaterThan(0);
    const interiors = interiorsForCity(H);
    for (const id of ['chickeez', 'balogun-market', 'eko-parlour', 'oshodi-station', 'danfo-depot', 'freedom-gig', 'fade-lag', 'mama-put'])
      expect(interiors[id], id).toBeTruthy();
    expect(interiors['eko-parlour'].staff[0].name).toBe('Funke');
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
    expect(labels).toContain('Freedom Park-ish pond ducks');
  });

  it('NPCs live in Lagos too: cast, schedules, favours and invites resolve', () => {
    const cast = personasFor(H);
    expect(cast.length).toBe(12);
    expect(cast.map((p) => p.name)).toContain('Auntie Funke');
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
    expect(H.npcs!.welcome.from).toBe('Auntie Funke');
    expect(H.npcs!.council).toBe('Lagos-ish Secretariat');
    expect(rhythmFor(H).map((r) => r.label).join(' ')).toContain('Suya Friday');
    expect(H.stories?.map((s) => s.id)).toContain('owambe-week');
    expect(storyForWeek('2026-12-21', H).title.length).toBeGreaterThan(0);
  });

  it('one character flies to Lagos; rent bills Lagos too; flight fare and time', () => {
    const s = newSave('Tester', randomAvatar(), 'lagos');
    expect(s.city).toBe('lagos');
    s.home = 'flatshare';
    switchCity(s, PECKWELL);
    expect(weeklyBills(s).some((b) => b.city.id === 'lagos')).toBe(true);
    switchCity(s, H);
    expect(s.city).toBe('lagos');
    expect(s.home).toBe('flatshare');
    const s2 = newSave('Tester', randomAvatar(), 'london');
    switchCity(s2, H);
    expect(s2.pos).toEqual(H.spawn);
    expect(isFlight('london', 'lagos')).toBe(true);
    expect(isFlight('lagos', 'peckwell')).toBe(true);
    expect(isFlight('london', 'peckwell')).toBe(false);
    expect(intercityFare('london', 'lagos')).toBe(FLIGHT_FARE);
    expect(intercityFare('london', 'peckwell')).toBe(INTERCITY_FARE);
    expect(journeyMins('london', 'lagos')).toBe(390);
    expect(journeyLabel('london', 'lagos')).toBe('~6h 30');
  });

  it('multiplayer sanitiser accepts Lagos players within bounds', () => {
    const base = { id: 'a.1', name: 'Al', avatar: {}, x: 6, y: 10, city: 'lagos' };
    expect(sanitizePlayer(base)!.city).toBe('lagos');
    expect(sanitizePlayer({ ...base, x: H.size.w + 1 })).toBeNull();
    expect(sanitizePlayer({ ...base, y: H.size.h + 1 })).toBeNull();
  });
});
