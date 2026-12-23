// Visual 2D room view for the home showcase (📱 → My Stuff): arrange the
// furniture you own on a small grid, pick a wall colour, share a snapshot.
// Pure layout logic lives here so it can be tested without the DOM; the
// React surface is src/ui/RoomView.tsx. State rides on the existing
// showcase object (optional `wall` + `layout`) so older saves just work:
// no layout yet = every owned piece starts in its hand-placed default spot.
import { FURNITURE_BY_ID, showcaseScore, showcaseTitle } from './tier3';
import type { SaveState } from './types';

export const ROOM_W = 7;
export const ROOM_H = 5;

export interface Placement {
  x: number;
  y: number;
  /** rotated 90° (footprint w/h swapped) */
  rot?: boolean;
}
export type RoomLayout = Record<string, Placement>;

export interface WallDef {
  id: string;
  name: string;
  /** back-wall colour */
  wall: string;
  /** skirting / picture-rail colour */
  trim: string;
  /** floor colours (checker pair) */
  floor: [string, string];
}
export const WALLS: WallDef[] = [
  { id: 'magnolia', name: 'Landlord magnolia', wall: '#e3dccb', trim: '#8a7d6b', floor: ['#b48a5e', '#a67f55'] },
  { id: 'sage', name: 'Sage', wall: '#b9c4a8', trim: '#1f3b2c', floor: ['#9b7b58', '#8c6e4e'] },
  { id: 'navy', name: 'Midnight navy', wall: '#2c3e63', trim: '#ffd23f', floor: ['#7a5c3e', '#6d5236'] },
  { id: 'blush', name: 'Blush pink', wall: '#eec9c9', trim: '#a84d4d', floor: ['#c9a87c', '#bb9a6e'] },
  { id: 'teal', name: 'Teal', wall: '#2e6f6a', trim: '#e9e7e2', floor: ['#8c6e4e', '#7d6244'] },
  { id: 'mustard', name: 'Mustard', wall: '#d9a93c', trim: '#5d4a44', floor: ['#9b7b58', '#8c6e4e'] },
  { id: 'lilac', name: 'Lilac', wall: '#c9bce0', trim: '#5b4a7a', floor: ['#a8a29a', '#99938a'] },
  { id: 'charcoal', name: 'Charcoal', wall: '#3a3f47', trim: '#d6b25e', floor: ['#6d5236', '#5f4830'] },
];
export const wallById = (id: unknown): WallDef => WALLS.find((w) => w.id === id) ?? WALLS[0];

/** Tile footprint of a furniture piece (rot swaps w/h). Null = unknown id. */
export function footprint(id: string, rot = false): { w: number; h: number } | null {
  const f = FURNITURE_BY_ID[id];
  if (!f) return null;
  return rot ? { w: f.furn.h, h: f.furn.w } : { w: f.furn.w, h: f.furn.h };
}

const overlaps = (a: Placement & { w: number; h: number }, b: Placement & { w: number; h: number }) =>
  a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

/** Can `id` sit at (x,y) in this layout? Its own current spot never blocks it. */
export function canPlace(layout: RoomLayout, id: string, x: number, y: number, rot = false): boolean {
  const fp = footprint(id, rot);
  if (!fp || !Number.isInteger(x) || !Number.isInteger(y)) return false;
  if (x < 0 || y < 0 || x + fp.w > ROOM_W || y + fp.h > ROOM_H) return false;
  const me = { x, y, ...fp };
  for (const [otherId, p] of Object.entries(layout)) {
    if (otherId === id) continue;
    const ofp = footprint(otherId, p.rot);
    if (ofp && overlaps(me, { ...p, ...ofp })) return false;
  }
  return true;
}

/** First free spot scanning top-left → bottom-right (either rotation). */
export function firstFit(layout: RoomLayout, id: string): Placement | null {
  for (const rot of [false, true]) {
    const fp = footprint(id, rot);
    if (!fp || (rot && fp.w === fp.h)) continue;
    for (let y = 0; y + fp.h <= ROOM_H; y++)
      for (let x = 0; x + fp.w <= ROOM_W; x++) if (canPlace(layout, id, x, y, rot)) return rot ? { x, y, rot } : { x, y };
  }
  return null;
}

/** Hand-placed starter spots so a full set reads as a room, not a queue. */
const DEFAULT_SPOTS: RoomLayout = {
  art: { x: 0, y: 0 },
  books: { x: 6, y: 0 },
  piano: { x: 3, y: 0 },
  desk2: { x: 0, y: 1 },
  plant: { x: 2, y: 1 },
  rug2: { x: 2, y: 2 },
  sofa2: { x: 2, y: 4 },
  console: { x: 5, y: 3 },
};

/** Layout with every owned piece placed (defaults, first-fit as fallback). */
export function defaultLayout(ownedIds: string[]): RoomLayout {
  const layout: RoomLayout = {};
  // biggest pieces first so the rug/sofa always land somewhere sensible
  const sorted = [...new Set(ownedIds)].filter((id) => FURNITURE_BY_ID[id]).sort((a, b) => {
    const fa = footprint(a)!;
    const fb = footprint(b)!;
    return fb.w * fb.h - fa.w * fa.h;
  });
  for (const id of sorted) {
    const spot = DEFAULT_SPOTS[id];
    const placed = spot && canPlace(layout, id, spot.x, spot.y, spot.rot) ? spot : firstFit(layout, id);
    if (placed) layout[id] = { ...placed };
  }
  return layout;
}

/**
 * Repair a layout from a save: only owned, known pieces, integer in-bounds
 * spots, no overlaps (first claim wins, in owned order). Pieces that don't
 * survive are simply "in storage" until the player places them.
 */
export function sanitizeLayout(raw: unknown, ownedIds: string[]): RoomLayout {
  const layout: RoomLayout = {};
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return layout;
  const src = raw as Record<string, unknown>;
  for (const id of ownedIds) {
    const p = src[id];
    if (!p || typeof p !== 'object') continue;
    const { x, y, rot } = p as Record<string, unknown>;
    if (typeof x !== 'number' || typeof y !== 'number') continue;
    const r = rot === true;
    if (canPlace(layout, id, Math.round(x), Math.round(y), r)) layout[id] = r ? { x: Math.round(x), y: Math.round(y), rot: true } : { x: Math.round(x), y: Math.round(y) };
  }
  return layout;
}

/**
 * The layout to show for a save. No saved layout (older save / never opened
 * the room) = defaults for everything owned. A saved layout is respected
 * as-is, so pieces put away — or bought since — wait in storage.
 */
export function resolveLayout(s: SaveState): RoomLayout {
  const sc = s.tier3?.showcase;
  const owned = (sc?.furniture ?? []).filter((id) => FURNITURE_BY_ID[id]);
  if (!sc || sc.layout === undefined) return defaultLayout(owned);
  return sanitizeLayout(sc.layout, owned);
}

/** Move/place a piece. Returns the new layout, or null if it doesn't fit there. */
export function placeItem(layout: RoomLayout, id: string, x: number, y: number, rot = false): RoomLayout | null {
  if (!canPlace(layout, id, x, y, rot)) return null;
  return { ...layout, [id]: rot ? { x, y, rot: true } : { x, y } };
}

/** Put a piece back in storage (still owned, still counts for score). */
export const removeItem = (layout: RoomLayout, id: string): RoomLayout => {
  const next = { ...layout };
  delete next[id];
  return next;
};

/**
 * Arrangement rating 0-10, separate from the showcase score: how much of
 * what you own is actually out (0-6), spread across the room (0-2), and
 * something against a wall like a person who lives there (0-2).
 */
export function arrangementScore(layout: RoomLayout, ownedCount: number): number {
  const placed = Object.entries(layout).filter(([id]) => FURNITURE_BY_ID[id]);
  if (!placed.length || ownedCount <= 0) return 0;
  let score = Math.min(1, placed.length / ownedCount) * 6;
  const halves = new Set(placed.map(([, p]) => (p.x < ROOM_W / 2 ? 'l' : 'r') + (p.y < ROOM_H / 2 ? 't' : 'b')));
  score += Math.min(2, Math.max(0, halves.size - 1) * (2 / 3));
  const againstWall = placed.some(([id, p]) => {
    const fp = footprint(id, p.rot)!;
    return p.x === 0 || p.y === 0 || p.x + fp.w === ROOM_W || p.y + fp.h === ROOM_H;
  });
  if (againstWall) score += 2;
  return Math.round(Math.min(10, score) * 10) / 10;
}

export interface RoomSummary {
  wall: WallDef;
  layout: RoomLayout;
  ownedIds: string[];
  storedIds: string[];
  /** existing showcase score 0-100 */
  score: number;
  title: string;
  arrangement: number;
}
export function roomSummary(s: SaveState): RoomSummary {
  const ownedIds = (s.tier3?.showcase.furniture ?? []).filter((id) => FURNITURE_BY_ID[id]);
  const layout = resolveLayout(s);
  const score = showcaseScore(s);
  return {
    wall: wallById(s.tier3?.showcase.wall),
    layout,
    ownedIds,
    storedIds: ownedIds.filter((id) => !layout[id]),
    score,
    title: showcaseTitle(score),
    arrangement: arrangementScore(layout, ownedIds.length),
  };
}

/** Shareable one-liner for the snapshot (text fallback / caption). */
export function roomShareText(s: SaveState, homeName: string, cityName: string): string {
  const r = roomSummary(s);
  const bits = r.ownedIds.map((id) => FURNITURE_BY_ID[id].emoji).join(' ');
  return `🏡 My ${homeName} in ${cityName} — ${r.title} (${r.score}/100), ${r.wall.name.toLowerCase()} walls, arrangement ${r.arrangement}/10. ${bits ? bits + ' ' : ''}Rate my gaff at uklife.vercel.app`;
}
