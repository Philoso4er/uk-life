// City-as-data: everything that makes one place different from another lives
// in a CityDef (see cities/peckwell.ts for city #1). Systems (needs, economy
// rules, relationships, minigames, net transport) stay city-agnostic and read
// the active city. Stage 1 of the Middlesbrough plan: Peckwell extracted with
// zero behaviour change; world.ts is a compatibility shim over PECKWELL.
import type { Avatar, Facing, Gender, HomeId, JobId } from './types';

export const TILE = 32;

export enum T {
  Grass = 0,
  Pave = 1,
  Road = 2,
  Building = 3,
  Water = 4,
  Tree = 5,
  Path = 6,
  Rail = 7,
  Plaza = 8,
  Fence = 9,
  Hedge = 10,
  Soil = 11,
  Solid = 12, // invisible-ish blockers (billboard legs, bandstand)
}

export type BuildingKind =
  | 'tube'
  | 'bakery'
  | 'cornershop'
  | 'lettings'
  | 'cafe'
  | 'jobcentre'
  | 'pub'
  | 'chicken'
  | 'office'
  | 'busgarage'
  | 'barber'
  | 'home'
  | 'bookies'
  | 'gym'
  | 'spot'
  | 'decor';

/**
 * Venue template key: which action set / interior template a place uses.
 * Usually the building kind; `decor` and `spot` are too coarse (a library and
 * a pawn shop are both decor), so those buildings name a finer venue.
 * A Boro bakery is kind+venue 'bakery' and reuses the bakery template as-is.
 */
export type VenueKind =
  | BuildingKind
  | 'library'
  | 'launderette'
  | 'charity'
  | 'pawn'
  | 'terrace'
  | 'pond'
  | 'bandstand'
  | 'allotments'
  | 'busstop';

export interface Building {
  id: string;
  name: string;
  sign: string;
  kind: BuildingKind;
  /** action/interior template; defaults to `kind` (see VenueKind) */
  venue?: VenueKind;
  x: number;
  y: number;
  w: number;
  h: number;
  door: number; // column offset from x
  face?: 'S' | 'N'; // which side the shopfront/door is on (default south)
  facade: string;
  roof: string;
  signBg: string;
  signFg: string;
  awning?: string;
  blurb: string;
  tube?: string; // station id for tube buildings
  homeId?: HomeId;
  /** spots only: emoji marker floating above them */
  emoji?: string;
}

export interface Billboard {
  id: string;
  name: string;
  x: number; // tile units (can be fractional)
  y: number;
  w: number;
  h: number;
  price: number;
  footfall: string;
  blurb: string;
}

export interface Station {
  id: string;
  name: string;
  line: string;
  color: string;
}

export interface Road {
  y0: number; // first lane row
  y1: number; // one past the last lane row
  lanes: { y: number; dir: 1 | -1 }[];
}

export interface Zebra {
  x0: number;
  x1: number; // exclusive
  road: number;
}

export interface Point {
  x: number;
  y: number;
}

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** A home tier as it exists in one city (same HomeId, local name/rent/landlord). */
export interface Home {
  id: HomeId;
  name: string;
  building: string;
  rent: number;
  councilTax: number;
  sleepEnergy: number;
  sleepMood: number;
  landlord: string;
  pitch: string;
  dampRate: number; // damp points per day if neglected
}

/** A job as it exists in one city (same JobId, local employer/building/pay). */
export interface Job {
  id: JobId;
  title: string;
  titles: string[]; // 5 rungs
  employer: string;
  building: string;
  pay: number;
  hours: number;
  unlockShifts: number;
  energy: number;
  hunger: number;
  desc: string;
}

// ------------------------------------------------------------ interiors (data shapes)
// The room data model lives here so a CityDef can carry per-building flavour
// overrides; templates + drawing live in interiors.ts, which re-exports these.
export type FurnKind =
  | 'counter' | 'case' | 'bar' | 'till' | 'taps' | 'coffee' | 'table' | 'chair' | 'stool' | 'shelf' | 'fridge' | 'sofa' | 'armchair' | 'bed' | 'tv'
  | 'kitchen' | 'shower' | 'washer' | 'dryer' | 'pool' | 'fire' | 'desk' | 'pcs' | 'plant' | 'rug' | 'barberchair' | 'mirror' | 'books'
  | 'treadmill' | 'weights' | 'ticketmachine' | 'barrier' | 'screens' | 'sign' | 'radiator' | 'bench' | 'quizmachine' | 'rack' | 'board'
  | 'dog' | 'cat' | 'bike' | 'door' | 'meter' | 'mould' | 'window' | 'bin' | 'watercooler' | 'escalator' | 'map';

export interface Furn {
  k: FurnKind;
  x: number;
  y: number;
  w: number;
  h: number;
  /** main colour */
  c?: string;
  /** label / sign text */
  label?: string;
  /** solid (default: true for most things, false for flat or wall-mounted ones) */
  solid?: boolean;
  /** tapping it uses this spot */
  use?: string;
}

export type Special = 'jobs' | 'travel' | 'homes' | 'barber' | 'shift';
export interface UseSpot {
  id: string;
  label: string;
  emoji: string;
  /** where you stand to use it */
  at: [number, number];
  face: Facing;
  /** action ids done here (filtered to what exists at this place) */
  actions?: string[];
  /** also takes every action of the place that no other spot claims */
  rest?: boolean;
  special?: Special;
}

export interface Staff {
  name: string;
  role: string;
  gender: Gender;
  at: [number, number];
  face: Facing;
  look?: Partial<Avatar>;
  bio: string;
}

export interface Interior {
  /** the building id (also the multiplayer "room") */
  id: string;
  title: string;
  w: number;
  h: number;
  floor: 'wood' | 'check' | 'carpet' | 'lino' | 'tile' | 'concrete';
  floorC: [string, string];
  wallC: string;
  trimC: string;
  exit: number;
  furn: Furn[];
  uses: UseSpot[];
  staff: Staff[];
  /** where locals stand / sit */
  hang: [number, number][];
  /** pub carpet, posh tiles… */
  mood?: 'warm' | 'cool' | 'bright';
}

/** Per-city wording/price tweaks over a shared venue action template. */
export interface ActionFlavour {
  label?: string;
  note?: string;
  emoji?: string;
  cost?: number;
  lines?: string[];
}

/** Per-building tweaks over a shared venue interior template. */
export type InteriorFlavour = Partial<Omit<Interior, 'id'>>;

export interface CityDef {
  id: string; // 'peckwell' | 'middlesbrough' | …
  name: string; // 'Peckwell, London'
  shortName: string; // 'Peckwell'
  tagline: string;
  size: { w: number; h: number };
  tiles: Uint8Array;
  buildings: Building[];
  spots: Building[];
  /** buildings + spots, in that order */
  places: Building[];
  billboards: Billboard[];
  stations: Station[];
  /** local fast-travel fare (Oyster tap, bus pass…) */
  travelFare: number;
  spawn: Point;
  park?: { x0: number; y0: number; x1: number; y1: number };
  pond?: Rect;
  bandstand?: Rect;
  trees: { x: number; y: number; r: number }[];
  lamps: Point[];
  benches: Point[];
  deliveryDoors: { name: string; x: number; y: number }[];
  npcSpots: Point[];
  traffic: {
    roads: Road[];
    zebras: Zebra[];
    /** north–south cross street with no through traffic, if the city has one */
    crossStreet?: { x0: number; x1: number; kerbRows: number[]; minY: number };
    /** pavement rows ambient walkers favour (defaults to the roads' kerb rows) */
    pavementRows?: number[];
  };
  homes: Record<HomeId, Home>;
  jobs: Record<JobId, Job>;
  economy: {
    /** price of a pint — the number that sells the North */
    pint: number;
    rentScale: number;
    fare: number;
    /** what the travel card is called here ('Oyster', 'bus pass'…) */
    currencyLabel: string;
  };
  strings: {
    moveIn: string;
    bank: string;
    busRoute: string;
    feedPlaceholders: string[];
  };
  /** Supabase Realtime channel for this city's presence/broadcast */
  channel: string;
  /**
   * Flavour overrides over the shared venue templates, keyed by action id
   * (or `actionId@buildingId` for one building). This is where a city's
   * local jokes/prices live — e.g. Peckwell's £7.20 pint, Oyster top-up.
   */
  actionFlavour?: Record<string, ActionFlavour>;
  /** Per-building interior overrides over the venue template, keyed by building id. */
  interiorFlavour?: Record<string, InteriorFlavour>;
}

// ------------------------------------------------------------ generic helpers
export const tileIndex = (city: CityDef, x: number, y: number) => y * city.size.w + x;

export function isSolidIn(city: CityDef, tx: number, ty: number) {
  if (tx < 0 || ty < 0 || tx >= city.size.w || ty >= city.size.h) return true;
  const t = city.tiles[tileIndex(city, tx, ty)];
  return t === T.Building || t === T.Water || t === T.Tree || t === T.Rail || t === T.Fence || t === T.Hedge || t === T.Solid;
}

/** Pavement point in front of a building's door, in tile units. */
export const doorFrontOf = (b: Building): Point =>
  b.kind === 'spot' ? { x: b.x, y: b.y } : { x: b.x + b.door + 0.5, y: b.face === 'N' ? b.y - 0.55 : b.y + b.h + 0.55 };

export const inParkOf = (city: CityDef, x: number, y: number) =>
  !!city.park && x >= city.park.x0 && x < city.park.x1 && y >= city.park.y0 && y < city.park.y1;

export const buildingIn = (city: CityDef, id: string) => city.places.find((b) => b.id === id)!;

/** Which action/interior template a place uses. */
export const venueOf = (b: Building): VenueKind => b.venue ?? b.kind;
