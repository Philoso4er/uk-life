// Road rules (layout from the active city's def; Peckwell today). Pedestrians keep to the pavement, cross at zebras or at the junction, and
// look for a gap first; drivers ease off for anyone in the road and stop for people waiting at a zebra.
// Everything here is pure data + maths so it can be unit-tested without a canvas.
import { T, type CityDef, type Road, type Zebra } from './city';
import { ACTIVE_CITY } from './cities';
import type { Vehicle } from './render';

export type { Road, Zebra };

/** Active city's roads (compatibility); new code passes a CityDef. They drive on the left: eastbound in the top lane. */
export const ROADS = ACTIVE_CITY.traffic.roads;
export const ZEBRAS = ACTIVE_CITY.traffic.zebras;

export const roadAt = (y: number, city: CityDef = ACTIVE_CITY) => {
  const roads = city.traffic.roads;
  for (let i = 0; i < roads.length; i++) if (y >= roads[i].y0 && y < roads[i].y1) return i;
  return -1;
};
export const zebraAt = (x: number, road: number, city: CityDef = ACTIVE_CITY) =>
  city.traffic.zebras.findIndex((z) => z.road === road && x >= z.x0 - 0.15 && x < z.x1 + 0.15);

// ---------------------------------------------------------------- path costs
export type CostMode = 'plain' | 'ped' | 'player';
const costCache = new WeakMap<CityDef, { ped: Float32Array; player: Float32Array }>();
function costsFor(city: CityDef) {
  let c = costCache.get(city);
  if (c) return c;
  const W = city.size.w;
  const tiles = city.tiles;
  // The cross street (Peckwell: Station Approach) has no through traffic; the
  // junction mouths line up with the main roads' pavements.
  const cross = city.traffic.crossStreet;
  const cx0 = cross?.x0 ?? -1;
  const cx1 = cross?.x1 ?? -1;
  const kerbRows = new Set(cross?.kerbRows ?? []);
  const ped = new Float32Array(tiles.length);
  const player = new Float32Array(tiles.length);
  for (let i = 0; i < tiles.length; i++) {
    const x = i % W;
    const y = (i / W) | 0;
    const t = tiles[i];
    const r = roadAt(y + 0.5, city);
    let p = t === T.Grass ? 2 : t === T.Soil ? 3 : 1;
    let pl = 1;
    if (r >= 0) {
      pl = zebraAt(x + 0.5, r, city) >= 0 ? 1 : 2.2;
      p = zebraAt(x + 0.5, r, city) >= 0 ? 1.5 : x === cx0 - 1 || x === cx1 ? 3 : 30;
    } else if (cross && x >= cx0 && x < cx1 && y >= cross.minY) {
      p = kerbRows.has(y) ? 1.2 : 8;
    }
    ped[i] = p;
    player[i] = pl;
  }
  c = { ped, player };
  costCache.set(city, c);
  return c;
}
export function tileCost(mode: CostMode, x: number, y: number, city: CityDef = ACTIVE_CITY) {
  if (mode === 'plain') return 1;
  const c = costsFor(city);
  const i = y * city.size.w + x;
  return mode === 'ped' ? c.ped[i] : c.player[i];
}

// ---------------------------------------------------------------- vehicles
export interface Car extends Vehicle {
  cur: number;
}
export const vehHalf = (k: Vehicle['kind']) => (k === 'bus' ? 1.7 : k === 'van' ? 0.95 : 0.75);
export const vehHalfW = (k: Vehicle['kind']) => (k === 'bus' ? 0.43 : 0.36);
export const PERSON_R = 0.28;
export interface Person {
  x: number;
  y: number;
}

/** Does a person-sized circle at (x,y) touch vehicle v's body (plus a little margin)? */
export function hitsVehicle(v: Vehicle, x: number, y: number, pad = 0) {
  const h = vehHalf(v.kind) + pad;
  const hw = vehHalfW(v.kind) + pad;
  const cx = Math.max(v.x - h, Math.min(v.x + h, x));
  const cy = Math.max(v.y - hw, Math.min(v.y + hw, y));
  return Math.hypot(x - cx, y - cy) < PERSON_R;
}
export const hitsAnyVehicle = (vs: Vehicle[], x: number, y: number, pad = 0) => vs.some((v) => hitsVehicle(v, x, y, pad));

const ACCEL = 3;
const BRAKE = 12;
const COMFORT = 7;

/**
 * Move the traffic on. `people` is everyone on foot (player, NPCs, other players), `zebraDemand[i]`
 * says someone's on or waiting at zebra i. Drivers pick a speed they can stop from in the space ahead,
 * and never move into anyone.
 */
export function stepVehicles(vs: Car[], people: Person[], zebraDemand: boolean[], dt: number, city: CityDef = ACTIVE_CITY) {
  const W = city.size.w;
  for (const v of vs) {
    const half = vehHalf(v.kind);
    const hw = vehHalfW(v.kind);
    let space = Infinity;
    for (const o of vs) {
      if (o === v || Math.abs(o.y - v.y) > 0.2) continue;
      const ahead = (o.x - v.x) * v.dir;
      if (ahead > 0) space = Math.min(space, ahead - half - vehHalf(o.kind) - 0.7);
    }
    for (const p of people) {
      if (Math.abs(p.y - v.y) > hw + PERSON_R + 0.1) continue;
      const ahead = (p.x - v.x) * v.dir;
      if (ahead < -half) continue; // already behind the front bumper's sweep
      space = Math.min(space, ahead - half - PERSON_R - 0.9);
    }
    const road = roadAt(v.y, city);
    city.traffic.zebras.forEach((z, i) => {
      if (z.road !== road || !zebraDemand[i]) return;
      const edge = v.dir > 0 ? z.x0 : z.x1;
      const ahead = (edge - v.x) * v.dir - half;
      if (ahead > -0.2) space = Math.min(space, ahead - 0.45);
    });
    const target = Math.min(v.speed, space <= 0 ? 0 : Math.sqrt(2 * COMFORT * space));
    v.cur = target > v.cur ? Math.min(target, v.cur + ACCEL * dt) : Math.max(target, v.cur - BRAKE * dt);
    const nx = v.x + v.dir * v.cur * dt;
    const moved = { ...v, x: nx };
    if (people.some((p) => hitsVehicle(moved, p.x, p.y, 0.05))) {
      v.cur = 0; // never drive into someone, whatever the maths said
      continue;
    }
    v.x = nx;
    if ((v.dir > 0 && v.x > W + 4) || (v.dir < 0 && v.x < -4)) {
      let entry = v.dir > 0 ? -4 : W + 4;
      for (let guard = 0; guard < 20; guard++) {
        const clash = vs.some((o) => o !== v && Math.abs(o.y - v.y) < 0.2 && Math.abs(o.x - entry) < half + vehHalf(o.kind) + 0.8);
        if (!clash) break;
        entry -= v.dir * 1.5;
      }
      v.x = entry;
    }
  }
}

// ---------------------------------------------------------------- crossing decisions
/**
 * Is it safe to step off the kerb into `road`, walking from x0 to x1 at `speed`?
 * A car is fine if it has already passed, or it's stopped a decent way off, or it's far enough away
 * that we'll be across (with a second to spare) before it gets here.
 */
export function gapClear(vs: Car[], road: number, x0: number, x1: number, speed: number, laneDist = 2.2, city: CityDef = ACTIVE_CITY) {
  const r = city.traffic.roads[road];
  const xa = Math.min(x0, x1) - 0.5;
  const xb = Math.max(x0, x1) + 0.5;
  const crossTime = Math.hypot(x1 - x0, laneDist) / Math.max(0.5, speed);
  for (const v of vs) {
    if (v.y < r.y0 || v.y >= r.y1) continue;
    const half = vehHalf(v.kind);
    const passed = v.dir > 0 ? v.x - half > xb : v.x + half < xa;
    if (passed) continue;
    const d = v.dir > 0 ? xa - (v.x + half) : v.x - half - xb;
    if (d < 0.3) return false;
    if (v.cur < 0.25 && d >= 0.6) continue;
    if (d / Math.max(0.1, v.cur) < crossTime + 1) return false;
  }
  return true;
}
