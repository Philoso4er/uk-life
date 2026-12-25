import { describe, expect, it } from 'vitest';
import { allInteriors, actionsAt, gridOf, interiorFor, spawnOf, atExit, useAt, INTERIORS } from '../game/interiors';
import { findPath } from '../game/pathfind';
import { actionsFor } from '../game/actions';
import { buildingById, buildings } from '../game/world';
import { newSave } from '../game/economy';
import { avatarForName } from '../game/avatar';

describe('interiors', () => {
  const rooms = allInteriors();
  it('every main building except decor terraces has a room', () => {
    for (const b of buildings) {
      if (b.kind === 'home' || b.id.startsWith('terrace')) continue;
      expect(INTERIORS[b.id], b.id).toBeTruthy();
    }
  });
  for (const r of rooms) {
    describe(r.id + ' / ' + r.title, () => {
      const g = gridOf(r);
      const sp = spawnOf(r);
      it('spawn is open, exit is reachable and leads out', () => {
        expect(g.solid(Math.floor(sp.x), Math.floor(sp.y))).toBe(false);
        expect(g.solid(r.exit, r.h - 1)).toBe(false);
        expect(atExit(r, r.exit + 0.5, r.h - 0.5)).toBe(true);
        expect(atExit(r, sp.x, sp.y)).toBe(false);
      });
      it('every use spot is reachable from the door', () => {
        for (const u of r.uses) {
          const [x, y] = u.at;
          expect(g.solid(Math.floor(x), Math.floor(y)), `${u.id} stand point solid`).toBe(false);
          const p = findPath(sp.x, sp.y, x, y, 'plain', g);
          expect(p, `${r.id}:${u.id} unreachable`).not.toBeNull();
        }
      });
      it('staff stand on floor, hang spots are reachable', () => {
        for (const s of r.staff) expect(g.solid(Math.floor(s.at[0]), Math.floor(s.at[1])), s.name).toBe(false);
        for (const [x, y] of r.hang) {
          expect(g.solid(Math.floor(x), Math.floor(y)), `${r.id} hang ${x},${y}`).toBe(false);
          expect(findPath(sp.x, sp.y, x, y, 'plain', g), `${r.id} hang ${x},${y}`).not.toBeNull();
        }
      });
      it('furniture "use" ids exist and tapping them finds the spot', () => {
        for (const f of r.furn) if (f.use) {
          expect(r.uses.some((u) => u.id === f.use), `${r.id} furn use ${f.use}`).toBe(true);
          expect(useAt(r, f.x + f.w / 2, f.y + f.h / 2)?.id).toBe(f.use);
        }
      });
    });
  }
  it('every action of every place is reachable at some spot', () => {
    for (const r of Object.values(INTERIORS)) {
      const b = buildingById(r.id);
      const all = actionsFor(b.id, b.kind).map((a) => a.id);
      const got = new Set(r.uses.flatMap((u) => actionsAt(r, u, b.id, b.kind)));
      for (const id of all) expect(got.has(id), `${r.id}: ${id}`).toBe(true);
    }
    const s = newSave('Test', avatarForName('Test'));
    const home = buildingById('kestrel');
    const r = interiorFor(home, s)!;
    const all = actionsFor(home.id, home.kind).map((a) => a.id);
    const got = new Set(r.uses.flatMap((u) => actionsAt(r, u, home.id, home.kind)));
    for (const id of all) expect(got.has(id), `home: ${id}`).toBe(true);
  });
  it('other people’s homes and decor terraces stay menu-only', () => {
    const s = newSave('Test', avatarForName('Test'));
    expect(interiorFor(buildingById('vantage'), s)).toBeNull();
    expect(interiorFor(buildingById('terrace1'), s)).toBeNull();
    expect(interiorFor(buildingById('kestrel'), s)).not.toBeNull();
  });
});

describe('packed decor home (playtest: could not move, orange markers dead)', () => {
  const s = newSave('Dee', avatarForName('Dee'));
  s.home = 'onebed';
  // his screenshot layout: decor grid rammed full, sofa over the spawn tile
  s.tier3.showcase.furniture = ['art', 'poster', 'curtains', 'mirror2', 'books', 'plants2', 'lamp', 'dining', 'desk2', 'gaming', 'speaker', 'fire2', 'rug2', 'armchair', 'console', 'sofa2'];
  s.tier3.showcase.layout = {
    art: { x: 0, y: 0 }, poster: { x: 2, y: 0 }, curtains: { x: 4, y: 0 }, mirror2: { x: 6, y: 0 }, books: { x: 7, y: 0 },
    plants2: { x: 0, y: 1 }, lamp: { x: 0, y: 2 }, dining: { x: 1, y: 2 }, desk2: { x: 3, y: 2 }, gaming: { x: 5, y: 2 }, speaker: { x: 7, y: 2 },
    fire2: { x: 0, y: 3 }, rug2: { x: 2, y: 3 }, armchair: { x: 6, y: 3 }, console: { x: 5, y: 4 }, sofa2: { x: 2, y: 5 },
  };
  const r = interiorFor(buildingById('vantage'), s)!;
  const g = gridOf(r);
  it('spawn and exit tiles are never blocked by decor', () => {
    const sp = spawnOf(r);
    expect(g.solid(Math.floor(sp.x), Math.floor(sp.y))).toBe(false);
    expect(g.solid(r.exit, r.h - 1)).toBe(false);
    expect(findPath(sp.x, sp.y, 1.5, 8.5, 'plain', g)).not.toBeNull();
  });
  it('pathfinding escapes a solid start tile instead of soft-locking', () => {
    expect(findPath(6.5, 8.5, 1.5, 8.5, 'plain', g)).not.toBeNull();
  });
  it('tapping decor pieces and floating markers finds a use spot', () => {
    expect(useAt(r, 6, 5.5)?.id).toBe('decor'); // gaming rig decor piece
    const kitchen = r.uses.find((u) => u.id === 'kitchen')!;
    expect(useAt(r, 3, 2.2)?.id).toBe('kitchen'); // marker above the kitchen
    expect(kitchen).toBeTruthy();
    expect(useAt(r, 12.5, 5.5)?.id).toBe('bed');
  });
});
