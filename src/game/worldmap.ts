// The zoomed-out map: where each city sits, what districts it contains, and
// how the routes join up. This is deliberately a stylised game map, not a
// geographic dataset — positions are hand-placed so it reads at a glance on
// a phone, Peckwell (fictional, south-London-ish) sits just beside the real
// London, Lagos (the first global city) sits on the world view south of
// the UK, and no third-party map data is involved.
import { CITY_OPTIONS, cityById, isKnownCity, type CityOption } from './cities';
import type { Point, Rect } from './city';

export interface District {
  name: string;
  /** tile-space bounds in the playable city (omitted for coming-soon places) */
  rect?: Rect;
  blurb: string;
}

export interface WorldNode extends CityOption {
  /** position on the stylised UK map, 0–100 in both axes (UK cities) */
  map: Point;
  /** 'uk' cities draw on the UK view; 'world' cities (Lagos) on the global view */
  scope: 'uk' | 'world';
  /** position on the stylised world view, 0–100 in both axes */
  world: Point;
  region: string;
  landmark: string;
  districts: District[];
}

const META: Record<string, Omit<WorldNode, keyof CityOption>> = {
  peckwell: {
    map: { x: 55, y: 83 },
    scope: 'uk', world: { x: 42, y: 33 },
    region: 'Fictional London',
    landmark: 'Peckwell Broadway & the Common',
    districts: [
      { name: 'Albion Road', rect: { x: 0, y: 0, w: 60, h: 13 }, blurb: 'Overground, homes and Synergy House.' },
      { name: 'Peckwell Broadway', rect: { x: 0, y: 13, w: 60, h: 11 }, blurb: 'Station, Crumbs, the high street and the 436.' },
      { name: 'Peckwell Common', rect: { x: 34, y: 24, w: 26, h: 22 }, blurb: 'Pond, bandstand and one criminal swan.' },
      { name: 'Inkerman Terrace', rect: { x: 0, y: 24, w: 34, h: 22 }, blurb: 'Terraces, allotments, bins and Nan’s marrows.' },
      { name: 'Peckwell Rye-ish', rect: { x: 0, y: 46, w: 60, h: 12 }, blurb: 'Second high street, chippy and the Rye green.' },
    ],
  },
  middlesbrough: {
    map: { x: 58, y: 38 },
    scope: 'uk', world: { x: 52, y: 25 },
    region: 'Teesside',
    landmark: 'Transporter Bridge',
    districts: [
      { name: 'Riverside & Station', rect: { x: 0, y: 0, w: 64, h: 12 }, blurb: 'River Tees, Transporter Bridge and trains home.' },
      { name: 'Captain Cook Square', rect: { x: 0, y: 12, w: 64, h: 12 }, blurb: 'Fountains, Bottle of Notes and town-centre life.' },
      { name: 'Linthorpe Road', rect: { x: 0, y: 24, w: 34, h: 14 }, blurb: 'Parmos, takeaways and student essentials.' },
      { name: 'Tees Uni', rect: { x: 34, y: 24, w: 30, h: 14 }, blurb: 'Campus, library, SU and deadline week.' },
      { name: 'Albert Park', rect: { x: 0, y: 38, w: 64, h: 10 }, blurb: 'Lake, bandstand and a slower pace.' },
      { name: 'Linthorpe Village & Acklam-ish', rect: { x: 0, y: 48, w: 64, h: 12 }, blurb: 'Leafy village high street past the park gates.' },
    ],
  },
  manchester: {
    map: { x: 44, y: 50 },
    scope: 'uk', world: { x: 41, y: 27 },
    region: 'Greater Manchester',
    landmark: 'Piccadilly & the trams',
    districts: [
      { name: 'Albert Square & Piccadilly', rect: { x: 0, y: 0, w: 64, h: 14 }, blurb: 'Town Hall, station, trams and departure-board lies.' },
      { name: 'Northern Quarter', rect: { x: 34, y: 14, w: 30, h: 7 }, blurb: 'Records, bars, street art and gig posters.' },
      { name: 'Market Street & Gardens', rect: { x: 0, y: 14, w: 34, h: 13 }, blurb: 'Shops, fountains, pigeons and the great shuffle.' },
      { name: 'Canal Street', rect: { x: 0, y: 21, w: 34, h: 8 }, blurb: 'The Village: karaoke, glitter and everyone welcome.' },
      { name: 'Oxford Road', rect: { x: 0, y: 27, w: 64, h: 9 }, blurb: 'Unis, SU bar, libraries and plug-socket wars.' },
      { name: 'Fallowfield & Curry Mile', rect: { x: 0, y: 36, w: 64, h: 7 }, blurb: 'Student houses, rice and three, the 142.' },
      { name: 'The Canal', rect: { x: 0, y: 42, w: 64, h: 6 }, blurb: 'Towpath, ducks, narrowboats and Castlefield-ish Bowl.' },
      { name: 'Didsbury & Chorlton', rect: { x: 0, y: 48, w: 64, h: 12 }, blurb: 'Leafy high streets, charity shops and Fletcher Moss-ish.' },
    ],
  },
  hartlepool: {
    map: { x: 60, y: 31.5 },
    scope: 'uk', world: { x: 53, y: 22 },
    region: 'County Durham coast',
    landmark: 'Marina & the monkey legend',
    districts: [
      { name: 'Church Street & Station', rect: { x: 0, y: 0, w: 64, h: 14 }, blurb: 'Station, Church Street and engineering works, obviously.' },
      { name: 'Middleton Grange', rect: { x: 0, y: 14, w: 64, h: 7 }, blurb: 'Shops, Crumbs and the great shuffle.' },
      { name: 'Marina & Fish Quay', rect: { x: 0, y: 21, w: 64, h: 8 }, blurb: 'Boats, harbour lights, cod and chips.' },
      { name: 'The Headland', rect: { x: 0, y: 29, w: 64, h: 13 }, blurb: 'Old town streets and North Sea weather.' },
      { name: 'The Prom', rect: { x: 0, y: 42, w: 64, h: 6 }, blurb: 'Marina ducks, bandstand and sea air.' },
      { name: 'Seaton Carew', rect: { x: 0, y: 48, w: 64, h: 12 }, blurb: 'Beach, arcades and lemon tops.' },
    ],
  },
  sunderland: {
    map: { x: 63, y: 25 },
    scope: 'uk', world: { x: 55, y: 19 },
    region: 'Wearside',
    landmark: 'Wear bridges & Roker',
    districts: [
      { name: 'Station & Fawcett Street', rect: { x: 0, y: 0, w: 64, h: 14 }, blurb: 'River Wear, Wearmouth Bridge, station and engineering works, obviously.' },
      { name: 'Bridges & Keel Square', rect: { x: 0, y: 14, w: 64, h: 7 }, blurb: 'Shops, Crumbs and the great shuffle.' },
      { name: 'Empire & Market', rect: { x: 0, y: 21, w: 64, h: 8 }, blurb: 'Panto, market bargains, saveloy dips.' },
      { name: 'Sunniside & Chester Road', rect: { x: 0, y: 29, w: 64, h: 13 }, blurb: 'Terraces, uni and the E1 down the coast.' },
      { name: 'Mowbray Park & Prom', rect: { x: 0, y: 42, w: 64, h: 6 }, blurb: 'Park ducks, bandstand and sea air.' },
      { name: 'Roker & Seaburn', rect: { x: 0, y: 48, w: 64, h: 12 }, blurb: 'Beach, pier, arcades and pink slices.' },
    ],
  },
  london: {
    map: { x: 63, y: 73 },
    scope: 'uk', world: { x: 51, y: 32 },
    region: 'Capital',
    landmark: 'Shard-ish & Rye Lane',
    districts: [
      { name: 'Thames & Borough', rect: { x: 0, y: 0, w: 64, h: 14 }, blurb: 'River Thames, Shard-ish, station and engineering works, obviously.' },
      { name: 'Rye Lane', rect: { x: 0, y: 14, w: 64, h: 7 }, blurb: 'Hair shops, fabric, chicken, gold.' },
      { name: 'Market & Chicken Shops', rect: { x: 0, y: 21, w: 64, h: 8 }, blurb: 'Brixton-ish market, Morleez wings, jollof.' },
      { name: 'Nunhead & Bellenden', rect: { x: 0, y: 29, w: 64, h: 13 }, blurb: 'Terraces, uni and the 12 across south London-ish.' },
      { name: 'Peckham Rye Park', rect: { x: 0, y: 42, w: 64, h: 6 }, blurb: 'Pond ducks, bandstand and pigeons.' },
      { name: 'The Rye', rect: { x: 0, y: 48, w: 64, h: 12 }, blurb: 'Park, pub, barbers and chicken after.' },
    ],
  },
  lagos: {
    map: { x: 50, y: 50 },
    scope: 'world',
    world: { x: 47, y: 62 },
    region: 'Nigeria · global expansion',
    landmark: 'Lagoon & Third Mainland-ish Bridge',
    districts: [
      { name: 'Lagoon & Lekki-ish', rect: { x: 0, y: 0, w: 64, h: 14 }, blurb: 'Lagos Lagoon, Third Mainland-ish Bridge, Oshodi-ish Interchange and go-slow, obviously.' },
      { name: 'Yaba-ish Tech Hub', rect: { x: 0, y: 14, w: 64, h: 7 }, blurb: 'Startups, Computer Village-ish, barbers and pitch decks.' },
      { name: 'Markets & Suya', rect: { x: 0, y: 21, w: 64, h: 8 }, blurb: 'Balogun-ish market, Chickeez wings, Mama Put-ish jollof and suya.' },
      { name: 'Surulere-ish & Lekki Homes', rect: { x: 0, y: 29, w: 64, h: 13 }, blurb: 'Terraces, Unilag-ish and the danfo across Lagos-ish.' },
      { name: 'Freedom Park-ish', rect: { x: 0, y: 42, w: 64, h: 6 }, blurb: 'Pond ducks, bandstand and goats.' },
      { name: 'Ikeja-ish', rect: { x: 0, y: 48, w: 64, h: 12 }, blurb: 'Park, parlour, barbers and chicken after.' },
    ],
  },
};

/** Every place on the map, playable and coming soon, in registry order. */
export const WORLD_NODES: WorldNode[] = CITY_OPTIONS.map((c) => ({
  ...c,
  ...(META[c.id] ?? {
    map: { x: 50, y: 50 },
    scope: 'uk' as const,
    world: { x: 50, y: 50 },
    region: 'United Kingdom',
    landmark: c.tagline,
    districts: [{ name: c.shortName, blurb: c.tagline }],
  }),
}));

export const worldNode = (id: string): WorldNode => WORLD_NODES.find((n) => n.id === id) ?? WORLD_NODES[0];

/** Stylised rail links drawn on the map (not a route planner). */
export const RAIL_LINKS: [string, string][] = [
  ['sunderland', 'hartlepool'],
  ['hartlepool', 'middlesbrough'],
  ['middlesbrough', 'manchester'],
  ['manchester', 'london'],
  ['middlesbrough', 'london'],
  ['peckwell', 'london'],
];

/** Flight links drawn on the world view (global expansion). */
export const FLIGHT_LINKS: [string, string][] = [
  ['london', 'lagos'],
  ['peckwell', 'lagos'],
];

/**
 * Compressed in-fiction journey time. The fare stays the flat advance single
 * everywhere (economy decision); this only sets expectations on the map.
 */
export function journeyMins(fromId: string, toId: string): number {
  if (fromId === toId) return 0;
  // Global expansion: UK <-> Lagos is a flight, not an advance single.
  if ((fromId === 'lagos') !== (toId === 'lagos')) return 390; // ~6h30, compressed
  const a = worldNode(fromId).map;
  const b = worldNode(toId).map;
  const d = Math.hypot(a.x - b.x, a.y - b.y);
  return Math.max(15, Math.round((25 + d * 4.2) / 5) * 5);
}

export const journeyLabel = (fromId: string, toId: string): string => {
  const m = journeyMins(fromId, toId);
  if (!m) return 'You are here';
  return m < 60 ? `~${m} min` : `~${Math.floor(m / 60)}h ${String(m % 60).padStart(2, '0')}`;
};

/** Which named district of a playable city a tile position falls in. */
export function districtFor(cityId: string, pos: Point): District | null {
  const node = worldNode(cityId);
  if (!node.available) return null;
  const withRect = node.districts.filter((d) => d.rect);
  // Later districts are more specific (e.g. Canal Street inside the centre),
  // so the last matching rect wins.
  for (let i = withRect.length - 1; i >= 0; i--) {
    const r = withRect[i].rect!;
    if (pos.x >= r.x && pos.x < r.x + r.w && pos.y >= r.y && pos.y < r.y + r.h) return withRect[i];
  }
  return withRect[0] ?? null;
}

/** Live headcount per city from global-presence states (self included by caller). */
export function countByCity(states: Iterable<{ city?: string }>): Record<string, number> {
  const out: Record<string, number> = {};
  for (const s of states) {
    const id = s.city && isKnownCity(s.city) ? s.city : 'peckwell';
    out[id] = (out[id] ?? 0) + 1;
  }
  return out;
}

/** Playable city def for a node, or null while it is still coming soon. */
export const nodeCity = (node: WorldNode) => (node.available ? cityById(node.id) : null);
