import { describe, expect, it } from 'vitest';
import { randomAvatar } from '../game/avatar';
import { PECKWELL } from '../game/cities';
import { migrate, newSave } from '../game/economy';
import { interiorFor } from '../game/interiors';
import {
  ROOM_H, ROOM_W, WALLS, arrangementScore, canPlace, defaultLayout, firstFit, footprint,
  placeItem, removeItem, resolveLayout, roomShareText, roomSummary, sanitizeLayout, wallById,
} from '../game/room';
import { FURNITURE } from '../game/tier3';

const fresh = () => newSave('Roomy', randomAvatar());
const ALL = FURNITURE.map((f) => f.id);

describe('room grid layout', () => {
  it('default layout auto-arranges a curated subset with no overlaps, in bounds', () => {
    const layout = defaultLayout(ALL);
    expect(Object.keys(layout).length).toBeLessThanOrEqual(16);
    expect(Object.keys(layout).length).toBeGreaterThan(10);
    expect(new Set(Object.keys(layout)).size).toBe(Object.keys(layout).length);
    for (const [id, p] of Object.entries(layout)) {
      const fp = footprint(id, p.rot)!;
      expect(p.x).toBeGreaterThanOrEqual(0);
      expect(p.y).toBeGreaterThanOrEqual(0);
      expect(p.x + fp.w).toBeLessThanOrEqual(ROOM_W);
      expect(p.y + fp.h).toBeLessThanOrEqual(ROOM_H);
      // removing itself, its spot is placeable = nothing else overlaps it
      expect(canPlace(removeItem(layout, id), id, p.x, p.y, p.rot)).toBe(true);
    }
  });

  it('canPlace rejects out-of-bounds, overlaps and unknown pieces; rotation swaps footprint', () => {
    const layout = { sofa2: { x: 0, y: 4 } }; // 3x1
    expect(canPlace(layout, 'plant', 0, 4)).toBe(false); // on the sofa
    expect(canPlace(layout, 'plant', 3, 4)).toBe(true);
    expect(canPlace(layout, 'sofa2', 6, 0)).toBe(false); // 6+3 > 8
    expect(canPlace(layout, 'sofa2', 7, 0, true)).toBe(true); // rotated 1x3 fits
    expect(canPlace(layout, 'sofa2', 0, 4, true)).toBe(false); // 4+3 > 6 rows
    expect(canPlace(layout, 'nope', 0, 0)).toBe(false);
    expect(canPlace(layout, 'plant', 0.5, 0)).toBe(false);
    expect(footprint('rug2')).toEqual({ w: 3, h: 2 });
    expect(footprint('rug2', true)).toEqual({ w: 2, h: 3 });
  });

  it('placeItem / removeItem / firstFit round-trip', () => {
    let layout = defaultLayout(['plant', 'sofa2']);
    const moved = placeItem(layout, 'plant', 6, 0);
    expect(moved?.plant).toEqual({ x: 6, y: 0 });
    expect(placeItem(layout, 'plant', layout.sofa2.x, layout.sofa2.y)).toBeNull();
    layout = removeItem(moved!, 'sofa2');
    expect(layout.sofa2).toBeUndefined();
    const spot = firstFit(layout, 'sofa2');
    expect(spot).not.toBeNull();
    expect(canPlace(layout, 'sofa2', spot!.x, spot!.y, spot!.rot)).toBe(true);
  });

  it('sanitizeLayout drops junk, unowned, out-of-bounds and overlapping claims', () => {
    const layout = sanitizeLayout(
      {
        plant: { x: 1, y: 1 },
        sofa2: { x: 1, y: 1 }, // overlaps the plant's cell claim order (owned order)
        books: { x: 99, y: 0 },
        art: { x: 'a', y: 0 },
        piano: { x: 4, y: 0, rot: true },
        console: 'yes',
        ghost: { x: 0, y: 0 },
      },
      ['plant', 'sofa2', 'books', 'art', 'piano', 'console'],
    );
    expect(layout.plant).toEqual({ x: 1, y: 1 });
    expect(layout.sofa2).toBeUndefined();
    expect(layout.books).toBeUndefined();
    expect(layout.art).toBeUndefined();
    expect(layout.piano).toEqual({ x: 4, y: 0, rot: true });
    expect(layout.console).toBeUndefined();
    expect(sanitizeLayout(null, ALL)).toEqual({});
    expect(sanitizeLayout([1, 2], ALL)).toEqual({});
  });

  it('legacy saves (no layout) get defaults; a saved layout means storage is respected', () => {
    const s = fresh();
    s.home = 'studio';
    s.tier3.showcase.furniture = ['plant', 'sofa2'];
    expect(Object.keys(resolveLayout(s)).sort()).toEqual(['plant', 'sofa2']);
    s.tier3.showcase.layout = { plant: { x: 0, y: 0 } };
    const layout = resolveLayout(s);
    expect(layout.plant).toEqual({ x: 0, y: 0 });
    expect(layout.sofa2).toBeUndefined(); // in storage, not auto-placed
    expect(roomSummary(s).storedIds).toEqual(['sofa2']);
  });

  it('arrangement score rewards pieces out, spread and wall-hugging; empty room is 0', () => {
    expect(arrangementScore({}, 0)).toBe(0);
    expect(arrangementScore({}, 3)).toBe(0);
    const full = arrangementScore(defaultLayout(ALL), ALL.length);
    const oneOut = arrangementScore({ plant: { x: 3, y: 2 } }, ALL.length);
    expect(full).toBeGreaterThan(8);
    expect(full).toBeLessThanOrEqual(10);
    expect(oneOut).toBeLessThan(full);
  });
});

describe('room walls, summary and sharing', () => {
  it('wallById falls back to magnolia for junk', () => {
    expect(wallById('navy').name).toMatch(/navy/i);
    expect(wallById('nope')).toBe(WALLS[0]);
    expect(wallById(undefined)).toBe(WALLS[0]);
    expect(new Set(WALLS.map((w) => w.id)).size).toBe(WALLS.length);
  });

  it('summary carries the existing showcase score and share text names it', () => {
    const s = fresh();
    s.home = 'onebed';
    s.ownsHome = true;
    s.tier3.showcase.furniture = ALL;
    s.tier3.showcase.wall = 'teal';
    const r = roomSummary(s);
    expect(r.score).toBeGreaterThan(60);
    expect(r.score).toBeLessThanOrEqual(100);
    expect(r.wall.id).toBe('teal');
    // owning everything auto-arranges a curated subset; the rest is storage
    expect(Object.keys(r.layout).length).toBeLessThanOrEqual(16);
    expect(r.storedIds.length).toBe(ALL.length - Object.keys(r.layout).length);
    const text = roomShareText(s, 'One-bed flat', 'Peckwell');
    expect(text).toContain(`${r.score}/100`);
    expect(text).toContain('teal walls');
    expect(text).toContain('uklife.vercel.app');
  });

  it('wall + layout survive a migrate round-trip; junk is repaired', () => {
    const s = fresh();
    s.home = 'studio';
    s.tier3.showcase.furniture = ['plant', 'sofa2'];
    s.tier3.showcase.wall = 'lilac';
    s.tier3.showcase.layout = { sofa2: { x: 2, y: 4 }, plant: { x: 0, y: 0 } };
    const back = migrate(JSON.parse(JSON.stringify(s)))!;
    expect(back.tier3.showcase.wall).toBe('lilac');
    expect(back.tier3.showcase.layout).toEqual({ sofa2: { x: 2, y: 4 }, plant: { x: 0, y: 0 } });

    const junk = fresh() as unknown as Record<string, unknown>;
    junk.tier3 = { businesses: [], showcase: { open: false, furniture: ['plant'], visits: 0, likes: 0, wall: 42, layout: { plant: { x: 'x', y: 1 }, evil: null } } };
    const repaired = migrate(junk)!;
    expect(repaired.tier3.showcase.wall).toBeUndefined();
    expect(repaired.tier3.showcase.layout).toEqual({});
  });

  it('arrangement and wall colour show in the walk-in home interior; stored pieces do not', () => {
    const s = fresh();
    s.home = 'studio';
    s.tier3.showcase.furniture = ['sofa2', 'plant'];
    s.tier3.showcase.wall = 'navy';
    s.tier3.showcase.layout = { sofa2: { x: 1, y: 3 } }; // plant in storage
    const home = PECKWELL.buildings.find((b) => b.homeId === 'studio')!;
    const room = interiorFor(home, s, PECKWELL)!;
    expect(room.wallC).toBe(wallById('navy').wall);
    const sofa = room.furn.find((f) => f.k === 'sofa' && f.c === '#31517d');
    expect(sofa).toMatchObject({ x: 4, y: 6, w: 3, h: 1 }); // grid (1,3) + offset (3,3)
    expect(room.furn.some((f) => f.k === 'plant')).toBe(false);
  });
});
