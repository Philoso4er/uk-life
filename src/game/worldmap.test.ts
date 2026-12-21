import { describe, expect, it } from 'vitest';
import { CITIES, CITY_OPTIONS } from './cities';
import { RAIL_LINKS, WORLD_NODES, countByCity, districtFor, journeyLabel, journeyMins, worldNode } from './worldmap';

describe('world map data', () => {
  it('places every registry city, playable and coming soon', () => {
    expect(WORLD_NODES.map((n) => n.id)).toEqual(CITY_OPTIONS.map((c) => c.id));
    for (const n of WORLD_NODES) {
      expect(n.map.x).toBeGreaterThanOrEqual(0);
      expect(n.map.x).toBeLessThanOrEqual(100);
      expect(n.map.y).toBeGreaterThanOrEqual(0);
      expect(n.map.y).toBeLessThanOrEqual(100);
      expect(n.districts.length).toBeGreaterThanOrEqual(3);
    }
    // Rough UK geography: Wearside/Teesside north of Manchester, London south.
    expect(worldNode('sunderland').map.y).toBeLessThan(worldNode('middlesbrough').map.y);
    expect(worldNode('middlesbrough').map.y).toBeLessThan(worldNode('manchester').map.y);
    expect(worldNode('manchester').map.y).toBeLessThan(worldNode('london').map.y);
    expect(worldNode('peckwell').map.y).toBeGreaterThan(worldNode('london').map.y);
  });

  it('rail links only join known places', () => {
    const ids = new Set(WORLD_NODES.map((n) => n.id));
    for (const [a, b] of RAIL_LINKS) {
      expect(ids.has(a)).toBe(true);
      expect(ids.has(b)).toBe(true);
      expect(a).not.toBe(b);
    }
  });

  it('every playable tile belongs to a named district inside the city', () => {
    for (const city of CITIES) {
      for (const d of worldNode(city.id).districts) {
        expect(d.rect, `${city.id} ${d.name}`).toBeDefined();
        expect(d.rect!.x).toBeGreaterThanOrEqual(0);
        expect(d.rect!.y).toBeGreaterThanOrEqual(0);
        expect(d.rect!.x + d.rect!.w).toBeLessThanOrEqual(city.size.w);
        expect(d.rect!.y + d.rect!.h).toBeLessThanOrEqual(city.size.h);
      }
      for (let y = 0; y < city.size.h; y += 5)
        for (let x = 0; x < city.size.w; x += 5) expect(districtFor(city.id, { x, y })?.name).toBeTruthy();
      expect(districtFor(city.id, city.spawn)?.name).toBeTruthy();
    }
    expect(districtFor('london', { x: 1, y: 1 })?.name).toBe('Thames & Borough');
  });

  it('journey times grow with distance and stay compressed', () => {
    expect(journeyMins('peckwell', 'peckwell')).toBe(0);
    expect(journeyLabel('peckwell', 'peckwell')).toBe('You are here');
    expect(journeyMins('peckwell', 'london')).toBeLessThan(journeyMins('peckwell', 'manchester'));
    expect(journeyMins('manchester', 'middlesbrough')).toBeLessThan(journeyMins('peckwell', 'sunderland'));
    expect(journeyLabel('peckwell', 'manchester')).toMatch(/^~\d+h \d\d$/);
  });

  it('counts presence by city, legacy clients landing in Peckwell', () => {
    expect(countByCity([{ city: 'manchester' }, { city: 'manchester' }, { city: 'middlesbrough' }, {}, { city: 'atlantis' }])).toEqual({
      manchester: 2,
      middlesbrough: 1,
      peckwell: 2,
    });
  });
});
