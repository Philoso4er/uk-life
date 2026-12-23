// Visual 2D room view for the home showcase (📱 → My Stuff): arrange the
// furniture you own on a small grid, pick a wall colour, share a snapshot.
// Pure layout logic lives here so it can be tested without the DOM; the
// React surface is src/ui/RoomView.tsx. State rides on the existing
// showcase object (optional `wall` + `layout`) so older saves just work:
// no layout yet = every owned piece starts in its hand-placed default spot.
import { FURNITURE_BY_ID, homeComfort, showcaseScore, showcaseTitle } from './tier3';
import type { SaveState } from './types';

export const ROOM_W = 8;
export const ROOM_H = 6;

export interface Placement {
  x: number;
  y: number;
  /** rotated 90° (footprint w/h swapped) */
  rot?: boolean;
}
export type RoomLayout = Record<string, Placement>;

export type WallPattern = 'plain' | 'stripes' | 'dots' | 'geo' | 'arches';
export interface WallDef {
  id: string;
  name: string;
  /** back-wall colour */
  wall: string;
  /** skirting / picture-rail colour */
  trim: string;
  /** floor colours (checker pair) — used when no flooring is chosen */
  floor: [string, string];
  pattern: WallPattern;
  /** pattern / accent colour */
  accent: string;
}
export const WALLS: WallDef[] = [
  { id: 'magnolia', name: 'Landlord magnolia', wall: '#e3dccb', trim: '#8a7d6b', floor: ['#b48a5e', '#a67f55'], pattern: 'plain', accent: '#c9bda3' },
  { id: 'sage', name: 'Sage', wall: '#b9c4a8', trim: '#1f3b2c', floor: ['#9b7b58', '#8c6e4e'], pattern: 'stripes', accent: '#93a67f' },
  { id: 'navy', name: 'Midnight navy', wall: '#2c3e63', trim: '#ffd23f', floor: ['#7a5c3e', '#6d5236'], pattern: 'dots', accent: '#ffd23f' },
  { id: 'blush', name: 'Blush pink', wall: '#eec9c9', trim: '#a84d4d', floor: ['#c9a87c', '#bb9a6e'], pattern: 'arches', accent: '#d99a9a' },
  { id: 'teal', name: 'Teal', wall: '#2e6f6a', trim: '#e9e7e2', floor: ['#8c6e4e', '#7d6244'], pattern: 'geo', accent: '#f2b705' },
  { id: 'mustard', name: 'Mustard', wall: '#d9a93c', trim: '#5d4a44', floor: ['#9b7b58', '#8c6e4e'], pattern: 'stripes', accent: '#b9832a' },
  { id: 'lilac', name: 'Lilac', wall: '#c9bce0', trim: '#5b4a7a', floor: ['#a8a29a', '#99938a'], pattern: 'dots', accent: '#8e7cc3' },
  { id: 'charcoal', name: 'Charcoal', wall: '#3a3f47', trim: '#d6b25e', floor: ['#6d5236', '#5f4830'], pattern: 'plain', accent: '#565d68' },
  { id: 'emerald', name: 'Emerald', wall: '#14532d', trim: '#f2b705', floor: ['#7a5c3e', '#6d5236'], pattern: 'arches', accent: '#f2b705' },
  { id: 'terracotta', name: 'Terracotta', wall: '#b65c38', trim: '#f6e7c1', floor: ['#c9a87c', '#bb9a6e'], pattern: 'geo', accent: '#f6e7c1' },
  { id: 'sky', name: 'Sky blue', wall: '#a8c8e0', trim: '#2c3e63', floor: ['#b48a5e', '#a67f55'], pattern: 'stripes', accent: '#ffffff' },
  { id: 'plum', name: 'Plum', wall: '#4a2545', trim: '#e05fa8', floor: ['#5f4830', '#52402a'], pattern: 'dots', accent: '#e05fa8' },
];
export const wallById = (id: unknown): WallDef => WALLS.find((w) => w.id === id) ?? WALLS[0];

export interface FloorDef { id: string; name: string; kind: 'wood' | 'check' | 'carpet' | 'tile' | 'lino' | 'concrete'; colors: [string, string]; }
export const FLOORS: FloorDef[] = [
  { id: 'oak', name: 'Oak boards', kind: 'wood', colors: ['#b48a5e', '#a67f55'] },
  { id: 'herringbone', name: 'Herringbone', kind: 'wood', colors: ['#9b6b43', '#7d5433'] },
  { id: 'darkwood', name: 'Dark walnut', kind: 'wood', colors: ['#5f4830', '#4c3a28'] },
  { id: 'checker', name: 'Checkerboard', kind: 'check', colors: ['#f4f1e8', '#2b2b2b'] },
  { id: 'carpet-red', name: 'Pub carpet red', kind: 'carpet', colors: ['#6e2430', '#5a1c27'] },
  { id: 'carpet-teal', name: 'Teal carpet', kind: 'carpet', colors: ['#1f5c57', '#174743'] },
  { id: 'tiles', name: 'Kitchen tiles', kind: 'tile', colors: ['#e9e7e2', '#cfd8d3'] },
  { id: 'concrete', name: 'Polished concrete', kind: 'concrete', colors: ['#9da3a8', '#878e96'] },
];
export const floorById = (id: unknown): FloorDef | null => FLOORS.find((f) => f.id === id) ?? null;

export interface LightingDef { id: string; name: string; emoji: string; overlay: string; blurb: string; }
export const LIGHTING: LightingDef[] = [
  { id: 'daylight', name: 'Daylight', emoji: '☀️', overlay: 'rgba(255,255,255,0)', blurb: 'Big light energy. Honest, if harsh.' },
  { id: 'warm', name: 'Warm lamp glow', emoji: '🛋️', overlay: 'rgba(255,170,70,0.16)', blurb: 'Cosy. Everyone looks 10% better.' },
  { id: 'neon', name: 'Neon nights', emoji: '🌈', overlay: 'rgba(224,95,168,0.14)', blurb: 'Streamer glow. The room hums.' },
  { id: 'candle', name: 'Candlelit', emoji: '🕯️', overlay: 'rgba(255,140,40,0.22)', blurb: 'Romantic or power cut? Both.' },
];
export const lightingById = (id: unknown): LightingDef => LIGHTING.find((l) => l.id === id) ?? LIGHTING[0];

export interface ThemeDef { id: string; name: string; emoji: string; blurb: string; wall: string; floor: string; lighting: string; picks: string[]; }
export const THEMES: ThemeDef[] = [
  { id: 'cosy', name: 'Cosy cottage', emoji: '🧶', blurb: 'Sage walls, oak, warm light, everything soft.', wall: 'sage', floor: 'oak', lighting: 'warm', picks: ['rug2', 'armchair', 'lamp', 'books', 'plant'] },
  { id: 'minimalist', name: 'Minimalist', emoji: '🤍', blurb: 'Magnolia, concrete, daylight. Nothing shouting.', wall: 'magnolia', floor: 'concrete', lighting: 'daylight', picks: ['sofa2', 'art', 'plant', 'dining'] },
  { id: 'gamer', name: 'Gamer cave', emoji: '🎮', blurb: 'Charcoal, dark wood, neon. Ranked-ready.', wall: 'charcoal', floor: 'darkwood', lighting: 'neon', picks: ['gaming', 'desk2', 'console', 'speaker', 'poster'] },
  { id: 'luxury', name: 'Luxury hotel', emoji: '✨', blurb: 'Emerald, herringbone, candlelight. Concierge energy.', wall: 'emerald', floor: 'herringbone', lighting: 'candle', picks: ['bed2', 'fire2', 'aquarium', 'mirror2', 'curtains'] },
  { id: 'naija', name: 'Naija warmth', emoji: '🇳🇬', blurb: 'Teal + gold geometry, loud rug, speaker stack, jungle corner.', wall: 'teal', floor: 'herringbone', lighting: 'warm', picks: ['rug3', 'speaker', 'plants2', 'dining', 'art'] },
  { id: 'student', name: 'Student chaos', emoji: '🎓', blurb: 'Mustard stripes, checker floor, posters everywhere.', wall: 'mustard', floor: 'checker', lighting: 'daylight', picks: ['poster', 'rug3', 'console', 'desk2', 'lamp'] },
];
export const themeById = (id: unknown): ThemeDef | null => THEMES.find((x) => x.id === id) ?? null;
/** Apply a theme preset (wall + floor + lighting). Furniture stays yours. */
export function applyTheme(s: SaveState, id: string): ThemeDef | null {
  const theme = themeById(id);
  if (!theme || !s.tier3?.showcase) return null;
  s.tier3.showcase.theme = theme.id;
  s.tier3.showcase.wall = theme.wall;
  s.tier3.showcase.floor = theme.floor;
  s.tier3.showcase.lighting = theme.lighting;
  return theme;
}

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
  art: { x: 0, y: 0 }, poster: { x: 2, y: 0 }, curtains: { x: 4, y: 0 }, mirror2: { x: 6, y: 0 }, books: { x: 7, y: 0 },
  plants2: { x: 0, y: 1 }, aquarium: { x: 2, y: 1 }, tv2: { x: 4, y: 1 }, piano: { x: 4, y: 1 },
  lamp: { x: 0, y: 2 }, dining: { x: 1, y: 2 }, desk2: { x: 3, y: 2 }, gaming: { x: 5, y: 2 }, speaker: { x: 7, y: 2 },
  fire2: { x: 0, y: 3 }, rug2: { x: 2, y: 3 }, rug3: { x: 3, y: 3 }, armchair: { x: 6, y: 3 }, plant: { x: 7, y: 3 },
  wardrobe: { x: 0, y: 4 }, kitchen2: { x: 0, y: 5 }, console: { x: 5, y: 4 }, bed2: { x: 6, y: 4 },
  sofa2: { x: 2, y: 5 },
};
/** Curated auto-arrange priority: anchors first, duplicates/showpieces later.
 *  Owning the whole catalogue shouldn't wallpaper the room — the rest waits
 *  in storage for you to swap in. */
const AUTO_ORDER = ['rug2', 'sofa2', 'tv2', 'console', 'art', 'poster', 'curtains', 'books', 'mirror2', 'plants2', 'aquarium', 'lamp', 'dining', 'desk2', 'gaming', 'speaker', 'fire2', 'armchair', 'plant', 'wardrobe', 'bed2', 'kitchen2', 'rug3', 'piano'];
export const AUTO_MAX_PIECES = 16;

/** Layout with owned pieces placed (curated defaults, first-fit fallback). */
export function defaultLayout(ownedIds: string[]): RoomLayout {
  const owned = [...new Set(ownedIds)].filter((id) => FURNITURE_BY_ID[id]);
  const sorted = owned.sort((a, b) => {
    const ia = AUTO_ORDER.indexOf(a); const ib = AUTO_ORDER.indexOf(b);
    return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib);
  }).slice(0, AUTO_MAX_PIECES);
  const layout: RoomLayout = {};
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
  let score = Math.min(1, placed.length / Math.min(ownedCount, AUTO_MAX_PIECES)) * 6;
  const halves = new Set(placed.map(([, p]) => (p.x < ROOM_W / 2 ? 'l' : 'r') + (p.y < ROOM_H / 2 ? 't' : 'b')));
  score += Math.min(2, Math.max(0, halves.size - 1) * (2 / 3));
  const againstWall = placed.some(([id, p]) => {
    const fp = footprint(id, p.rot)!;
    return p.x === 0 || p.y === 0 || p.x + fp.w === ROOM_W || p.y + fp.h === ROOM_H;
  });
  if (againstWall) score += 2;
  return Math.round(Math.min(10, score) * 10) / 10;
}

/** Plain-English arrangement feedback (what's working / what's missing). */
export function arrangementFeedback(layout: RoomLayout, ownedIds: string[]): string[] {
  const placed = Object.keys(layout).filter((id) => FURNITURE_BY_ID[id]);
  if (!ownedIds.length) return ['Empty room. A poster (£20) and a lamp (£35) change everything.'];
  if (!placed.length) return ['Everything’s in storage — tap a piece below, then tap a spot.'];
  const tips: string[] = [];
  const cats = new Set(placed.map((id) => FURNITURE_BY_ID[id].cat));
  if (cats.size >= 4) tips.push(`✨ ${cats.size} styles mixed — it reads as a home, not a showroom.`);
  if (!placed.some((id) => id === 'rug2' || id === 'rug3')) tips.push('🧶 A rug would tie it together (from £70).');
  if (!placed.some((id) => ['lamp', 'poster', 'art', 'curtains'].includes(id))) tips.push('🛋️ Walls are bare — poster, art or curtains would warm it up.');
  if (!placed.some((id) => ['sofa2', 'armchair', 'bed2'].includes(id))) tips.push('🪑 Nowhere comfy to sit yet.');
  const halves = new Set(placed.map((id) => { const p = layout[id]; return (p.x < ROOM_W / 2 ? 'l' : 'r') + (p.y < ROOM_H / 2 ? 't' : 'b'); }));
  if (halves.size <= 2 && placed.length >= 4) tips.push('📐 Everything’s bunched in one corner — spread it out.');
  else if (halves.size >= 4) tips.push('📐 Nicely spread — every corner earns its keep.');
  if (ownedIds.length > placed.length) tips.push(`📦 ${ownedIds.length - placed.length} piece(s) in storage to swap in.`);
  return tips.slice(0, 3);
}

export interface RoomSummary {
  wall: WallDef;
  floor: FloorDef | null;
  theme: ThemeDef | null;
  lighting: LightingDef;
  comfort: ReturnType<typeof homeComfort>;
  feedback: string[];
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
    floor: floorById(s.tier3?.showcase.floor),
    theme: themeById(s.tier3?.showcase.theme),
    lighting: lightingById(s.tier3?.showcase.lighting),
    comfort: homeComfort(s),
    feedback: arrangementFeedback(layout, ownedIds),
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
  return `🏡 My ${homeName} in ${cityName} — ${r.title} (${r.score}/100), ${r.theme ? r.theme.name + ' theme, ' : ''}${r.wall.name.toLowerCase()} walls${r.floor ? ', ' + r.floor.name.toLowerCase() + ' floor' : ''}, arrangement ${r.arrangement}/10. ${bits ? bits + ' ' : ''}Rate my gaff at uklife.vercel.app`;
}
