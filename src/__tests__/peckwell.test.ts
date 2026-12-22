import { describe, expect, it } from 'vitest';
import { PECKWELL } from '../game/cities';
import { doorFrontOf } from '../game/city';
import { actionsFor } from '../game/actions';
import { interiorsForCity } from '../game/interiors';
import { findPath, streetGrid } from '../game/pathfind';
import { INVITE_PLACES, SCHEDULE } from '../game/people';
import { districtFor } from '../game/worldmap';
import { sanitizePlayer } from '../net/types';

const P = PECKWELL;

describe('Peckwell expansion (Peckwell Rye-ish, append-only)', () => {
  it('grew 60×46 → 60×58 south of the Common; nothing that existed moved', () => {
    expect(P.size).toEqual({ w: 60, h: 58 });
    // pre-expansion landmarks keep their exact coordinates, so saved
    // pos/posByCity values from before the expansion stay valid
    expect(P.buildings.find((b) => b.id === 'kestrel')).toMatchObject({ x: 1, y: 3 });
    expect(P.buildings.find((b) => b.id === 'broadway')).toMatchObject({ x: 1, y: 13 });
    expect(P.buildings.find((b) => b.id === 'pub')).toMatchObject({ x: 40, y: 13 });
    expect(P.buildings.find((b) => b.id === 'library')).toMatchObject({ x: 38, y: 24 });
    expect(P.buildings.find((b) => b.id === 'common')).toMatchObject({ x: 14, y: 38 });
    expect(P.spots.find((s) => s.id === 'pond')).toMatchObject({ x: 42.5, y: 33.25 });
    expect(P.spots.find((s) => s.id === 'bandstand')).toMatchObject({ x: 54, y: 39.7 });
    expect(P.spawn).toEqual(doorFrontOf(P.buildings.find((b) => b.id === 'kestrel')!));
    // the new district lives entirely in the appended rows
    for (const id of ['peckrye-cafe', 'peckrye-books', 'peckrye-deli', 'spin-peckrye', 'peckrye-arms', 'peckrye-chippy', 'terrace-peckrye1', 'terrace-peckrye2'])
      expect(P.buildings.find((b) => b.id === id)?.y, id).toBeGreaterThanOrEqual(46);
    expect(P.spots.map((s) => s.id)).toContain('busstop-peckrye');
    expect(P.spots.map((s) => s.id)).toContain('peckrye-green');
    expect(districtFor('peckwell', { x: 10, y: 52 })?.name).toBe('Peckwell Rye-ish');
    expect(districtFor('peckwell', { x: 44, y: 36 })?.name).toBe('Peckwell Common');
  });

  it('every door front is reachable from spawn, new district included', () => {
    for (const b of P.places) {
      const d = doorFrontOf(b);
      const path = findPath(P.spawn.x, P.spawn.y, d.x, d.y, 'plain', streetGrid(P), P);
      expect(path, `${b.id} door front reachable`).not.toBeNull();
    }
    // far corner of the new district too
    expect(findPath(P.spawn.x, P.spawn.y, 58.5, 56.5, 'plain', streetGrid(P), P)).not.toBeNull();
  });

  it('stations and bus stops point at real places; every place has actions', () => {
    const ids = new Set(P.places.map((b) => b.id));
    for (const st of P.stations) expect(ids.has(st.id), st.id).toBe(true);
    for (const s of P.busStops!) expect(ids.has(s.id), s.id).toBe(true);
    for (const p of P.places) expect(actionsFor(p.id, p.kind, P).length, p.id).toBeGreaterThan(0);
    expect(actionsFor('terrace-peckrye1', 'decor', P).map((a) => a.id)).toContain('bell-peckrye1');
    expect(actionsFor('terrace-peckrye2', 'decor', P).map((a) => a.id)).toContain('bell-peckrye2');
    expect(actionsFor('peckrye-chippy', 'takeaway', P).map((a) => a.id)).toContain('fish-chips');
    const interiors = interiorsForCity(P);
    for (const id of ['peckrye-arms', 'peckrye-cafe', 'peckrye-books', 'peckrye-chippy', 'spin-peckrye'])
      expect(interiors[id], id).toBeTruthy();
    expect(interiors['peckrye-arms'].staff[0].name).toBe('Mo');
  });

  it('NPC schedules and invite places resolve, Rye slots included', () => {
    const ids = new Set(P.places.map((b) => b.id));
    for (const slots of Object.values(SCHEDULE)) for (const s of slots) expect(ids.has(s.place), s.place).toBe(true);
    for (const p of INVITE_PLACES) expect(ids.has(p), p).toBe(true);
  });

  it('multiplayer sanitiser accepts Peckwell players in the appended rows', () => {
    const base = { id: 'a.1', name: 'Al', avatar: {}, x: 6, y: 10, city: 'peckwell' };
    expect(sanitizePlayer({ ...base, y: 56 })!.y).toBe(56);
    expect(sanitizePlayer({ ...base, y: P.size.h + 1 })).toBeNull();
  });
});
