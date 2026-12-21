// City-as-data: everything that makes one place different from another lives
// in a CityDef (see cities/peckwell.ts for city #1). Systems (needs, economy
// rules, relationships, minigames, net transport) stay city-agnostic and read
// the active city. Stage 1 of the Middlesbrough plan: Peckwell extracted with
// zero behaviour change; world.ts is a compatibility shim over PECKWELL.
import type { HomeId, JobId } from './types';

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

export interface Building {
  id: string;
  name: string;
  sign: string;
  kind: BuildingKind;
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
