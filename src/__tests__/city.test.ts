import { describe, expect, it } from 'vitest';
import { buildingIn, doorFrontOf, inParkOf, isSolidIn } from '../game/city';
import { ACTIVE_CITY, CITIES, PECKWELL, cityById } from '../game/cities';
import { HOMES, JOBS } from '../game/economy';
import { ROADS, ZEBRAS } from '../game/traffic';
import { W, H, buildings, places, spots, tiles, buildingById, doorFront, inPark, isSolid, SPAWN } from '../game/world';

// Stage 1 of city-as-data: Peckwell extracted into a CityDef with zero
// behaviour change. These tests lock the shim to the def so stage 2
// (kind templates, save v3, city select) can't silently drift Peckwell.
describe('CityDef extraction (Peckwell)', () => {
  it('registers Peckwell as the active city', () => {
    expect(CITIES.map((c) => c.id)).toEqual(['peckwell', 'middlesbrough', 'manchester', 'hartlepool', 'sunderland', 'london', 'lagos']);
    expect(ACTIVE_CITY).toBe(PECKWELL);
    expect(cityById('peckwell')).toBe(PECKWELL);
    expect(cityById('nowhere-yet')).toBe(PECKWELL); // fallback until city select exists
    expect(PECKWELL.channel).toBe('uklife:peckwell');
  });

  it('world.ts shim reads the def, same objects', () => {
    expect(W).toBe(PECKWELL.size.w);
    expect(H).toBe(PECKWELL.size.h);
    expect(buildings).toBe(PECKWELL.buildings);
    expect(spots).toBe(PECKWELL.spots);
    expect(places).toBe(PECKWELL.places);
    expect(tiles).toBe(PECKWELL.tiles);
    expect(SPAWN).toBe(PECKWELL.spawn);
    expect(places.length).toBe(buildings.length + spots.length);
    expect(tiles.length).toBe(W * H);
  });

  it('generic helpers agree with the shim', () => {
    for (const b of places) {
      expect(buildingIn(PECKWELL, b.id)).toBe(buildingById(b.id));
      expect(doorFrontOf(b)).toEqual(doorFront(b));
    }
    for (let y = 0; y < H; y += 3)
      for (let x = 0; x < W; x += 3) {
        expect(isSolidIn(PECKWELL, x, y)).toBe(isSolid(x, y));
        expect(inParkOf(PECKWELL, x, y)).toBe(inPark(x, y));
      }
    expect(isSolid(Math.floor(SPAWN.x), Math.floor(SPAWN.y))).toBe(false);
  });

  it('homes, jobs and traffic come from the def and point at real buildings', () => {
    expect(HOMES).toBe(PECKWELL.homes);
    expect(JOBS).toBe(PECKWELL.jobs);
    expect(ROADS).toBe(PECKWELL.traffic.roads);
    expect(ZEBRAS).toBe(PECKWELL.traffic.zebras);
    for (const home of Object.values(HOMES)) expect(buildingById(home.building).homeId).toBe(home.id);
    for (const job of Object.values(JOBS)) expect(buildingById(job.building)).toBeTruthy();
    for (const st of PECKWELL.stations) expect(buildings.some((b) => b.tube === st.id)).toBe(true);
  });
});
